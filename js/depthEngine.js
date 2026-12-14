/**
 * Smooth Vertical Section Scroll Engine (Strict 1-Page-Per-Gesture Snap & Settle)
 * - Fixed-duration cubic ease-out transitions between gates (independent of 60Hz/120Hz refresh rate)
 * - Inertia-tail & settle-lock filtering so continuous scroll / trackpad momentum ALWAYS stops
 *   firmly on the next page instead of gliding past multiple pages
 * - Boundary-dwell protection when scrolling inside tall `.gate-frame` panels
 * - Layer culling & idle rAF loop sleeping for crisp 60fps performance
 */

class DepthEngine {
  constructor() {
    this.worldEl = document.getElementById('tunnelWorld');
    this.gates = [];
    this.currentZ = 0;
    this.targetZ = 0;
    this.maxZ = 7500;
    this.velocity = 0;
    this.isLoopRunning = false;

    // Deterministic transition state (fast, fluid & user-friendly across all 6 pages)
    this.transitionStartZ = 0;
    this.transitionStartTime = 0;
    this.transitionDuration = 460; // ms - snappy, responsive page transition
    this.isTransitioning = false;
    this.settleLockUntil = 0;

    // Active / target gate tracking
    this.currentGateIndex = 0;
    this.targetGateIndex = 0;
    this.lastRenderedZInt = -1;
    this.lastRenderedGateIndex = -1;

    // HUD & Navigation Elements
    this.hudDepthVal = document.getElementById('hudDepthValue');
    this.hudGateName = document.getElementById('hudGateName');
    this.hudCoords = document.getElementById('hudCoords');
    this.gateNodes = document.querySelectorAll('.gate-node');
    this.gateProgress = document.getElementById('gateNavProgress');
    this.diveNextBtn = document.getElementById('diveNextBtn');

    // 6 Gates Spaced every 1500 units
    this.gateConfigs = [
      { id: 'gate-0', z: 0, name: 'GATE 0 // HOME HERO' },
      { id: 'gate-1', z: 1500, name: 'GATE 1 // ABOUT DOSSIER' },
      { id: 'gate-2', z: 3000, name: 'GATE 2 // FEATURED PROJECTS' },
      { id: 'gate-3', z: 4500, name: 'GATE 3 // TECHNICAL SKILLS' },
      { id: 'gate-4', z: 6000, name: 'GATE 4 // EXPERIENCE & LAB' },
      { id: 'gate-5', z: 7500, name: 'GATE 5 // CONTACT UPLINK' }
    ];

    this.touchStartY = 0;
    this.touchStartX = 0;
    this.init();
  }

