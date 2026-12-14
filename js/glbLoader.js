/**
 * Lightweight glTF 2.0 Binary (.glb) Loader for Three.js r160+
 * - Supports HTTP(S) fetch of binary .glb files AND zero-CORS offline bundle decoding on file://
 * - Handles interleaved / strided bufferViews, node hierarchy & transforms
 * - Intelligently computes crisp non-indexed normals for faceted crystals & rectangular glass bezels,
 *   and smooth interpolated normals for liquid chrome ribbons, waves & glass spheres
 */

class PortfolioGLBLoader {
  constructor(materialFactory = null) {
    this.materialFactory = materialFactory;
    this.cache = new Map();
  }

  /**
   * Loads and caches the parsed ArrayBuffer for a GLB file, then builds a fresh Three.js Group.
   * @param {string} filename - e.g. '01_liquid_chrome_ribbon.glb'
   * @param {object} options - { basePath, flatMeshNames, materialOverride }
   * @returns {Promise<THREE.Group>}
   */
  async load(filename, options = {}) {
    const basePath = options.basePath || 'assets/models/';
    let arrayBuffer = this.cache.get(filename);

    if (!arrayBuffer) {
      arrayBuffer = await this._fetchBinary(basePath + filename, filename);
      this.cache.set(filename, arrayBuffer);
    }

    return this.parse(arrayBuffer, filename, options);
  }

