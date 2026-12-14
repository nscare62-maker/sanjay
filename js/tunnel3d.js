/**
 * Pearl-White Kinetic Lattice, Orbital Gyro Rings & Crystalline Field (Gates 1 - 5 Only)
 * - Intentionally sleeps whenever Gate 0 (Hero) is settled in view so Hero retains its own untouched 3D scene
 * - Lightweight 60fps Three.js procedural scene (zero GLB stall, zero transmission double-render pass):
 *   1. Flowing pearl-silver & ice-blue wireframe wave lattice undulating smoothly with scroll cadence
 *   2. Counter-rotating silver chrome & sapphire orbital gyro rings around viewport outer perimeter
 *   3. Floating faceted crystal octahedron prisms with responsive mouse & scroll-velocity parallax
 *   4. Subtle drifting sapphire & ice-white depth bokeh particles
 */

class MotionGraphicSpace {
  constructor() {
    this.canvas = document.getElementById('motionGraphicCanvas');
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.isMobile = this.width < 768;

    this.mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
    this.scrollVelocity = 0;
    this.cameraZ = 0;
    this.targetDiveShift = 0;
    this.diveShift = 0;
    this.time = 0;
    this.useWebGL = false;
    this.isTabVisible = true;

    this.orbitalRings = [];
    this.crystalPrisms = [];
    this.waveGeo = null;
    this.waveBaseZ = null;
    this.particleField = null;
    this.particles2D = [];

    this.init();
  }

  init() {
    if (!this.canvas) return;

    window.addEventListener('resize', () => this.resize());
    window.addEventListener(
      'mousemove',
      (e) => {
        this.mouse.targetX = (e.clientX / Math.max(1, this.width) - 0.5) * 2;
        this.mouse.targetY = (e.clientY / Math.max(1, this.height) - 0.5) * 2;
      },
      { passive: true }
    );

    document.addEventListener('visibilitychange', () => {
      this.isTabVisible = !document.hidden;
    });

    if (typeof THREE !== 'undefined') {
      try {
        this.initThreeScene();
        this.useWebGL = true;
        this.animateWebGL();
        return;
      } catch (err) {
        console.warn('WebGL Three.js initialization fell back to 2D pearl canvas:', err);
      }
    }

    this.initFallback2D();
  }

