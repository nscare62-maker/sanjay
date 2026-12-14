/**
 * Interactive 3D Hero Portrait Glass Card Stage (Three.js + GLB Asset Pack)
 * - Exact Pearl-White Reference Composition around the Right Hero Stage:
 *   • Tilted Rectangular Frosted-Glass & Chrome Card Frame (03_portrait_glass_card_frame.glb)
 *   • Luminous Ice-Blue Backlight Halo + Soft Corner Sparkle + "Full Stack Developer" Pill
 *   • Surrounding 3D Props Extracted from the GLB Asset Pack:
 *     - Top-left Clear Glass Bubble (11 o'clock) from 02_glass_bubbles.glb
 *     - 4-Point Silver Chrome Star (10 o'clock)
 *     - Liquid Chrome Abstract Sculpture (8 o'clock) from 05_abstract_chrome_sculpture.glb
 *     - Lower-left Glass Bubble (7 o'clock) from 02_glass_bubbles.glb
 *     - Faceted Clear Glass Crystal (3 o'clock) from 04_glass_crystal_pair.glb
 *     - Lower-right Glass Bubble (4 o'clock) from 02_glass_bubbles.glb
 * - Preserves Sanjay's existing portrait image (assets/nscare-portrait.jpg or user upload)
 * - Calm subtle floating + cushioned mouse-responsive 3D tilt
 */

class HeroPortraitCard3D {
  constructor() {
    this.stageEl = document.getElementById('heroCardStage');
    this.canvas = document.getElementById('heroPortrait3DCanvas');
    this.fallbackImg = document.getElementById('heroProfileImg');
    if (!this.stageEl || !this.canvas || typeof THREE === 'undefined' || typeof portfolioGLBLoader === 'undefined') {
      return;
    }

    this.isTabVisible = true;
    this.isActive = false;
    this.time = 0;

    // Gentle diagonal reference tilt: angled forward/left in 3D with a sleek slanted cant
    this.baseTilt = { x: 0.06, y: -0.18, z: -0.095 };
    this.pointer = { targetX: 0, targetY: 0, curX: 0, curY: 0 };

    this.cardPivot = null;
    this.portraitMesh = null;
    this.portraitMat = null;
    this.orbitProps = [];

    this.init();
  }