  async _fetchBinary(url, filename) {
    // On HTTP/HTTPS, prefer fetching native .glb files directly; fallback to bundle if available.
    const isHttp = window.location && /^https?:$/i.test(window.location.protocol);
    if (isHttp) {
      try {
        const res = await fetch(url);
        if (res.ok) {
          return await res.arrayBuffer();
        }
      } catch (err) {
        console.warn(`[PortfolioGLBLoader] HTTP fetch failed for ${url}, checking bundle...`, err);
      }
    }

    const bundle = window.PORTFOLIO_GLB_BUNDLE;
    if (bundle && bundle.models && bundle.models[filename]) {
      return PortfolioGLBLoader.base64ToArrayBuffer(bundle.models[filename]);
    }

    // Last attempt with fetch if bundle was absent
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Failed to load GLB asset "${url}" (${res.status})`);
    }
    return await res.arrayBuffer();
  }

  static base64ToArrayBuffer(base64) {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes.buffer;
  }

  parse(arrayBuffer, filename = '', options = {}) {
    if (typeof THREE === 'undefined') {
      throw new Error('THREE global is required to parse GLB assets.');
    }

    const view = new DataView(arrayBuffer);
    const magic = view.getUint32(0, true);
    if (magic !== 0x46546c67) {
      throw new Error(`Invalid GLB header magic in ${filename}`);
    }

    const version = view.getUint32(4, true);
    if (version !== 2) {
      throw new Error(`Unsupported glTF version ${version} in ${filename}`);
    }

    const totalLength = view.getUint32(8, true);
    let offset = 12;
    let gltfJson = null;
    let binChunk = null;

    while (offset < totalLength) {
      const chunkLength = view.getUint32(offset, true);
      const chunkType = view.getUint32(offset + 4, true);
      const chunkDataOffset = offset + 8;

      if (chunkType === 0x4e4f534a) {
        const jsonBytes = new Uint8Array(arrayBuffer, chunkDataOffset, chunkLength);
        const jsonText = new TextDecoder('utf-8').decode(jsonBytes);
        gltfJson = JSON.parse(jsonText);
      } else if (chunkType === 0x004e4942) {
        binChunk = arrayBuffer.slice(chunkDataOffset, chunkDataOffset + chunkLength);
      }

      offset = chunkDataOffset + chunkLength;
    }

    if (!gltfJson || !binChunk) {
      throw new Error(`Missing JSON or BIN chunk in ${filename}`);
    }

    const rootGroup = new THREE.Group();
    rootGroup.name = filename.replace(/\.glb$/i, '');

    const threeMaterials = (gltfJson.materials || []).map((matDef, idx) =>
      this._buildMaterial(matDef, idx, options)
    );

    const readAccessor = (accIndex) => this._readAccessor(gltfJson, binChunk, accIndex);

    const buildNode = (nodeIndex) => {
      const nodeDef = gltfJson.nodes[nodeIndex];
      const nodeObj = new THREE.Group();
      nodeObj.name = nodeDef.name || `node_${nodeIndex}`;

      if (nodeDef.matrix) {
        const mat = new THREE.Matrix4().fromArray(nodeDef.matrix);
        mat.decompose(nodeObj.position, nodeObj.quaternion, nodeObj.scale);
      } else {
        if (nodeDef.translation) nodeObj.position.fromArray(nodeDef.translation);
        if (nodeDef.rotation) nodeObj.quaternion.fromArray(nodeDef.rotation);
        if (nodeDef.scale) nodeObj.scale.fromArray(nodeDef.scale);
      }

      if (nodeDef.mesh !== undefined) {
        const meshDef = gltfJson.meshes[nodeDef.mesh];
        const meshName = meshDef.name || nodeObj.name;

        meshDef.primitives.forEach((prim, pIdx) => {
          const geo = new THREE.BufferGeometry();
          const attrs = prim.attributes || {};

          if (attrs.POSITION !== undefined) {
            const pos = readAccessor(attrs.POSITION);
            geo.setAttribute('position', new THREE.BufferAttribute(pos.array, pos.itemSize, pos.normalized));
          }

          if (attrs.NORMAL !== undefined) {
            const norm = readAccessor(attrs.NORMAL);
            geo.setAttribute('normal', new THREE.BufferAttribute(norm.array, norm.itemSize, norm.normalized));
          }

          if (attrs.TEXCOORD_0 !== undefined) {
            const uv = readAccessor(attrs.TEXCOORD_0);
            geo.setAttribute('uv', new THREE.BufferAttribute(uv.array, uv.itemSize, uv.normalized));
          }

          if (prim.indices !== undefined) {
            const idxAcc = readAccessor(prim.indices);
            geo.setIndex(new THREE.BufferAttribute(idxAcc.array, 1));
          }

          const matIndex = prim.material !== undefined ? prim.material : 0;
          const gltfMatDef = (gltfJson.materials && gltfJson.materials[matIndex]) || {};
          const mat = threeMaterials[matIndex] || new THREE.MeshStandardMaterial({ color: 0xe2e8f0 });

          let finalGeo = geo;
          const posCount = geo.attributes.position ? geo.attributes.position.count : 0;
          const wantsFlat =
            options.flatShading === true ||
            /crystal|card/i.test(meshName) ||
            posCount <= 60;

          if (!attrs.NORMAL) {
            if (wantsFlat && finalGeo.index) {
              finalGeo = finalGeo.toNonIndexed();
            }
            finalGeo.computeVertexNormals();
          }

          const mesh = new THREE.Mesh(finalGeo, mat);
          mesh.name = meshDef.primitives.length > 1 ? `${meshName}_${pIdx}` : meshName;
          mesh.userData.gltfMaterialName = gltfMatDef.name || '';
          nodeObj.add(mesh);
        });
      }

      if (nodeDef.children) {
        nodeDef.children.forEach((childIdx) => {
          nodeObj.add(buildNode(childIdx));
        });
      }

      return nodeObj;
    };

    const sceneDef = gltfJson.scenes && gltfJson.scenes[gltfJson.scene || 0];
    const sceneNodes = sceneDef && sceneDef.nodes ? sceneDef.nodes : [0];
    sceneNodes.forEach((nIdx) => rootGroup.add(buildNode(nIdx)));

    return rootGroup;
  }

  _buildMaterial(matDef, idx, options) {
    if (typeof options.materialOverride === 'function') {
      const custom = options.materialOverride(matDef, idx);
      if (custom) return custom;
    }

    const pbr = matDef.pbrMetallicRoughness || {};
    const factor = pbr.baseColorFactor || [1, 1, 1, 1];
    const color = new THREE.Color(factor[0], factor[1], factor[2]);
    const alpha = factor[3] !== undefined ? factor[3] : 1.0;
    const metalness = pbr.metallicFactor !== undefined ? pbr.metallicFactor : 0.0;
    const roughness = pbr.roughnessFactor !== undefined ? pbr.roughnessFactor : 0.4;
    const name = matDef.name || '';
    const isTransparentCanvas = !!options.transparentCanvas;

    if (/clear glass/i.test(name)) {
      if (isTransparentCanvas) {
        return new THREE.MeshPhysicalMaterial({
          name,
          color: 0xe6f2ff,
          metalness: 0.08,
          roughness: 0.04,
          clearcoat: 1.0,
          clearcoatRoughness: 0.02,
          ior: 1.54,
          reflectivity: 1.0,
          iridescence: 0.45,
          iridescenceIOR: 1.35,
          transparent: true,
          opacity: 0.34,
          envMapIntensity: 2.35,
          side: THREE.DoubleSide,
          depthWrite: false
        });
      }
      return new THREE.MeshPhysicalMaterial({
        name,
        color: 0xf4f9ff,
        metalness: 0.02,
        roughness: 0.03,
        transmission: 0.92,
        thickness: 1.25,
        ior: 1.54,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
        iridescence: 0.3,
        transparent: true,
        opacity: 0.96,
        envMapIntensity: 2.2,
        side: THREE.DoubleSide
      });
    }

    if (/frosted/i.test(name)) {
      if (isTransparentCanvas) {
        return new THREE.MeshPhysicalMaterial({
          name,
          color: 0xdfeeff,
          metalness: 0.08,
          roughness: 0.14,
          clearcoat: 0.9,
          clearcoatRoughness: 0.08,
          ior: 1.48,
          reflectivity: 0.9,
          transparent: true,
          opacity: 0.42,
          envMapIntensity: 1.9,
          side: THREE.DoubleSide,
          depthWrite: false
        });
      }
      return new THREE.MeshPhysicalMaterial({
        name,
        color: 0xe6f0fc,
        metalness: 0.04,
        roughness: 0.14,
        transmission: 0.84,
        thickness: 1.0,
        ior: 1.46,
        clearcoat: 0.9,
        clearcoatRoughness: 0.08,
        transparent: true,
        opacity: 0.92,
        envMapIntensity: 1.95,
        side: THREE.DoubleSide
      });
    }

    if (/ice blue chrome/i.test(name)) {
      return new THREE.MeshPhysicalMaterial({
        name,
        color: new THREE.Color(0.56, 0.78, 0.98),
        metalness: 0.94,
        roughness: 0.11,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        iridescence: 0.22,
        envMapIntensity: 1.95,
        side: matDef.doubleSided ? THREE.DoubleSide : THREE.FrontSide
      });
    }

    if (/chrome|silver/i.test(name) || metalness > 0.7) {
      return new THREE.MeshPhysicalMaterial({
        name,
        color: new THREE.Color(0.86, 0.90, 0.96),
        metalness: 0.98,
        roughness: 0.07,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        envMapIntensity: 2.05,
        side: matDef.doubleSided ? THREE.DoubleSide : THREE.FrontSide
      });
    }

    return new THREE.MeshPhysicalMaterial({
      name,
      color,
      metalness,
      roughness,
      transparent: matDef.alphaMode === 'BLEND' || alpha < 1.0,
      opacity: alpha,
      envMapIntensity: 1.6,
      side: matDef.doubleSided ? THREE.DoubleSide : THREE.FrontSide
    });
  }

  _readAccessor(gltfJson, binChunk, accIndex) {
    const acc = gltfJson.accessors[accIndex];
    const bv = gltfJson.bufferViews[acc.bufferView];

    const typeCounts = {
      SCALAR: 1,
      VEC2: 2,
      VEC3: 3,
      VEC4: 4,
      MAT4: 16
    };
    const itemSize = typeCounts[acc.type] || 1;
    const count = acc.count;

    const componentTypes = {
      5120: { Ctor: Int8Array, size: 1, scale: 1 / 127 },
      5121: { Ctor: Uint8Array, size: 1, scale: 1 / 255 },
      5122: { Ctor: Int16Array, size: 2, scale: 1 / 32767 },
      5123: { Ctor: Uint16Array, size: 2, scale: 1 / 65535 },
      5125: { Ctor: Uint32Array, size: 4, scale: 1 },
      5126: { Ctor: Float32Array, size: 4, scale: 1 }
    };

    const compInfo = componentTypes[acc.componentType];
    if (!compInfo) {
      throw new Error(`Unsupported componentType: ${acc.componentType}`);
    }

    const baseOffset = (bv.byteOffset || 0) + (acc.byteOffset || 0);
    const defaultStride = itemSize * compInfo.size;
    const byteStride = bv.byteStride || defaultStride;

    if (byteStride === defaultStride && baseOffset % compInfo.size === 0) {
      const typed = new compInfo.Ctor(binChunk, baseOffset, count * itemSize);
      return {
        array: typed,
        itemSize,
        normalized: !!acc.normalized
      };
    }

    // De-interleave or handle unaligned offset cleanly
    const dv = new DataView(binChunk);
    const outArray = new compInfo.Ctor(count * itemSize);

    for (let i = 0; i < count; i++) {
      const elemStart = baseOffset + i * byteStride;
      for (let c = 0; c < itemSize; c++) {
        const ptr = elemStart + c * compInfo.size;
        let val = 0;
        switch (acc.componentType) {
          case 5120: val = dv.getInt8(ptr); break;
          case 5121: val = dv.getUint8(ptr); break;
          case 5122: val = dv.getInt16(ptr, true); break;
          case 5123: val = dv.getUint16(ptr, true); break;
          case 5125: val = dv.getUint32(ptr, true); break;
          case 5126: val = dv.getFloat32(ptr, true); break;
        }
        outArray[i * itemSize + c] = val;
      }
    }

    return {
      array: outArray,
      itemSize,
      normalized: !!acc.normalized
    };
  }
}

window.portfolioGLBLoader = new PortfolioGLBLoader();
