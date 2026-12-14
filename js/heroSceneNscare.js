/**
 * Nscare Pearl-White 3D Hero Scene (Three.js r160+)
 * - Real-time Liquid Chrome Ribbons (3 Catmull-Rom elliptical chrome sweeps)
 * - 3 Floating Crystal Glass Spheres, 4-Point Metallic Chrome Star & Faceted Rounded Diamond Cube
 * - Procedural Studio PMREM Environment Map (Softboxes + Electric/Royal Blue Rims + Slate Contrast)
 * - Synchronized Mouse Parallax & Tilted Glass Portrait Card Floating (#portrait-float)
 * - Automatically pauses rendering whenever Gate 0 is offscreen for crisp 60fps across other gates
 */

(function () {
  function initHeroSceneNscare() {
    const canvas = document.getElementById('three-canvas');
    if (!canvas || typeof THREE === 'undefined') {
      return;
    }

    /**
     * Exact procedural RoundedBoxGeometry compatible with UMD Three.js r160
     * Allocates dedicated corner-arc subdivisions along each edge bezel.
     */
    function createRoundedBoxGeometry(width, height, depth, segments = 4, radius = 0.09) {
      const seg = Math.max(1, Math.floor(segments));
      const totalSegs = seg * 2 + 2;
      const r = Math.min(radius, width * 0.49, height * 0.49, depth * 0.49);
      const hx = width * 0.5 - r;
      const hy = height * 0.5 - r;
      const hz = depth * 0.5 - r;

      const mapAxis = (u, halfCore) => {
        const k = (u + 1) * (totalSegs * 0.5);
        if (k <= seg) {
          const frac = 1 - k / seg;
          return -halfCore - r * frac;
        }
        if (k >= totalSegs - seg) {
          const frac = (k - (totalSegs - seg)) / seg;
          return halfCore + r * frac;
        }
        const midFrac = ((k - seg) / 2) * 2 - 1;
        return midFrac * halfCore;
      };

      const geo = new THREE.BoxGeometry(2, 2, 2, totalSegs, totalSegs, totalSegs);
      const pos = geo.attributes.position;
      const norm = geo.attributes.normal;
      const v = new THREE.Vector3();
      const clamped = new THREE.Vector3();
      const diff = new THREE.Vector3();

      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const px = mapAxis(v.x, hx);
        const py = mapAxis(v.y, hy);
        const pz = mapAxis(v.z, hz);

        clamped.set(
          Math.max(-hx, Math.min(hx, px)),
          Math.max(-hy, Math.min(hy, py)),
          Math.max(-hz, Math.min(hz, pz))
        );

        diff.set(px - clamped.x, py - clamped.y, pz - clamped.z);
        if (diff.lengthSq() > 1e-10) {
          diff.normalize();
          pos.setXYZ(i, clamped.x + diff.x * r, clamped.y + diff.y * r, clamped.z + diff.z * r);
          norm.setXYZ(i, diff.x, diff.y, diff.z);
        } else {
          pos.setXYZ(i, px, py, pz);
        }
      }

      pos.needsUpdate = true;
      norm.needsUpdate = true;
      geo.computeBoundingSphere();
      return geo;
    }

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      38,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.1,
      100
    );
    camera.position.set(0, 0, 12);

    /**
     * Procedural Studio Environment Map via PMREMGenerator
     * Creates bright white softboxes + electric blue rim strips for photorealistic chrome & glass.
     */
    function createStudioEnvMap() {
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      pmremGenerator.compileEquirectangularShader();

      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(0xe6edf7);

      const topLight = new THREE.Mesh(
        new THREE.PlaneGeometry(24, 14),
        new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
      );
      topLight.position.set(0, 10, 2);
      topLight.rotation.x = Math.PI / 2;
      envScene.add(topLight);

      const leftLight = new THREE.Mesh(
        new THREE.PlaneGeometry(16, 16),
        new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide })
      );
      leftLight.position.set(-12, 2, 4);
      leftLight.rotation.y = Math.PI / 2;
      envScene.add(leftLight);

      const rightBlue = new THREE.Mesh(
        new THREE.PlaneGeometry(14, 14),
        new THREE.MeshBasicMaterial({ color: 0x2563eb, side: THREE.DoubleSide })
      );
      rightBlue.position.set(12, -1, 3);
      rightBlue.rotation.y = -Math.PI / 2;
      envScene.add(rightBlue);

      const bottomBlue = new THREE.Mesh(
        new THREE.PlaneGeometry(22, 10),
        new THREE.MeshBasicMaterial({ color: 0x1d4ed8, side: THREE.DoubleSide })
      );
      bottomBlue.position.set(2, -9, 2);
      bottomBlue.rotation.x = -Math.PI / 2;
      envScene.add(bottomBlue);

      const darkBand1 = new THREE.Mesh(
        new THREE.PlaneGeometry(26, 4),
        new THREE.MeshBasicMaterial({ color: 0x1e293b, side: THREE.DoubleSide })
      );
      darkBand1.position.set(0, 4, -10);
      envScene.add(darkBand1);

      const darkBand2 = new THREE.Mesh(
        new THREE.PlaneGeometry(26, 3.5),
        new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide })
      );
      darkBand2.position.set(0, -3.5, -10);
      envScene.add(darkBand2);

      const envRT = pmremGenerator.fromScene(envScene, 0.035);
      pmremGenerator.dispose();
      return envRT.texture;
    }

    scene.environment = createStudioEnvMap();

    // Studio Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(-5, 8, 9);
    scene.add(keyLight);

    const blueRimLight = new THREE.PointLight(0x2563eb, 38, 22);
    blueRimLight.position.set(4.5, -3.5, 4);
    scene.add(blueRimLight);

    const iceRimLight = new THREE.PointLight(0x93c5fd, 22, 20);
    iceRimLight.position.set(6, 5, 5);
    scene.add(iceRimLight);

    // Materials
    const liquidChromeMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xf4f7fc,
      metalness: 0.98,
      roughness: 0.055,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.55,
    });

    const crystalGlassMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xf4f9ff,
      metalness: 0.06,
      roughness: 0.025,
      reflectivity: 1.0,
      specularIntensity: 1.6,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 2.25,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    });

    const diamondCubeMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xeaf4ff,
      metalness: 0.1,
      roughness: 0.02,
      reflectivity: 1.0,
      specularIntensity: 1.8,
      clearcoat: 1.0,
      clearcoatRoughness: 0.015,
      envMapIntensity: 2.4,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
    });

    /**
     * Build a variable-radius sculpted liquid chrome ribbon tube
     */
    function createLiquidRibbon(points, radiusFn, tubularSegments = 72, radialSegments = 20) {
      const curve = new THREE.CatmullRomCurve3(points);
      const geometry = new THREE.TubeGeometry(curve, tubularSegments, 1, radialSegments, false);
      const pos = geometry.attributes.position;
      const frames = curve.computeFrenetFrames(tubularSegments, false);
      const vertex = new THREE.Vector3();
      const center = new THREE.Vector3();

      for (let i = 0; i <= tubularSegments; i++) {
        const u = i / tubularSegments;
        curve.getPointAt(u, center);
        const r = radiusFn(u);
        const N = frames.normals[i];
        const B = frames.binormals[i];

        for (let j = 0; j <= radialSegments; j++) {
          const v = (j / radialSegments) * Math.PI * 2;
          const sin = Math.sin(v);
          const cos = -Math.cos(v);
          const rx = r;
          const ry = r * 0.72;
          vertex.x = center.x + rx * cos * N.x + ry * sin * B.x;
          vertex.y = center.y + rx * cos * N.y + ry * sin * B.y;
          vertex.z = center.z + rx * cos * N.z + ry * sin * B.z;

          const idx = i * (radialSegments + 1) + j;
          pos.setXYZ(idx, vertex.x, vertex.y, vertex.z);
        }
      }
      geometry.computeVertexNormals();
      return new THREE.Mesh(geometry, liquidChromeMaterial);
    }

    const ribbonGroup = new THREE.Group();
    scene.add(ribbonGroup);

    // Ribbon 1: Top-Right sweeping chrome ribbon behind top of card
    const topRightRibbon = createLiquidRibbon(
      [
        new THREE.Vector3(2.8, 3.8, -2.5),
        new THREE.Vector3(5.2, 3.1, -1.8),
        new THREE.Vector3(7.4, 2.2, -1.2),
        new THREE.Vector3(9.2, 0.8, -1.6),
      ],
      (u) => 0.18 + Math.sin(u * Math.PI) * 0.42
    );
    ribbonGroup.add(topRightRibbon);

    // Ribbon 2: Sculpted teardrop fluid chrome swoop curving from lower-left of card to bottom-right
    const centerSwoopRibbon = createLiquidRibbon(
      [
        new THREE.Vector3(0.45, -0.7, -0.6),
        new THREE.Vector3(1.15, -1.95, -0.4),
        new THREE.Vector3(2.8, -2.75, -0.5),
        new THREE.Vector3(5.3, -2.55, -0.8),
        new THREE.Vector3(8.2, -1.5, -1.2),
      ],
      (u) => {
        const teardrop = Math.exp(-Math.pow((u - 0.14) / 0.18, 2)) * 0.62;
        const tail = 0.18 + Math.sin(u * Math.PI) * 0.24;
        return teardrop + tail;
      }
    );
    ribbonGroup.add(centerSwoopRibbon);

    // Ribbon 3: Smooth metallic chrome wave along bottom-left edge
    const bottomLeftWave = createLiquidRibbon(
      [
        new THREE.Vector3(-9.5, -3.9, -1.5),
        new THREE.Vector3(-6.2, -3.2, -1.0),
        new THREE.Vector3(-3.0, -3.7, -1.2),
        new THREE.Vector3(0.8, -4.3, -1.8),
      ],
      (u) => 0.35 + Math.sin(u * Math.PI) * 0.48
    );
    ribbonGroup.add(bottomLeftWave);

    // Floating 3D Glass & Chrome Objects
    const floatingObjects = [];

    const sphereTopLeft = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 36, 36),
      crystalGlassMaterial
    );
    sphereTopLeft.position.set(1.55, 2.05, 0.8);
    scene.add(sphereTopLeft);
    floatingObjects.push({
      mesh: sphereTopLeft,
      baseY: 2.05,
      baseX: 1.55,
      ampY: 0.16,
      speed: 1.15,
      phase: 0.2,
      rotSpeed: { x: 0.18, y: 0.25, z: 0.08 },
    });

    const sphereBottomLeft = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 36, 36),
      crystalGlassMaterial
    );
    sphereBottomLeft.position.set(-0.22, -2.35, 1.0);
    scene.add(sphereBottomLeft);
    floatingObjects.push({
      mesh: sphereBottomLeft,
      baseY: -2.35,
      baseX: -0.22,
      ampY: 0.18,
      speed: 0.95,
      phase: 1.9,
      rotSpeed: { x: 0.15, y: -0.22, z: 0.1 },
    });

    const sphereLowerRight = new THREE.Mesh(
      new THREE.SphereGeometry(0.48, 36, 36),
      crystalGlassMaterial
    );
    sphereLowerRight.position.set(6.15, -0.78, 1.1);
    scene.add(sphereLowerRight);
    floatingObjects.push({
      mesh: sphereLowerRight,
      baseY: -0.78,
      baseX: 6.15,
      ampY: 0.15,
      speed: 1.05,
      phase: 3.4,
      rotSpeed: { x: -0.14, y: 0.2, z: 0.06 },
    });

    function createFourPointStar() {
      const shape = new THREE.Shape();
      const outer = 0.56;
      const inner = 0.11;
      shape.moveTo(0, outer);
      shape.quadraticCurveTo(inner, inner, outer, 0);
      shape.quadraticCurveTo(inner, -inner, 0, -outer);
      shape.quadraticCurveTo(-inner, -inner, -outer, 0);
      shape.quadraticCurveTo(-inner, inner, 0, outer);

      const extrudeSettings = {
        depth: 0.06,
        bevelEnabled: true,
        bevelSegments: 4,
        steps: 1,
        bevelSize: 0.045,
        bevelThickness: 0.045,
      };
      const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
      geo.center();
      return new THREE.Mesh(geo, liquidChromeMaterial);
    }

    const chromeStar = createFourPointStar();
    chromeStar.position.set(0.82, 0.72, 1.1);
    chromeStar.rotation.set(0.15, 0.25, -0.08);
    scene.add(chromeStar);
    floatingObjects.push({
      mesh: chromeStar,
      baseY: 0.72,
      baseX: 0.82,
      ampY: 0.14,
      speed: 1.25,
      phase: 0.9,
      rotSpeed: { x: 0.12, y: 0.32, z: 0.05 },
      isStar: true,
    });

    const crystalCubeGeo = createRoundedBoxGeometry(0.76, 0.76, 0.76, 4, 0.09);
    const crystalCube = new THREE.Mesh(crystalCubeGeo, diamondCubeMaterial);
    crystalCube.position.set(6.45, 0.78, 1.15);
    crystalCube.rotation.set(0.55, 0.65, 0.25);
    scene.add(crystalCube);
    floatingObjects.push({
      mesh: crystalCube,
      baseY: 0.78,
      baseX: 6.45,
      ampY: 0.17,
      speed: 0.88,
      phase: 2.6,
      rotSpeed: { x: 0.28, y: 0.36, z: 0.16 },
    });

    const mouse = { x: 0, y: 0 };
    const smoothMouse = { x: 0, y: 0 };
    const portraitFloatEl = document.getElementById('portrait-float');
    const gate0El = document.getElementById('gate-0');
    let isTabVisible = true;
    const prefersReducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    window.addEventListener(
      'mousemove',
      (e) => {
        mouse.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
        mouse.y = -(e.clientY / Math.max(1, window.innerHeight)) * 2 + 1;
      },
      { passive: true }
    );

    window.addEventListener('resize', () => {
      const w = window.innerWidth;
      const h = Math.max(1, window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    });

    document.addEventListener('visibilitychange', () => {
      isTabVisible = !document.hidden;
    });

    const clock = new THREE.Clock();

    function animate() {
      requestAnimationFrame(animate);
      if (!isTabVisible) return;
      if (gate0El && gate0El.style.visibility === 'hidden') return;

      const t = prefersReducedMotion ? 0 : clock.getElapsedTime();

      smoothMouse.x += (mouse.x - smoothMouse.x) * 0.055;
      smoothMouse.y += (mouse.y - smoothMouse.y) * 0.055;

      camera.position.x = smoothMouse.x * 0.45;
      camera.position.y = smoothMouse.y * 0.32;
      camera.lookAt(0, 0, 0);

      ribbonGroup.position.y = Math.sin(t * 0.65) * 0.12;
      ribbonGroup.rotation.z = Math.sin(t * 0.45) * 0.015;

      for (const item of floatingObjects) {
        item.mesh.position.y = item.baseY + Math.sin(t * item.speed + item.phase) * item.ampY;
        item.mesh.position.x = item.baseX + Math.cos(t * item.speed * 0.7 + item.phase) * 0.06;

        if (item.isStar) {
          item.mesh.rotation.y = 0.25 + Math.sin(t * 0.9) * 0.25;
          item.mesh.rotation.x = 0.15 + Math.cos(t * 0.8) * 0.12;
        } else {
          item.mesh.rotation.x += item.rotSpeed.x * 0.012;
          item.mesh.rotation.y += item.rotSpeed.y * 0.012;
          item.mesh.rotation.z += item.rotSpeed.z * 0.012;
        }
      }

      if (portraitFloatEl) {
        const floatY = prefersReducedMotion ? 0 : Math.sin(t * 1.1) * 10;
        const driftZ = prefersReducedMotion ? 11 : 11 + Math.sin(t * 0.75) * 0.8;
        const tiltX = smoothMouse.y * 5.5;
        const tiltY = smoothMouse.x * 6.5;

        portraitFloatEl.style.transform =
          `translate3d(0, ${floatY.toFixed(2)}px, 0) ` +
          `rotateZ(${driftZ.toFixed(2)}deg) ` +
          `rotateX(${tiltX.toFixed(2)}deg) ` +
          `rotateY(${tiltY.toFixed(2)}deg)`;
      }

      renderer.render(scene, camera);
    }

    window.heroSceneNscare = { renderer, scene, camera };
    animate();
  }

  window.addEventListener('DOMContentLoaded', initHeroSceneNscare);
})();