  async init() {
    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.reducedMotion = !!prefersReducedMotion;

    const rect = this.canvas.getBoundingClientRect();
    const width = Math.max(300, Math.round(rect.width) || 480);
    const height = Math.max(320, Math.round(rect.height) || 510);

    try {
      this.scene = new THREE.Scene();

      // Tuned camera framing so tilted card + all 6 orbiting props fit inside the stage without clipping
      this.camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 30);
      this.camera.position.set(-0.04, 0.0, 6.75);
      this.camera.lookAt(-0.04, 0, 0);

      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        alpha: true,
        premultipliedAlpha: false,
        powerPreference: 'high-performance'
      });
      this.renderer.setSize(width, height, false);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.14;
      this.renderer.setClearColor(0x000000, 0);

      if (typeof MotionGraphicSpace !== 'undefined') {
        this.envTexture = MotionGraphicSpace.buildStudioEnvTexture(this.renderer);
        this.scene.environment = this.envTexture;
      }

      // Studio Portrait Lighting matching Pearl White / Chrome / Ice Blue highlights
      const hemi = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.4);
      this.scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xffffff, 2.15);
      keyLight.position.set(5, 7, 8);
      this.scene.add(keyLight);

      const iceRimLight = new THREE.DirectionalLight(0xa9d5ff, 1.85);
      iceRimLight.position.set(-4.5, 2.5, -3.5);
      this.scene.add(iceRimLight);

      const glowPoint = new THREE.PointLight(0x60a5fa, 9.5, 16);
      glowPoint.position.set(0.8, -1.6, 2.8);
      this.scene.add(glowPoint);

      this.cardPivot = new THREE.Group();
      this.cardPivot.position.set(0.14, 0.04, 0);
      this.scene.add(this.cardPivot);

      await this.buildModels();

      this.stageEl.classList.add('has-3d');
      this.isActive = true;

      this.bindEvents();
      this.animate();
    } catch (err) {
      console.warn('[HeroPortraitCard3D] Falling back to CSS glass card:', err);
      this.stageEl.classList.remove('has-3d');
    }
  }

  async buildModels() {
    // 1. Load 03_portrait_glass_card_frame.glb
    const frameGroup = await portfolioGLBLoader.load('03_portrait_glass_card_frame.glb', {
      transparentCanvas: true,
      flatShading: true
    });

    frameGroup.traverse((child) => {
      if (!child.isMesh) return;
      if (child.name === 'PortraitGlassCard_5') {
        // Raised Clear Glass Pill Bar aligned cleanly to lower-left inside the card
        child.position.x = -0.18;
        child.scale.set(0.92, 0.96, 1.0);
        child.material = new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          metalness: 0.04,
          roughness: 0.14,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
          transparent: true,
          opacity: 0.62,
          envMapIntensity: 1.9
        });
      } else if (child.name === 'PortraitGlassCard_0') {
        // Frosted Ice Glass Backing Slab
        child.material = new THREE.MeshPhysicalMaterial({
          color: 0xeaf3ff,
          metalness: 0.06,
          roughness: 0.16,
          clearcoat: 1.0,
          clearcoatRoughness: 0.05,
          transparent: true,
          opacity: 0.52,
          envMapIntensity: 2.0
        });
      } else if (/PortraitGlassCard_[1-4]/.test(child.name)) {
        // Luminous Ice-Blue & Polished Silver Chrome Frame Bezel
        child.material = new THREE.MeshPhysicalMaterial({
          color: 0xdbeafe,
          metalness: 0.96,
          roughness: 0.07,
          clearcoat: 1.0,
          clearcoatRoughness: 0.03,
          emissive: new THREE.Color(0x60a5fa),
          emissiveIntensity: 0.16,
          envMapIntensity: 2.2
        });
      }
    });

    this.cardPivot.add(frameGroup);

    // Subtle soft ice-blue outer rim aura behind the glass card
    const haloTex = this.createIceHaloTexture();
    const haloMat = new THREE.MeshBasicMaterial({
      map: haloTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      toneMapped: false
    });
    const haloPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.35, 3.95), haloMat);
    haloPlane.position.set(0, -0.04, -0.14);
    this.cardPivot.add(haloPlane);

    // 2. Portrait Photo Plane fitted inside chrome frame rails
    this.portraitMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      toneMapped: false
    });
    this.portraitMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.19, 2.79), this.portraitMat);
    this.portraitMesh.position.set(0, 0, 0.034);
    this.portraitMesh.name = 'HeroPortraitPhotoPlane';
    this.cardPivot.add(this.portraitMesh);

    // Load Sanjay's existing portrait (never replaced with third-party reference person)
    this.setPortraitSource(this.resolveInitialPortraitSrc());

    // 3. Soft Clear Glass Glaze & Crisp Ice-Blue Inner Reflection Sweep
    const glazeMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.19, 2.79),
      new THREE.MeshPhysicalMaterial({
        color: 0xeef6ff,
        metalness: 0.04,
        roughness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
        reflectivity: 1.0,
        transparent: true,
        opacity: 0.09,
        envMapIntensity: 2.35,
        depthWrite: false
      })
    );
    glazeMesh.position.set(0, 0, 0.052);
    this.cardPivot.add(glazeMesh);

    // Subtle top-right 4-point sparkle symbol inside glass card (matching reference top-right star accent)
    const sparkleMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.26, 0.26),
      new THREE.MeshBasicMaterial({
        map: this.createCardSparkleTexture(),
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        toneMapped: false
      })
    );
    sparkleMesh.position.set(0.84, 1.14, 0.068);
    this.cardPivot.add(sparkleMesh);

    // 4. Lower-Left Frosted Role Pill Docked on PortraitGlassCard_5
    const pillTex = this.createRolePillTexture('Full Stack Developer');
    const pillLabelMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.42, 0.23),
      new THREE.MeshBasicMaterial({
        map: pillTex,
        transparent: true,
        toneMapped: false,
        depthWrite: false
      })
    );
    pillLabelMesh.position.set(-0.18, -1.08, 0.128);
    this.cardPivot.add(pillLabelMesh);

    // 5. Reference Surrounding GLB Props Around the Card Stage
    try {
      const [bubblesGrp, crystalGrp, sculptureGrp] = await Promise.all([
        portfolioGLBLoader.load('02_glass_bubbles.glb', { transparentCanvas: true }),
        portfolioGLBLoader.load('04_glass_crystal_pair.glb', { transparentCanvas: true, flatShading: true }),
        portfolioGLBLoader.load('05_abstract_chrome_sculpture.glb', { transparentCanvas: true })
      ]);

      // Extract single clear glass sphere mesh from 02_glass_bubbles.glb so we place exact clock bubbles
      let singleBubbleGeo = null;
      let singleBubbleMat = null;
      bubblesGrp.traverse((c) => {
        if (c.isMesh && /GlassBubbles_0/i.test(c.name) && !singleBubbleGeo) {
          singleBubbleGeo = c.geometry;
          singleBubbleMat = c.material;
        }
      });

      const makeGlassSphere = (scale, pos, ampY, speed, phase) => {
        if (!singleBubbleGeo) return;
        const sphereMat = singleBubbleMat.clone();
        sphereMat.color.setHex(0xd4e8ff);
        sphereMat.opacity = 0.48;
        sphereMat.iridescence = 0.55;
        sphereMat.envMapIntensity = 2.65;
        const m = new THREE.Mesh(singleBubbleGeo, sphereMat);
        m.scale.setScalar(scale);
        m.position.set(...pos);
        this.scene.add(m);
        this.orbitProps.push({
          obj: m,
          basePos: m.position.clone(),
          baseRot: m.rotation.clone(),
          ampY,
          speed,
          spinX: 0.0008,
          spinY: 0.0018,
          phase
        });
      };

      // Exact reference 3 bubbles around card:
      // 11 o'clock top-left of card
      makeGlassSphere(0.46, [-0.66, 1.38, 0.34], 0.045, 0.62, 0.2);
      // 7 o'clock bottom-left below chrome sculpture
      makeGlassSphere(0.38, [-1.36, -1.32, 0.42], 0.038, 0.56, 1.8);
      // 4 o'clock lower-right beside card
      makeGlassSphere(0.42, [1.56, -0.42, 0.38], 0.042, 0.52, 3.1);

      // 8-9 o'clock: 05_abstract_chrome_sculpture.glb cradling the lower-left edge of the card
      const leftSculpture = sculptureGrp.clone();
      leftSculpture.position.set(-1.18, -0.58, -0.16);
      leftSculpture.rotation.set(0.35, 0.72, -0.32);
      leftSculpture.scale.setScalar(0.68);
      this.scene.add(leftSculpture);
      this.orbitProps.push({
        obj: leftSculpture,
        basePos: leftSculpture.position.clone(),
        baseRot: leftSculpture.rotation.clone(),
        ampY: 0.032,
        speed: 0.48,
        spinX: 0,
        spinY: 0.0011,
        phase: 0.9
      });

      // 10 o'clock left of card: Polished Silver Chrome 4-Point Star
      const chromeStar = this.createChromeStarMesh();
      chromeStar.position.set(-1.38, 0.54, 0.25);
      chromeStar.rotation.set(0.18, 0.22, -0.05);
      chromeStar.scale.setScalar(0.46);
      this.scene.add(chromeStar);
      this.orbitProps.push({
        obj: chromeStar,
        basePos: chromeStar.position.clone(),
        baseRot: chromeStar.rotation.clone(),
        ampY: 0.036,
        speed: 0.55,
        spinX: 0.0005,
        spinY: 0.0016,
        phase: 2.3
      });

      // 3 o'clock right of card: Faceted Clear Glass Crystal from 04_glass_crystal_pair.glb
      let primaryCrystalGeo = null;
      let primaryCrystalMat = null;
      crystalGrp.traverse((c) => {
        if (c.isMesh && /GlassCrystals_0/i.test(c.name) && !primaryCrystalGeo) {
          primaryCrystalGeo = c.geometry;
          primaryCrystalMat = c.material;
        }
      });

      if (primaryCrystalGeo) {
        const cryMat = primaryCrystalMat.clone();
        cryMat.color.setHex(0xcbe2ff);
        cryMat.opacity = 0.58;
        cryMat.iridescence = 0.55;
        cryMat.envMapIntensity = 2.7;
        const crystalMesh = new THREE.Mesh(primaryCrystalGeo, cryMat);
        crystalMesh.position.set(1.58, 0.52, 0.24);
        crystalMesh.rotation.set(0.42, -0.55, 0.28);
        crystalMesh.scale.setScalar(0.33);
        this.scene.add(crystalMesh);
        this.orbitProps.push({
          obj: crystalMesh,
          basePos: crystalMesh.position.clone(),
          baseRot: crystalMesh.rotation.clone(),
          ampY: 0.04,
          speed: 0.5,
          spinX: 0.0012,
          spinY: -0.0018,
          phase: 1.4
        });
      }
    } catch (accentErr) {
      console.warn('[HeroPortraitCard3D] Optional card accents skipped:', accentErr);
    }
  }

  createChromeStarMesh() {
    const starShape = new THREE.Shape();
    const outerR = 0.72;
    const innerR = 0.14;
    for (let p = 0; p < 8; p++) {
      const ang = (p * Math.PI) / 4;
      const rad = p % 2 === 0 ? outerR : innerR;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (p === 0) starShape.moveTo(px, py);
      else starShape.lineTo(px, py);
    }
    starShape.closePath();

    const geo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 4
    });
    geo.center();

    const mat = new THREE.MeshPhysicalMaterial({
      color: 0xd9e3f2,
      metalness: 0.98,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      emissive: new THREE.Color(0x3b82f6),
      emissiveIntensity: 0.09,
      envMapIntensity: 2.45
    });
    return new THREE.Mesh(geo, mat);
  }

  createIceHaloTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 320;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 165, 36, 128, 165, 136);
    g.addColorStop(0, 'rgba(59, 130, 246, 0.58)');
    g.addColorStop(0.5, 'rgba(96, 165, 250, 0.42)');
    g.addColorStop(0.8, 'rgba(147, 197, 253, 0.18)');
    g.addColorStop(1, 'rgba(169, 213, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 320);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  createCardSparkleTexture() {
    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 96;
    const ctx = c.getContext('2d');
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(48, 8);
    ctx.quadraticCurveTo(50, 46, 88, 48);
    ctx.quadraticCurveTo(50, 50, 48, 88);
    ctx.quadraticCurveTo(46, 50, 8, 48);
    ctx.quadraticCurveTo(46, 46, 48, 8);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fill();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  resolveInitialPortraitSrc() {
    try {
      const saved = localStorage.getItem('sanjay_hero_photo');
      if (saved && saved.startsWith('data:image')) {
        return saved;
      }
    } catch (e) {}

    const isFileProtocol = window.location && window.location.protocol === 'file:';
    if (isFileProtocol && window.PORTFOLIO_GLB_BUNDLE && window.PORTFOLIO_GLB_BUNDLE.portraitDataUri) {
      return window.PORTFOLIO_GLB_BUNDLE.portraitDataUri;
    }

    return 'assets/nscare-portrait.jpg';
  }

  setPortraitSource(src) {
    if (!this.portraitMat) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const tex = this.createRoundedCoverTexture(img, 880, 1120, 68);
        if (this.portraitMat.map) {
          this.portraitMat.map.dispose();
        }
        this.portraitMat.map = tex;
        this.portraitMat.needsUpdate = true;
      } catch (err) {
        console.warn('[HeroPortraitCard3D] Could not bind portrait texture cleanly:', err);
        if (window.PORTFOLIO_GLB_BUNDLE && window.PORTFOLIO_GLB_BUNDLE.portraitDataUri && src !== window.PORTFOLIO_GLB_BUNDLE.portraitDataUri) {
          this.setPortraitSource(window.PORTFOLIO_GLB_BUNDLE.portraitDataUri);
        }
      }
    };
    img.onerror = () => {
      if (src !== 'assets/sanjay-portrait.jpg') {
        this.setPortraitSource('assets/sanjay-portrait.jpg');
      }
    };
    img.src = src;
  }

  createRoundedCoverTexture(img, targetW, targetH, radius) {
    const offCanvas = document.createElement('canvas');
    offCanvas.width = targetW;
    offCanvas.height = targetH;
    const ctx = offCanvas.getContext('2d');

    ctx.clearRect(0, 0, targetW, targetH);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(radius, 0);
    ctx.lineTo(targetW - radius, 0);
    ctx.quadraticCurveTo(targetW, 0, targetW, radius);
    ctx.lineTo(targetW, targetH - radius);
    ctx.quadraticCurveTo(targetW, targetH, targetW - radius, targetH);
    ctx.lineTo(radius, targetH);
    ctx.quadraticCurveTo(0, targetH, 0, targetH - radius);
    ctx.lineTo(0, radius);
    ctx.quadraticCurveTo(0, 0, radius, 0);
    ctx.closePath();
    ctx.clip();

    const imgRatio = img.width / Math.max(1, img.height);
    const boxRatio = targetW / targetH;
    let drawW, drawH, drawX, drawY;

    if (imgRatio > boxRatio) {
      drawH = targetH;
      drawW = targetH * imgRatio;
      drawX = (targetW - drawW) * 0.5;
      drawY = 0;
    } else {
      drawW = targetW;
      drawH = targetW / imgRatio;
      drawX = 0;
      drawY = (targetH - drawH) * 0.14;
    }

    ctx.drawImage(img, drawX, drawY, drawW, drawH);

    // Subtle soft ice edge reflection inside glass card
    const scrim = ctx.createLinearGradient(0, targetH * 0.65, 0, targetH);
    scrim.addColorStop(0, 'rgba(17, 24, 39, 0)');
    scrim.addColorStop(1, 'rgba(17, 24, 39, 0.25)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, targetW, targetH);

    ctx.restore();

    const tex = new THREE.CanvasTexture(offCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, this.renderer ? this.renderer.capabilities.getMaxAnisotropy() : 4);
    tex.needsUpdate = true;
    return tex;
  }

  createRolePillTexture(label) {
    const w = 620;
    const h = 100;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');

    ctx.beginPath();
    ctx.roundRect(10, 10, w - 20, h - 20, 40);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(200, 208, 220, 0.95)';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(72, h / 2, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#2563EB';
    ctx.fill();

    ctx.fillStyle = '#111827';
    ctx.font = '700 32px "Space Grotesk", "Inter", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(label, 102, h / 2 + 1);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  bindEvents() {
    this.stageEl.addEventListener('mousemove', (e) => {
      const rect = this.stageEl.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
      this.pointer.targetX = nx;
      this.pointer.targetY = ny;
    }, { passive: true });

    this.stageEl.addEventListener('mouseleave', () => {
      this.pointer.targetX = 0;
      this.pointer.targetY = 0;
    }, { passive: true });

    window.addEventListener('resize', () => this.resize());
    document.addEventListener('visibilitychange', () => {
      this.isTabVisible = !document.hidden;
    });
  }

  resize() {
    if (!this.renderer || !this.camera || !this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const width = Math.round(rect.width);
    const height = Math.round(rect.height);
    if (width <= 0 || height <= 0) return;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    if (!this.isTabVisible || !this.isActive || !this.renderer) return;

    const gate0 = document.getElementById('gate-0');
    if (gate0 && gate0.style.visibility === 'hidden') return;

    if (!this.reducedMotion) {
      this.time += 0.008;
    }

    // Calm, cushioned mouse tilt response
    this.pointer.curX += (this.pointer.targetX - this.pointer.curX) * 0.045;
    this.pointer.curY += (this.pointer.targetY - this.pointer.curY) * 0.045;

    if (this.cardPivot) {
      const floatY = this.reducedMotion ? 0 : Math.sin(this.time * 1.1) * 0.045;
      const swayY = this.reducedMotion ? 0 : Math.sin(this.time * 0.65) * 0.022;

      this.cardPivot.position.y = 0.04 + floatY;
      this.cardPivot.rotation.y = this.baseTilt.y + swayY + this.pointer.curX * 0.16;
      this.cardPivot.rotation.x = this.baseTilt.x - this.pointer.curY * 0.12;
      this.cardPivot.rotation.z = this.baseTilt.z;
    }

    for (let item of this.orbitProps) {
      if (!this.reducedMotion) {
        item.obj.position.y = item.basePos.y + Math.sin(this.time * item.speed + item.phase) * item.ampY;
        item.obj.rotation.x += item.spinX;
        item.obj.rotation.y += item.spinY;
      }
    }

    this.renderer.render(this.scene, this.camera);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.heroPortraitCard3D = new HeroPortraitCard3D();
});