  static buildStudioEnvTexture(renderer) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0xe6eef9);

    const addPanel = (w, h, color, x, y, z, rx, ry) => {
      const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      mesh.position.set(x, y, z);
      mesh.rotation.set(rx, ry, 0);
      envScene.add(mesh);
    };

    addPanel(28, 28, 0xffffff, 0, 12, 0, Math.PI / 2, 0);
    addPanel(24, 6, 0x93c5fd, -10, 4, -8, 0, Math.PI / 4);
    addPanel(24, 6, 0x2563eb, 10, -4, -8, 0, -Math.PI / 4);
    addPanel(26, 4, 0x334155, 0, -2, -12, 0, 0);

    const envRT = pmrem.fromScene(envScene, 0.03);
    pmrem.dispose();
    return envRT.texture;
  }

  buildBackdropGradientTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, '#eef2f9');
    grad.addColorStop(0.5, '#f6f9fe');
    grad.addColorStop(1, '#dce7f7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    const iceBloom = ctx.createRadialGradient(200, 68, 10, 200, 68, 150);
    iceBloom.addColorStop(0, 'rgba(96, 165, 250, 0.24)');
    iceBloom.addColorStop(0.55, 'rgba(147, 197, 253, 0.14)');
    iceBloom.addColorStop(1, 'rgba(147, 197, 253, 0)');
    ctx.fillStyle = iceBloom;
    ctx.fillRect(0, 0, 256, 256);

    const lowerGlow = ctx.createRadialGradient(54, 210, 8, 54, 210, 145);
    lowerGlow.addColorStop(0, 'rgba(59, 130, 246, 0.18)');
    lowerGlow.addColorStop(1, 'rgba(59, 130, 246, 0)');
    ctx.fillStyle = lowerGlow;
    ctx.fillRect(0, 0, 256, 256);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  initThreeScene() {
    this.scene = new THREE.Scene();
    this.scene.background = this.buildBackdropGradientTexture();
    this.scene.fog = new THREE.FogExp2(0xebf1fa, 0.022);

    this.camera = new THREE.PerspectiveCamera(44, this.width / Math.max(1, this.height), 0.1, 70);
    this.camera.position.set(0, 0, 14);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !this.isMobile,
      alpha: false,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(this.width, this.height, false);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.15 : 1.4));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;

    // Clean three-point lighting (fast single-pass shaders)
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.35);
    this.scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.65);
    keyLight.position.set(6, 9, 10);
    this.scene.add(keyLight);

    const blueAccent = new THREE.DirectionalLight(0x3b82f6, 1.1);
    blueAccent.position.set(-7, -3, 6);
    this.scene.add(blueAccent);

    // 1. Undulating Pearl-Silver Silk Wireframe Lattice across lower horizon
    const cols = this.isMobile ? 22 : 34;
    const rows = this.isMobile ? 10 : 14;
    this.waveGeo = new THREE.PlaneGeometry(34, 15, cols, rows);
    const pos = this.waveGeo.attributes.position;
    this.waveBaseZ = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      this.waveBaseZ[i] = pos.getZ(i);
    }

    const waveWireMat = new THREE.MeshBasicMaterial({
      color: 0x60a5fa,
      wireframe: true,
      transparent: true,
      opacity: 0.22
    });
    this.waveMesh = new THREE.Mesh(this.waveGeo, waveWireMat);
    this.waveMesh.rotation.x = -Math.PI * 0.36;
    this.waveMesh.position.set(0, -4.4, -3.5);
    this.scene.add(this.waveMesh);

    // Secondary bright horizon ribbon grid framing top depth
    const topWaveMat = new THREE.MeshBasicMaterial({
      color: 0x94a3b8,
      wireframe: true,
      transparent: true,
      opacity: 0.14
    });
    this.topWaveMesh = new THREE.Mesh(this.waveGeo, topWaveMat);
    this.topWaveMesh.rotation.x = Math.PI * 0.39;
    this.topWaveMesh.position.set(0, 6.2, -6.5);
    this.scene.add(this.topWaveMesh);

    // 2. Kinetic Orbital Gyro Rings (framing outer perimeter without obscuring card text)
    const ringSpecs = [
      { radius: 3.15, tube: 0.026, pos: [-7.4, 2.6, -4.5], rot: [0.65, 0.4, 0.2], color: 0x2563eb, opacity: 0.26, speedX: 0.0022, speedY: 0.0032 },
      { radius: 2.35, tube: 0.02, pos: [-7.4, 2.6, -4.5], rot: [-0.5, 0.9, -0.3], color: 0x64748b, opacity: 0.24, speedX: -0.003, speedY: 0.0024 },
      { radius: 3.6, tube: 0.028, pos: [7.6, -2.1, -5.2], rot: [0.5, -0.6, 0.4], color: 0x3b82f6, opacity: 0.25, speedX: 0.0018, speedY: -0.0028 },
      { radius: 2.65, tube: 0.018, pos: [7.6, -2.1, -5.2], rot: [-0.7, -0.2, 0.5], color: 0x94a3b8, opacity: 0.28, speedX: -0.0025, speedY: -0.002 }
    ];

    ringSpecs.forEach((cfg, idx) => {
      const geo = new THREE.TorusGeometry(cfg.radius, cfg.tube, 10, 64);
      const mat = new THREE.MeshStandardMaterial({
        color: cfg.color,
        metalness: 0.72,
        roughness: 0.24,
        transparent: true,
        opacity: cfg.opacity
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(...cfg.pos);
      mesh.rotation.set(...cfg.rot);
      this.scene.add(mesh);
      this.orbitalRings.push({
        mesh,
        basePos: new THREE.Vector3(...cfg.pos),
        speedX: cfg.speedX,
        speedY: cfg.speedY,
        phase: idx * 1.4
      });
    });

    // 3. Floating Faceted Crystal Prisms (Octahedrons) at outer depth margins
    const prismSpecs = this.isMobile
      ? [
          { pos: [-3.8, 3.2, -5.5], scale: 0.42, color: 0x93c5fd, speed: 0.55 },
          { pos: [3.9, -2.8, -5.0], scale: 0.36, color: 0x3b82f6, speed: 0.48 }
        ]
      : [
          { pos: [-8.2, -3.4, -3.2], scale: 0.52, color: 0x60a5fa, speed: 0.52 },
          { pos: [8.4, 3.5, -3.6], scale: 0.48, color: 0x93c5fd, speed: 0.46 },
          { pos: [-5.6, 4.4, -7.2], scale: 0.62, color: 0xcbd5e1, speed: 0.38 },
          { pos: [6.0, -4.3, -6.5], scale: 0.56, color: 0x3b82f6, speed: 0.44 },
          { pos: [-9.2, 0.4, -6.0], scale: 0.38, color: 0x94a3b8, speed: 0.62 },
          { pos: [9.4, 0.2, -5.8], scale: 0.44, color: 0x60a5fa, speed: 0.56 }
        ];

    const octGeo = new THREE.OctahedronGeometry(1, 0);
    prismSpecs.forEach((cfg, idx) => {
      const mat = new THREE.MeshStandardMaterial({
        color: cfg.color,
        metalness: 0.45,
        roughness: 0.18,
        flatShading: true,
        transparent: true,
        opacity: 0.58
      });
      const mesh = new THREE.Mesh(octGeo, mat);
      mesh.position.set(...cfg.pos);
      mesh.scale.setScalar(cfg.scale);
      mesh.rotation.set(idx * 0.5, idx * 0.8, 0.3);
      this.scene.add(mesh);
      this.crystalPrisms.push({
        mesh,
        basePos: new THREE.Vector3(...cfg.pos),
        speed: cfg.speed,
        phase: idx * 1.15
      });
    });

    // 4. Lightweight Ambient Sapphire & Silver Bokeh Dust
    const count = this.isMobile ? 28 : 54;
    const ptPositions = new Float32Array(count * 3);
    const ptColors = new Float32Array(count * 3);
    const palette = [
      new THREE.Color(0x2563eb),
      new THREE.Color(0x93c5fd),
      new THREE.Color(0x94a3b8)
    ];

    for (let i = 0; i < count; i++) {
      ptPositions[i * 3] = (Math.random() - 0.5) * 26;
      ptPositions[i * 3 + 1] = (Math.random() - 0.5) * 16;
      ptPositions[i * 3 + 2] = -2 - Math.random() * 14;
      const c = palette[i % palette.length];
      ptColors[i * 3] = c.r;
      ptColors[i * 3 + 1] = c.g;
      ptColors[i * 3 + 2] = c.b;
    }

    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(ptPositions, 3));
    dustGeo.setAttribute('color', new THREE.BufferAttribute(ptColors, 3));
    const dustMat = new THREE.PointsMaterial({
      size: 0.085,
      vertexColors: true,
      transparent: true,
      opacity: 0.5
    });
    this.particleField = new THREE.Points(dustGeo, dustMat);
    this.scene.add(this.particleField);

    // Pre-compile shaders & populate initial buffer at boot so first scroll has zero hitch
    this.renderer.render(this.scene, this.camera);
  }

  animateWebGL() {
    requestAnimationFrame(() => this.animateWebGL());
    if (!this.isTabVisible) return;

    // Sleep completely when Hero (Gate 0) is stationary so Hero canvas renders uncontested at 60fps
    if (this.cameraZ < 24 && Math.abs(this.scrollVelocity) < 0.05) {
      return;
    }

    this.time += 0.014;

    this.mouse.x += (this.mouse.targetX - this.mouse.x) * 0.05;
    this.mouse.y += (this.mouse.targetY - this.mouse.y) * 0.05;

    const scrollRatio = Math.max(0, Math.min(1, this.cameraZ / 7500));
    this.targetDiveShift = scrollRatio * 3.6;
    this.diveShift += (this.targetDiveShift - this.diveShift) * 0.09;

    this.camera.position.x = this.mouse.x * 0.65;
    this.camera.position.y = -this.diveShift * 0.35 - this.mouse.y * 0.4;
    this.camera.lookAt(0, -this.diveShift * 0.3, -4);

    // Undulate silk depth lattice wave cleanly
    if (this.waveGeo) {
      const pos = this.waveGeo.attributes.position;
      const velBoost = Math.min(1.6, Math.abs(this.scrollVelocity) * 0.02);
      const t = this.time + scrollRatio * 2.5;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const wave =
          Math.sin(x * 0.32 + t * 0.9) * (0.48 + velBoost * 0.25) +
          Math.cos(y * 0.48 + t * 0.7) * 0.34;
        pos.setZ(i, this.waveBaseZ[i] + wave);
      }
      pos.needsUpdate = true;
    }

    // Orbit gyro rings smoothly around outer framing margins
    const velSpin = Math.min(0.018, Math.abs(this.scrollVelocity) * 0.00018);
    for (let i = 0; i < this.orbitalRings.length; i++) {
      const r = this.orbitalRings[i];
      r.mesh.rotation.x += r.speedX + velSpin * (i % 2 === 0 ? 1 : -1);
      r.mesh.rotation.y += r.speedY;
      r.mesh.position.y = r.basePos.y + Math.sin(this.time * 0.55 + r.phase) * 0.22;
    }

    // Rotate crystal octahedrons with soft drift
    for (let i = 0; i < this.crystalPrisms.length; i++) {
      const p = this.crystalPrisms[i];
      p.mesh.position.y = p.basePos.y + Math.sin(this.time * p.speed + p.phase) * 0.32;
      p.mesh.rotation.x += 0.006 * p.speed;
      p.mesh.rotation.y += 0.009 * p.speed;
    }

    if (this.particleField) {
      this.particleField.rotation.y = this.time * 0.03 + this.mouse.x * 0.04;
      this.particleField.position.y = (scrollRatio - 0.5) * 1.4;
    }

    this.renderer.render(this.scene, this.camera);
  }

  /* ============================================================
     FALLBACK 2D CANVAS (ORBITAL ARCS & PEARL WAVE)
     ============================================================ */
  initFallback2D() {
    this.ctx = this.canvas.getContext('2d');
    this.resizeFallback2D();

    for (let i = 0; i < 16; i++) {
      this.particles2D.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        r: Math.random() * 14 + 6,
        vy: -Math.random() * 0.2 - 0.06,
        vx: (Math.random() - 0.5) * 0.16
      });
    }

    this.animateFallback2D();
  }

  resizeFallback2D() {
    if (!this.ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.4);
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  animateFallback2D() {
    requestAnimationFrame(() => this.animateFallback2D());
    if (!this.isTabVisible) return;
    if (this.cameraZ < 24 && Math.abs(this.scrollVelocity) < 0.05) return;

    this.time += 0.014;
    const ctx = this.ctx;
    ctx.fillStyle = '#eef2fa';
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.strokeStyle = 'rgba(37, 99, 235, 0.16)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(this.width * 0.16, this.height * 0.25, 190, 95, this.time * 0.2, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(100, 116, 139, 0.18)';
    ctx.beginPath();
    ctx.ellipse(this.width * 0.84, this.height * 0.78, 220, 110, -this.time * 0.18, 0, Math.PI * 2);
    ctx.stroke();

    for (const p of this.particles2D) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.y < -30) p.y = this.height + 30;
      if (p.x < -30) p.x = this.width + 30;
      if (p.x > this.width + 30) p.x = -30;

      ctx.fillStyle = 'rgba(147, 197, 253, 0.26)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  resize() {
    this.width = window.innerWidth;
    this.height = Math.max(1, window.innerHeight);
    this.isMobile = this.width < 768;

    if (this.useWebGL && this.renderer && this.camera) {
      this.camera.aspect = this.width / this.height;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(this.width, this.height, false);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.15 : 1.4));
    } else if (!this.useWebGL) {
      this.resizeFallback2D();
    }
  }

  setTheme() {}

  updateVelocity(vel) {
    this.scrollVelocity = vel;
  }
}

let motionTunnel = null;
window.addEventListener('DOMContentLoaded', () => {
  motionTunnel = new MotionGraphicSpace();
});