  init() {
    this.gateConfigs.forEach(cfg => {
      const el = document.getElementById(cfg.id);
      if (el) {
        this.gates.push({
          el,
          z: cfg.z,
          name: cfg.name
        });
      }
    });

    // ============================================================
    // 1. STRICT 1-GATE WHEEL HANDLER (WITH INERTIA TAIL ABSORPTION)
    // ============================================================
    let wheelDeltaSum = 0;
    let wheelIdleTimer = null;
    let lastWheelTime = 0;
    let lastAbsDelta = 0;
    let lastWheelDir = 0;
    let absorbingInertia = false;
    let lastInternalScrollTime = 0;

    const resetGestureAccumulator = () => {
      wheelDeltaSum = 0;
      clearTimeout(wheelIdleTimer);
    };

    window.addEventListener('wheel', (e) => {
      // Allow modals & terminal overlays to scroll normally without gate switches
      const modalBackdrop = document.getElementById('projectModalBackdrop');
      if (modalBackdrop && modalBackdrop.classList.contains('open')) {
        return;
      }

      // On Gate 2 (Projects), let Shift+Wheel or horizontal scroll spin the 3D carousel,
      // while normal vertical wheel scrolling ALWAYS navigates pages freely without getting stuck!
      if (this.currentGateIndex === 2 && e.target.closest('.projects-matrix-grid')) {
        if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
          return;
        }
      }

      // Normalize delta across pixel / line / page modes
      let deltaY = e.deltaY;
      if (e.deltaMode === 1) deltaY *= 32;
      else if (e.deltaMode === 2) deltaY *= window.innerHeight * 0.8;

      if (Math.abs(deltaY) < 0.5) return;

      const now = performance.now();
      const dt = now - lastWheelTime;
      const absDelta = Math.abs(deltaY);
      const dir = deltaY > 0 ? 1 : -1;

      // Let internally scrollable containers scroll until reaching edge, then pause cleanly
      const scrollable = e.target.closest('.modal-body-content, .gate-frame, .terminal-content, .modal-code-container');
      if (scrollable && scrollable.scrollHeight > scrollable.clientHeight + 4) {
        const atBottom = scrollable.scrollTop >= scrollable.scrollHeight - scrollable.clientHeight - 4;
        const atTop = scrollable.scrollTop <= 4;
        if ((dir > 0 && !atBottom) || (dir < 0 && !atTop)) {
          lastInternalScrollTime = now;
          lastWheelTime = now;
          lastAbsDelta = absDelta;
          lastWheelDir = dir;
          absorbingInertia = true;
          return;
        }
        // Smooth micro-pause at internal card bottom/top edge so natural scrolling glides onto next page effortlessly
        if (now - lastInternalScrollTime < 120) {
          e.preventDefault();
          lastWheelTime = now;
          lastAbsDelta = absDelta;
          lastWheelDir = dir;
          resetGestureAccumulator();
          return;
        }
      }

      e.preventDefault();

      // Always absorb events while actively gliding OR during a brief landing rest on arrival
      if (this.isTransitioning || now < this.settleLockUntil) {
        absorbingInertia = true;
        lastWheelTime = now;
        lastAbsDelta = absDelta;
        lastWheelDir = dir;
        resetGestureAccumulator();
        return;
      }

      // Discrete mouse-wheel ticks (high delta >= 75 and gap >= 85ms) or quiet pauses (>= 115ms) trigger cleanly without lag
      const isDistinctMouseTick = dt >= 85 && absDelta >= 75;
      if (dt >= 115 || dir !== lastWheelDir || isDistinctMouseTick) {
        absorbingInertia = false;
        wheelDeltaSum = 0;
      }

      // Filter only trailing trackpad momentum tails that fade smoothly right after a swipe
      if (absorbingInertia) {
        const isFreshImpulse = absDelta > Math.max(38, lastAbsDelta * 1.45);
        if (!isFreshImpulse) {
          lastWheelTime = now;
          lastAbsDelta = absDelta;
          lastWheelDir = dir;
          resetGestureAccumulator();
          return;
        }
        absorbingInertia = false;
      }

      lastWheelTime = now;
      lastAbsDelta = absDelta;
      lastWheelDir = dir;

      wheelDeltaSum += deltaY;
      clearTimeout(wheelIdleTimer);
      wheelIdleTimer = setTimeout(() => {
        wheelDeltaSum = 0;
      }, 130);

      // Gentle 32px trigger so light scrolling glides naturally from page to page
      if (Math.abs(wheelDeltaSum) >= 32) {
        const stepDir = wheelDeltaSum > 0 ? 1 : -1;
        resetGestureAccumulator();
        absorbingInertia = true;
        this.stepGate(stepDir);
      }
    }, { passive: false });

    // ============================================================
    // 2. TOUCH SWIPE HANDLER (1 SWIPE GESTURE = STRICTLY 1 GATE)
    // ============================================================
    let touchHandled = false;
    let touchStartGateScrollTop = 0;
    let touchScrollable = null;

    window.addEventListener('touchstart', (e) => {
      if (e.touches.length > 0) {
        this.touchStartY = e.touches[0].clientY;
        this.touchStartX = e.touches[0].clientX;
        touchHandled = false;
        touchScrollable = e.target.closest('.modal-body-content, .gate-frame, .terminal-content, .modal-code-container');
        touchStartGateScrollTop = touchScrollable ? touchScrollable.scrollTop : 0;
      }
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
      if (e.touches.length === 0 || touchHandled) return;

      const modalBackdrop = document.getElementById('projectModalBackdrop');
      if (modalBackdrop && modalBackdrop.classList.contains('open')) return;

      const touchY = e.touches[0].clientY;
      const touchX = e.touches[0].clientX;
      const diffY = this.touchStartY - touchY;
      const diffX = this.touchStartX - touchX;

      if (this.currentGateIndex === 2 && e.target.closest('.projects-matrix-grid') && Math.abs(diffX) > Math.abs(diffY)) {
        return; // Horizontal swipe rotates 3D carousel; vertical swipe moves between pages
      }

      if (touchScrollable && touchScrollable.scrollHeight > touchScrollable.clientHeight + 4) {
        const atBottom = touchScrollable.scrollTop >= touchScrollable.scrollHeight - touchScrollable.clientHeight - 4;
        const atTop = touchScrollable.scrollTop <= 4;
        const swipingDownToNext = diffY > 0;
        const movedInternally = Math.abs(touchScrollable.scrollTop - touchStartGateScrollTop) > 2;
        if (movedInternally || (swipingDownToNext && !atBottom) || (!swipingDownToNext && !atTop)) {
          return;
        }
      }

      e.preventDefault();
      if (this.isTransitioning || performance.now() < this.settleLockUntil) {
        touchHandled = true;
        return;
      }

      if (Math.abs(diffY) > 44) {
        touchHandled = true;
        this.stepGate(diffY > 0 ? 1 : -1);
      }
    }, { passive: false });

    // ============================================================
    // 3. KEYBOARD ARROWS & SHORTCUT NAVIGATION
    // ============================================================
    window.addEventListener('keydown', (e) => {
      if (e.target.matches('input, textarea, select')) return;

      const modalBackdrop = document.getElementById('projectModalBackdrop');
      if (modalBackdrop && modalBackdrop.classList.contains('open')) return;

      const isGate4 = this.currentGateIndex === 4;
      const gameContainer = document.getElementById('gameLabContainer');
      const isGameActive = isGate4 && gameContainer && gameContainer.classList.contains('active');

      if (isGameActive) {
        if (e.key === 'PageDown') {
          e.preventDefault();
          this.stepGate(1);
        } else if (e.key === 'PageUp') {
          e.preventDefault();
          this.stepGate(-1);
        } else if (e.key === 'Home') {
          e.preventDefault();
          this.jumpToGate(0);
        } else if (e.key === 'End') {
          e.preventDefault();
          this.jumpToGate(this.gateConfigs.length - 1);
        }
        return;
      }

      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        this.stepGate(1);
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        this.stepGate(-1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        this.jumpToGate(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        this.jumpToGate(this.gateConfigs.length - 1);
      }
    });

    // 4. Clickable Waypoints Navigation (if present)
    if (this.gateNodes && this.gateNodes.length > 0) {
      this.gateNodes.forEach(node => {
        node.addEventListener('click', () => {
          const gateIdx = parseInt(node.getAttribute('data-gate'), 10);
          this.jumpToGate(gateIdx);
        });
      });
    }

    // Initial render pass so Gate 0 settles visibly immediately
    this.wakeLoop();
  }

  stepGate(direction) {
    const nextIndex = Math.max(0, Math.min(this.gateConfigs.length - 1, this.targetGateIndex + direction));
    if (nextIndex !== this.targetGateIndex) {
      this.jumpToGate(nextIndex);
    }
  }

  clampTargetZ() {
    this.targetZ = Math.max(0, Math.min(this.maxZ, this.targetZ));
  }

  wakeLoop() {
    if (!this.isLoopRunning) {
      this.isLoopRunning = true;
      requestAnimationFrame(() => this.update());
    }
  }

  jumpToGate(index) {
    if (index < 0 || index >= this.gateConfigs.length) return;

    const prevTarget = this.targetGateIndex;
    this.targetGateIndex = index;
    this.targetZ = this.gateConfigs[index].z;

    const targetGate = this.gates[index];
    if (targetGate && targetGate.el) {
      const frame = targetGate.el.querySelector('.gate-frame');
      if (frame) frame.scrollTop = 0;
    }

    const gateDiff = Math.abs(this.targetZ - this.currentZ);
    if (gateDiff > 1) {
      const gateCount = Math.max(1, Math.round(gateDiff / 1500));
      this.transitionStartZ = this.currentZ;
      this.transitionStartTime = performance.now();
      this.transitionDuration = Math.min(720, 460 + (gateCount - 1) * 75);
      this.isTransitioning = true;
    } else {
      this.currentZ = this.targetZ;
      this.isTransitioning = false;
    }

    // Immediately sync nav highlight to chosen destination
    if (prevTarget !== index) {
      this.syncActiveNavLinks(index);
    }

    this.wakeLoop();

    if (typeof soundEngine !== 'undefined' && prevTarget !== index) {
      soundEngine.playClick();
      soundEngine.playWarp();
    }
  }

  diveNext() {
    if (this.targetGateIndex >= this.gateConfigs.length - 1) {
      this.jumpToGate(0);
    } else {
      this.jumpToGate(this.targetGateIndex + 1);
    }
  }

  update() {
    const now = performance.now();
    const prevZ = this.currentZ;

    if (this.isTransitioning) {
      const elapsed = now - this.transitionStartTime;
      const rawT = Math.min(1, Math.max(0, elapsed / this.transitionDuration));
      // Smooth cubic ease-out: glides cleanly into place and comes to a complete firm stop
      const easedT = 1 - Math.pow(1 - rawT, 3);
      this.currentZ = this.transitionStartZ + (this.targetZ - this.transitionStartZ) * easedT;
      this.velocity = this.currentZ - prevZ;

      if (rawT >= 1) {
        this.currentZ = this.targetZ;
        this.velocity = 0;
        this.isTransitioning = false;
        // Brief 120ms rest prevents bounce without locking out deliberate rapid wheel turns
        this.settleLockUntil = now + 120;
      }
    } else {
      this.currentZ = this.targetZ;
      this.velocity = 0;
    }

    // Feed scroll position & velocity to 3D ambient backdrop
    if (typeof motionTunnel !== 'undefined' && motionTunnel) {
      motionTunnel.updateVelocity(this.velocity);
      motionTunnel.cameraZ = this.currentZ;
    }

    let closestDist = Infinity;
    let closestIndex = 0;
    const gateSpacing = 1500;

    for (let idx = 0; idx < this.gates.length; idx++) {
      const gate = this.gates[idx];
      const dist = gate.z - this.currentZ;
      const absDist = Math.abs(dist);
      const pageDelta = dist / gateSpacing;

      if (absDist < closestDist) {
        closestDist = absDist;
        closestIndex = idx;
      }

      // Layer Culling: Hide gates completely off-screen cleanly
      if (Math.abs(pageDelta) >= 1.0) {
        if (gate.el.style.visibility !== 'hidden') {
          gate.el.style.visibility = 'hidden';
          gate.el.style.pointerEvents = 'none';
          gate.el.classList.remove('active-gate');
        }
        continue;
      }

      // Keep opacity at 1 during slide to avoid costly nested backdrop-filter alpha recompositing
      const yPercent = pageDelta * 100;
      const isSettledCurrent = !this.isTransitioning && Math.abs(pageDelta) < 0.05;

      if (gate.el.style.visibility !== 'visible') {
        gate.el.style.visibility = 'visible';
        gate.el.style.opacity = '1';
      }
      gate.el.style.transform = `translate3d(0, ${yPercent.toFixed(2)}%, 0)`;
      gate.el.style.pointerEvents = isSettledCurrent ? 'auto' : 'none';

      if (isSettledCurrent || Math.abs(pageDelta) < 0.35) {
        gate.el.classList.add('active-gate');
      } else {
        gate.el.classList.remove('active-gate');
      }
    }

    this.currentGateIndex = closestIndex;
    this.updateHUD();

    if (this.isTransitioning) {
      requestAnimationFrame(() => this.update());
    } else {
      this.isLoopRunning = false;
    }
  }

  syncActiveNavLinks(activeIndex) {
    const navButtons = document.querySelectorAll('.nav-link-btn[data-gate-jump], .nav-link[data-gate-jump]');
    navButtons.forEach(btn => {
      const target = parseInt(btn.getAttribute('data-gate-jump'), 10);
      if (target === activeIndex) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    const gateButtons = document.querySelectorAll('.gate-node[data-gate]');
    gateButtons.forEach(node => {
      const target = parseInt(node.getAttribute('data-gate'), 10);
      node.classList.toggle('active', target === activeIndex);
    });

    if (this.diveNextBtn) {
      const caption = this.diveNextBtn.querySelector('.scroll-caption');
      if (caption) {
        caption.textContent = activeIndex >= this.gateConfigs.length - 1 ? 'Back to top' : 'Scroll to explore';
      }
      this.diveNextBtn.classList.toggle('is-at-end', activeIndex >= this.gateConfigs.length - 1);
    }
  }

  updateHUD() {
    const zInt = Math.round(this.currentZ);

    if (zInt !== this.lastRenderedZInt) {
      this.lastRenderedZInt = zInt;
      if (this.hudDepthVal) {
        this.hudDepthVal.innerHTML = `${String(zInt).padStart(4, '0')} <span class="unit">Z-MTR</span>`;
      }
      if (this.hudCoords) {
        this.hudCoords.textContent = `Z-POS: ${zInt} // VEL: ${this.velocity.toFixed(1)}`;
      }
      if (this.gateProgress) {
        const pct = (this.currentZ / this.maxZ) * 100;
        this.gateProgress.style.height = `${Math.min(100, Math.max(0, pct)).toFixed(1)}%`;
      }
    }

    if (this.currentGateIndex !== this.lastRenderedGateIndex) {
      this.lastRenderedGateIndex = this.currentGateIndex;

      if (this.hudGateName && this.gateConfigs[this.currentGateIndex]) {
        this.hudGateName.textContent = this.gateConfigs[this.currentGateIndex].name;
      }

      this.gateNodes.forEach((node, idx) => {
        if (idx === this.currentGateIndex) {
          node.classList.add('active');
        } else {
          node.classList.remove('active');
        }
      });

      this.syncActiveNavLinks(this.isTransitioning ? this.targetGateIndex : this.currentGateIndex);
    }
  }
}

let depthEngine = null;
window.addEventListener('DOMContentLoaded', () => {
  depthEngine = new DepthEngine();
});
