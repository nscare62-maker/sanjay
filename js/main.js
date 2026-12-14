/**
 * Main Application Controller
 * - Project Inspection Modals (Click Events)
 * - Category Filtering
 * - Theme Switcher (Cyan, Crimson, Green, Amber, Purple)
 * - 3D Tilt Card Parallax
 * - Contact Dispatcher & Toast Notifications
 * - Audio & Navigation Shortcuts
 */

document.addEventListener('DOMContentLoaded', () => {

  // ============================================================
  // 0. ORBITAL GLASS RING PRELOADER & INITIALIZATION
  // ============================================================
  const preloader = document.getElementById('cyberPreloader');
  const preProgress = document.getElementById('preloaderProgress');
  const preStatusText = document.getElementById('preloaderStatusText');
  const prePercentEl = document.getElementById('preloaderPercent');
  const loaderArcCircle = document.getElementById('loaderArcCircle');
  const ARC_LEN = 314.16;

  if (preloader) {
    let progress = 0;
    const phases = [
      { max: 35, text: 'CALIBRATING STUDIO...' },
      { max: 70, text: 'ASSEMBLING 3D ORBIT...' },
      { max: 96, text: 'LOADING PORTFOLIO...' },
      { max: 100, text: 'STUDIO READY [100%]' }
    ];

    const syncLoaderVisuals = (val) => {
      if (preProgress) preProgress.style.width = `${val}%`;
      if (prePercentEl) prePercentEl.textContent = `${val}%`;
      if (loaderArcCircle) {
        loaderArcCircle.style.strokeDashoffset = (ARC_LEN * (1 - val / 100)).toFixed(2);
      }
    };

    const bootInterval = setInterval(() => {
      progress += Math.floor(Math.random() * 5) + 5;
      if (progress >= 100) {
        progress = 100;
        clearInterval(bootInterval);
        syncLoaderVisuals(100);
        if (preStatusText) preStatusText.textContent = 'STUDIO READY [100%]';

        setTimeout(() => {
          preloader.classList.add('loaded');
          if (typeof soundEngine !== 'undefined') soundEngine.playPoint();

          const gate0 = document.getElementById('gate-0');
          if (gate0) {
            gate0.classList.add('active-gate');
          }

          if (typeof gsap !== 'undefined') {
            gsap.from('.hero-copy-col > *', {
              y: 20,
              opacity: 0,
              duration: 0.65,
              stagger: 0.07,
              ease: 'power3.out',
              clearProps: 'transform,opacity'
            });
            gsap.from('.portrait-stage', {
              x: 30,
              opacity: 0,
              duration: 0.78,
              delay: 0.12,
              ease: 'power3.out',
              clearProps: 'transform,opacity'
            });
          }

          setTimeout(() => {
            preloader.style.display = 'none';
          }, 550);
        }, 160);
      } else {
        syncLoaderVisuals(progress);
        const currentPhase = phases.find(p => progress <= p.max) || phases[0];
        if (preStatusText) {
          preStatusText.textContent = `${currentPhase.text} [${progress}%]`;
        }
      }
    }, 24);
  }

  // ============================================================
  // 1. PROJECT INSPECTION MODAL (CLICK EVENTS & CODE VIEW)
  // ============================================================
  const modalBackdrop = document.getElementById('projectModalBackdrop');
  const modalWindow = document.getElementById('projectModalWindow');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const modalBodyContent = document.getElementById('modalBodyContent');
  const modalProjId = document.getElementById('modalProjId');

  const projectSnippets = {
    'svarsh-tech': `// Svarsh Technologies Storefront - Configurator State
export const useFabricationCatalog = (category) => {
  const [products, setProducts] = useState([]);
  useEffect(() => {
    fetchCatalog(category).then(setProducts);
  }, [category]);
  return products;
};`,
    'ecom-graph-rec': `# E-Com Graph Recommender - Bipartite GNN Similarity
def recommend_products(user_graph, user_id, top_k=6):
    user_vec = user_graph.encode_node(user_id)
    scores = cosine_similarity(user_vec, user_graph.item_embeddings)
    return top_k_products(scores, k=top_k)`,
    'cyberguard': `# CyberGuard - WebSocket Threat Anomaly Engine
class NetworkThreatDetector:
    def __init__(self, baseline_threshold=0.85):
        self.threshold = baseline_threshold

    def inspect_packet(self, packet_stream):
        entropy = calculate_shannon_entropy(packet_stream)
        if entropy > self.threshold:
            alert = {"level": "CRITICAL", "type": "MALWARE_BURST", "entropy": entropy}
            websocket_broadcast(json.dumps(alert))
            trigger_firewall_mitigation(packet_stream.source_ip)`,
    'worksession': `// WorkSessionTracker - Web Worker High-Precision Drift-Free Interval
let timerId = null;
let elapsed = 0;

self.onmessage = (e) => {
  if (e.data.cmd === 'START') {
    const start = performance.now();
    timerId = setInterval(() => {
      elapsed = Math.floor((performance.now() - start) / 1000);
      self.postMessage({ elapsed, efficiency: calcFocusScore(elapsed) });
    }, 1000);
  }
};`,
    'retail-web': `// Retail Engine - Redux Toolkit Cart & Dynamic Inventory Check
export const cartSlice = createSlice({
  name: 'cart',
  initialState: { items: [], total: 0 },
  reducers: {
    addItem: (state, action) => {
      const existing = state.items.find(i => i.sku === action.payload.sku);
      if (existing) {
        if (existing.qty < action.payload.stock) existing.qty += 1;
      } else {
        state.items.push({ ...action.payload, qty: 1 });
      }
      state.total = state.items.reduce((acc, i) => acc + (i.price * i.qty), 0);
    }
  }
});`,
    'automlfe': `# AutoMLFE - Feature Engineering & Model Benchmarking Pipeline
from sklearn.pipeline import Pipeline
from sklearn.ensemble import RandomForestClassifier

def execute_automl_pipeline(df, target_col):
    X = synthesize_interaction_features(df.drop(columns=[target_col]))
    y = df[target_col]
    pipeline = Pipeline([
        ('scaler', RobustScaler()),
        ('rf_bench', RandomForestClassifier(n_estimators=100, random_state=42))
    ])
    pipeline.fit(X, y)
    return {"accuracy": pipeline.score(X, y), "feature_importances": pipeline.named_steps['rf_bench'].feature_importances_}`,
    'hvid': `// HVID - Identity Confirmation Infrastructure Verification
export async function verifyIdentityCredential(tokenPayload) {
  const attestation = await attestDocumentHash(tokenPayload.hash);
  return {
    verified: attestation.valid && attestation.trustScore >= 0.96,
    trustLevel: 'HVID_CONFIRMED'
  };
}`,
    'vortex-edge': `# VORTEX EDGE - Industrial Anomaly Telemetry Detector
def evaluate_edge_frame(sensor_window, baseline_cov):
    mahalanobis_dist = compute_drift_score(sensor_window, baseline_cov)
    if mahalanobis_dist > 3.2:
        emit_edge_alert({"severity": "HIGH", "drift": round(mahalanobis_dist, 3)})`,
    'healthchain': `// HealthChain IoMT - Privacy-Preserving Telemetry Ledger
async function anchorMedicalTelemetry(deviceId, encryptedPayloadHash) {
  const txReceipt = await ledgerContract.commitRecord(deviceId, encryptedPayloadHash);
  return { status: 'PRIVACY_VERIFIED', txHash: txReceipt.hash };
}`,
    'apex-cargame': `// Apex 3D Car Racing - Real-Time Vehicle Telemetry & Drift Solver
function stepRacePhysics(racer, dt, throttle, steerAngle) {
  const accelForce = throttle * racer.maxPower - racer.speed * racer.dragCoeff;
  racer.speed = clamp(racer.speed + accelForce * dt, -35, racer.topSpeed);
  racer.heading += steerAngle * (racer.speed / racer.topSpeed) * 2.4 * dt;
  racer.pos.addScaledVector(forwardFromHeading(racer.heading), racer.speed * dt);
}`
  };

  function openProjectModal(projectId) {
    if (typeof PORTFOLIO_DATA === 'undefined') return;
    const project = PORTFOLIO_DATA.projects.find(p => p.id === projectId);
    if (!project) return;

    if (modalProjId) {
      modalProjId.textContent = `#${project.index} // ${project.id.toUpperCase()}`;
    }

    const snippet = projectSnippets[project.id] || '// Source architecture operational and verified.';

    if (modalBodyContent) {
      modalBodyContent.innerHTML = `
        <h2 class="modal-hero-title">${project.name}</h2>
        <div class="modal-subtitle"><i class="fa-solid fa-code-branch"></i> ${project.tagline}</div>

        <div class="modal-spec-grid">
          <div class="spec-box">
            <div class="spec-box-title"><i class="fa-solid fa-microchip"></i> SYSTEM SUMMARY & VALUE</div>
            <p style="font-size: 13px; line-height: 1.6; color: var(--text-muted); margin-bottom: 14px;">
              ${project.summary}
            </p>
            <div class="spec-box-title"><i class="fa-solid fa-network-wired"></i> ARCHITECTURE DESIGN</div>
            <p style="font-size: 12.5px; line-height: 1.6; color: var(--text-main);">
              ${project.architecture}
            </p>
          </div>

          <div class="spec-box">
            <div class="spec-box-title"><i class="fa-solid fa-list-check"></i> KEY SPECIFICATIONS</div>
            <ul class="spec-list">
              ${project.features.map(f => `<li><i class="fa-solid fa-angles-right"></i> <span>${f}</span></li>`).join('')}
            </ul>

            <div class="spec-box-title" style="margin-top: 16px;"><i class="fa-solid fa-layer-group"></i> TECH STACK</div>
            <div class="modal-tech-stack-row">
              ${project.techStack.map(t => `<span class="modal-tech-badge">${t}</span>`).join('')}
            </div>
          </div>
        </div>

        <!-- Action Button: Launch Live Website -->
        <div style="display: flex; gap: 12px; margin-top: 18px; flex-wrap: wrap; justify-content: flex-end;">
          <a href="${project.liveDemoUrl || '#'}" ${project.liveDemoUrl && project.liveDemoUrl !== '#' ? 'target="_blank" rel="noopener noreferrer"' : ''} class="cyber-btn primary-btn" id="modalActionLiveBtn" data-magnetic>
            <i class="fa-solid fa-arrow-up-right-from-square"></i> <span>${project.liveDemoUrl && project.liveDemoUrl !== '#' ? 'LAUNCH LIVE WEBSITE' : 'PREVIEW PROTOTYPE'}</span>
          </a>
        </div>
      `;
    }

    modalBackdrop.classList.add('open');

    // Attach click sound
    if (typeof soundEngine !== 'undefined') {
      soundEngine.playModalOpen();
    }

    // Live demo simulation click
    const actionBtn = document.getElementById('modalActionLiveBtn');
    if (actionBtn) {
      actionBtn.addEventListener('click', (e) => {
        if (actionBtn.getAttribute('href') === '#') {
          e.preventDefault();
          showToast(`Initiating live environment for ${project.name}...`);
        }
        if (typeof soundEngine !== 'undefined') soundEngine.playClick();
      });
    }
  }

  function closeProjectModal() {
    modalBackdrop.classList.remove('open');
    if (typeof soundEngine !== 'undefined') soundEngine.playClick();
  }

  // Open modal on click inspect buttons, or rotate clicked side card to front center
  document.addEventListener('click', (e) => {
    if (e.target.closest('a')) return;

    const inspectBtn = e.target.closest('.project-inspect-btn');
    if (inspectBtn && !modalBackdrop.classList.contains('open')) {
      const projId = inspectBtn.getAttribute('data-project');
      if (projId) openProjectModal(projId);
      return;
    }

    const clickedCard = e.target.closest('.project-card');
    if (clickedCard && !modalBackdrop.classList.contains('open')) {
      if (typeof window.__focusProjectCard === 'function' && !clickedCard.classList.contains('is-center-card')) {
        window.__focusProjectCard(clickedCard);
        return;
      }
      const projId = clickedCard.getAttribute('data-project-id');
      if (projId) openProjectModal(projId);
    }
  });

  if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeProjectModal);
  if (modalBackdrop) {
    modalBackdrop.addEventListener('click', (e) => {
      if (e.target === modalBackdrop) closeProjectModal();
    });
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalBackdrop.classList.contains('open')) {
      closeProjectModal();
    }
  });

  // ============================================================
  // 2. 3D CIRCULAR SCROLLING CAROUSEL & FILTERING (GATE 2)
  // ============================================================
  const filterBtns = document.querySelectorAll('.filter-btn');
  const projectCards = Array.from(document.querySelectorAll('.project-card'));
  const carouselStage = document.getElementById('projectsMatrixGrid');
  const orbitAutoBtn = document.getElementById('orbitAutoBtn');
  const prevDeckBtn = document.getElementById('prevDeckBtn');
  const nextDeckBtn = document.getElementById('nextDeckBtn');
  const deckQuickFlipBtn = document.getElementById('deckQuickFlipBtn');
  const deckIndicatorText = document.getElementById('deckIndicatorText');

  let activeCategory = 'all';
  let visibleCards = [...projectCards];
  let currentOrbit = 0;
  let targetOrbit = 0;
  let autoOrbit = true;
  let isHoveringCarousel = false;
  let isDraggingCarousel = false;
  let dragStartX = 0;
  let dragStartOrbit = 0;
  let wheelSnapTimer = null;
  let lastActiveCardIdx = -1;
  let cachedStageWidth = carouselStage ? carouselStage.clientWidth || window.innerWidth : window.innerWidth;
  let cachedIsNarrow = window.innerWidth < 768;
  let wasGate2Active = false;
  let assembleProgress = 0;
  let assembleStartTime = 0;
  const ASSEMBLE_DURATION = 950;

  // Deep inside/outer corner scattering offsets for dramatic Gate 2 entry before center rotation
  const CORNER_ENTRY_VECTORS = [
    { dx: -480, dy: -230, dz: -460, ry: 36, rz: -26 },
    { dx: 510, dy: -220, dz: -380, ry: -40, rz: 24 },
    { dx: -470, dy: 210, dz: 220, ry: 32, rz: 22 },
    { dx: 490, dy: 205, dz: 240, ry: -34, rz: -22 },
    { dx: 0, dy: -280, dz: -580, ry: 0, rz: 14 },
    { dx: -560, dy: -20, dz: -320, ry: 44, rz: -28 },
    { dx: 560, dy: 30, dz: -340, ry: -44, rz: 28 },
    { dx: -390, dy: 240, dz: -440, ry: 28, rz: 18 },
    { dx: 390, dy: 240, dz: -440, ry: -28, rz: -18 },
    { dx: 0, dy: 255, dz: -520, ry: 18, rz: -16 }
  ];

  function mod(n, m) {
    return ((n % m) + m) % m;
  }

  function refreshCarouselMetrics() {
    cachedStageWidth = carouselStage ? (carouselStage.clientWidth || window.innerWidth) : window.innerWidth;
    cachedIsNarrow = window.innerWidth < 768;
  }

  function updateCircularCarouselLayout() {
    const N = visibleCards.length;
    if (N === 0) return;

    const stageWidth = cachedStageWidth;
    const isNarrow = cachedIsNarrow;
    const radiusX = N === 1 ? 0 : Math.min(isNarrow ? 190 : 425, stageWidth * (isNarrow ? 0.4 : 0.35));
    const radiusZ = N === 1 ? 0 : Math.min(isNarrow ? 135 : 235, stageWidth * 0.22);

    // Smooth cubic ease-out assembly factor: 1 = deep corners, 0 = settled in center circular ring
    const easedAssemble = 1 - Math.pow(1 - assembleProgress, 3);
    const scatter = 1 - easedAssemble;

    let bestIdx = 0;
    let bestCos = -2;

    for (let i = 0; i < N; i++) {
      const card = visibleCards[i];
      const angle = ((i - currentOrbit) / N) * Math.PI * 2;
      const sinA = Math.sin(angle);
      const cosA = Math.cos(angle);

      if (cosA > bestCos) {
        bestCos = cosA;
        bestIdx = i;
      }

      const corner = CORNER_ENTRY_VECTORS[i % CORNER_ENTRY_VECTORS.length];

      // Keep all cards in positive Z (> 0) relative to .gate-frame so every card stays clickable
      const x = sinA * radiusX + corner.dx * scatter;
      const z = (N === 1 ? 40 : cosA * 175 + 215) + corner.dz * scatter;
      const y = (N === 1 ? 0 : 6 - (1 - cosA) * 76) + corner.dy * scatter;
      const rotY = -sinA * (N <= 2 ? 16 : 24) + corner.ry * scatter;
      const rotX = N === 1 ? 0 : -5 - (1 - cosA) * 4;
      const rotZ = corner.rz * scatter;
      const depthNorm = (cosA + 1) / 2;
      const scale = (N === 1 ? 1.0 : 0.56 + 0.34 * depthNorm) * (1 - 0.3 * scatter);
      const opacity = (N === 1 ? 1 : 0.56 + 0.44 * depthNorm) * (1 - 0.85 * scatter);
      const zIdx = Math.round(50 + 50 * cosA);

      card.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateX(${rotX.toFixed(1)}deg) rotateY(${rotY.toFixed(1)}deg) rotateZ(${rotZ.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
      card.style.opacity = opacity.toFixed(2);
      card.style.zIndex = String(zIdx);
    }

    if (bestIdx !== lastActiveCardIdx) {
      lastActiveCardIdx = bestIdx;
      for (let idx = 0; idx < N; idx++) {
        visibleCards[idx].classList.toggle('is-center-card', idx === bestIdx);
      }
      if (deckIndicatorText) {
        const activeCard = visibleCards[bestIdx];
        const projTitle = activeCard.querySelector('.proj-name')?.textContent || 'Project';
        const projNum = activeCard.querySelector('.proj-index')?.textContent || `#0${bestIdx + 1}`;
        deckIndicatorText.innerHTML = `<i class="fa-solid fa-arrows-spin"></i> TOP-ANGLE 3D ORBIT &bull; ${projNum} / ${String(N).padStart(2, '0')} (${projTitle})`;
      }
    }
  }

  function animateCircularCarousel() {
    const gate2 = document.getElementById('gate-2');
    const isGate2Active = gate2 && gate2.classList.contains('active-gate');
    const isModalOpen = modalBackdrop && modalBackdrop.classList.contains('open');
    const now = performance.now();

    // Trigger dramatic corner-to-center assembly whenever user enters Projects page
    if (isGate2Active && !wasGate2Active) {
      wasGate2Active = true;
      assembleProgress = 0;
      assembleStartTime = now;
      currentOrbit = 0;
      targetOrbit = 0;
    } else if (!isGate2Active && wasGate2Active) {
      wasGate2Active = false;
      assembleProgress = 0;
    }

    if (isGate2Active && assembleProgress < 1) {
      assembleProgress = Math.min(1, (now - assembleStartTime) / ASSEMBLE_DURATION);
    }

    // Begin circular top-angle orbit smoothly once cards assemble into the center ring
    if (isGate2Active && assembleProgress >= 0.98 && autoOrbit && !isHoveringCarousel && !isDraggingCarousel && !isModalOpen && visibleCards.length > 1) {
      targetOrbit += 0.0048;
    }

    currentOrbit += (targetOrbit - currentOrbit) * 0.092;
    if (isGate2Active || Math.abs(targetOrbit - currentOrbit) > 0.001) {
      updateCircularCarouselLayout();
    }

    requestAnimationFrame(animateCircularCarousel);
  }

  function renderProjectsDisplay() {
    visibleCards = [];
    projectCards.forEach(card => {
      const cardCat = card.getAttribute('data-category');
      const matchesCategory = (activeCategory === 'all' || cardCat === activeCategory);
      if (matchesCategory) {
        card.style.display = 'flex';
        visibleCards.push(card);
      } else {
        card.style.display = 'none';
        card.classList.remove('is-center-card');
      }
    });

    currentOrbit = 0;
    targetOrbit = 0;
    lastActiveCardIdx = -1;
    assembleProgress = 1;
    updateCircularCarouselLayout();
  }

  function rotateCarouselStep(step) {
    if (visibleCards.length <= 1) return;
    targetOrbit = Math.round(targetOrbit) + step;
    if (typeof soundEngine !== 'undefined') soundEngine.playClick();
  }

  window.__focusProjectCard = function(cardEl) {
    const idx = visibleCards.indexOf(cardEl);
    if (idx === -1 || visibleCards.length <= 1) return;
    const N = visibleCards.length;
    const currentNorm = mod(Math.round(targetOrbit), N);
    let delta = idx - currentNorm;
    if (delta > N / 2) delta -= N;
    if (delta < -N / 2) delta += N;
    targetOrbit = Math.round(targetOrbit) + delta;
    if (typeof soundEngine !== 'undefined') soundEngine.playClick();
  };

  if (carouselStage) {
    carouselStage.addEventListener('mouseenter', () => {
      isHoveringCarousel = true;
    });

    carouselStage.addEventListener('mouseleave', () => {
      isHoveringCarousel = false;
      isDraggingCarousel = false;
    });

    // Rotate project cards horizontally via Shift+Wheel or horizontal trackpad swipe,
    // leaving normal vertical scroll free to navigate to adjacent sections!
    carouselStage.addEventListener('wheel', (e) => {
      if (visibleCards.length <= 1) return;
      const isHorizontalIntent = e.shiftKey || (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 2);
      if (!isHorizontalIntent) {
        return; // Allow normal vertical page scrolling to exit/enter Projects cleanly
      }

      e.preventDefault();
      e.stopPropagation();

      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      targetOrbit += delta * 0.0018;

      clearTimeout(wheelSnapTimer);
      wheelSnapTimer = setTimeout(() => {
        targetOrbit = Math.round(targetOrbit);
      }, 240);
    }, { passive: false });

    // Drag & touch swipe horizontal rotation
    carouselStage.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, a')) return;
      isDraggingCarousel = true;
      dragStartX = e.clientX;
      dragStartOrbit = targetOrbit;
    });

    window.addEventListener('pointermove', (e) => {
      if (!isDraggingCarousel || visibleCards.length <= 1) return;
      const dx = e.clientX - dragStartX;
      targetOrbit = dragStartOrbit - dx / 180;
    });

    window.addEventListener('pointerup', () => {
      if (!isDraggingCarousel) return;
      isDraggingCarousel = false;
      targetOrbit = Math.round(targetOrbit);
    });
  }

  if (orbitAutoBtn) {
    orbitAutoBtn.addEventListener('click', () => {
      autoOrbit = !autoOrbit;
      orbitAutoBtn.classList.toggle('active', autoOrbit);
      orbitAutoBtn.innerHTML = autoOrbit
        ? '<i class="fa-solid fa-rotate"></i> AUTO ORBIT: ON'
        : '<i class="fa-solid fa-pause"></i> AUTO ORBIT: OFF';
      if (typeof soundEngine !== 'undefined') soundEngine.playClick();
    });
  }

  if (prevDeckBtn) {
    prevDeckBtn.addEventListener('click', () => rotateCarouselStep(-1));
  }

  if (nextDeckBtn) {
    nextDeckBtn.addEventListener('click', () => rotateCarouselStep(1));
  }

  if (deckQuickFlipBtn) {
    deckQuickFlipBtn.addEventListener('click', () => rotateCarouselStep(1));
  }

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeCategory = btn.getAttribute('data-filter');
      renderProjectsDisplay();
      if (typeof soundEngine !== 'undefined') soundEngine.playClick();
    });
  });

  window.addEventListener('resize', () => {
    refreshCarouselMetrics();
    updateCircularCarouselLayout();
  });

  refreshCarouselMetrics();
  renderProjectsDisplay();
  requestAnimationFrame(animateCircularCarousel);

  // ============================================================
  // 3. NAVIGATION CLICK SHORTCUTS (Z-AXIS DIVE)
  // ============================================================
  const diveStartBtn = document.getElementById('diveStartBtn');
  const quickProjectsBtn = document.getElementById('quickProjectsBtn');
  const heroConnectBtn = document.getElementById('heroConnectBtn');
  const launchLabBtn = document.getElementById('launchLabBtn');
  const surfaceJumpBtn = document.getElementById('surfaceJumpBtn');
  const warpToOriginBtn = document.getElementById('warpToOriginBtn');
  const diveNextBtn = document.getElementById('diveNextBtn');
  const gateJumpLinks = document.querySelectorAll('[data-gate-jump]');

  gateJumpLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetGate = parseInt(link.getAttribute('data-gate-jump'), 10);
      if (!isNaN(targetGate) && depthEngine) {
        depthEngine.jumpToGate(targetGate);
      }
    });
  });

  if (diveStartBtn) {
    diveStartBtn.addEventListener('click', () => {
      if (depthEngine) depthEngine.jumpToGate(1);
    });
  }

  if (quickProjectsBtn) {
    quickProjectsBtn.addEventListener('click', () => {
      if (depthEngine) depthEngine.jumpToGate(2);
    });
  }

  if (heroConnectBtn) {
    heroConnectBtn.addEventListener('click', () => {
      if (depthEngine) depthEngine.jumpToGate(5);
    });
  }

  if (launchLabBtn) {
    launchLabBtn.addEventListener('click', () => {
      if (depthEngine) depthEngine.jumpToGate(4);
    });
  }

  if (surfaceJumpBtn) {
    surfaceJumpBtn.addEventListener('click', () => {
      if (depthEngine) depthEngine.jumpToGate(0);
    });
  }

  if (warpToOriginBtn) {
    warpToOriginBtn.addEventListener('click', () => {
      if (depthEngine) depthEngine.jumpToGate(0);
    });
  }

  if (diveNextBtn) {
    diveNextBtn.addEventListener('click', () => {
      if (depthEngine) depthEngine.diveNext();
    });
  }

  // Resume Download Button Triggers
  const hudResumeBtn = document.getElementById('hudResumeBtn');
  const heroResumeBtn = document.getElementById('heroResumeBtn');

  function handleResumeDownload(e) {
    if (typeof soundEngine !== 'undefined') soundEngine.playPoint();
    showToast('Initiating download: Sanjay_S_Resume.pdf (B.Tech AIDS)');
  }

  if (hudResumeBtn) hudResumeBtn.addEventListener('click', handleResumeDownload);
  if (heroResumeBtn) heroResumeBtn.addEventListener('click', handleResumeDownload);

  // ============================================================
  // 4. AUDIO TOGGLE
  // ============================================================
  const audioToggleBtn = document.getElementById('audioToggleBtn');
  const audioIcon = document.getElementById('audioIcon');
  const audioText = document.getElementById('audioText');

  if (audioToggleBtn) {
    audioToggleBtn.addEventListener('click', () => {
      if (typeof soundEngine !== 'undefined') {
        const isEnabled = soundEngine.toggle();
        if (isEnabled) {
          audioIcon.className = 'fa-solid fa-volume-high';
          if (audioText) audioText.textContent = 'Sound';
          showToast('UI Audio: Enabled');
          soundEngine.playClick();
        } else {
          audioIcon.className = 'fa-solid fa-volume-xmark';
          if (audioText) audioText.textContent = 'Muted';
          showToast('UI Audio: Muted');
        }
      }
    });
  }

  // ============================================================
  // 5. UNIFIED PEARL WHITE 3D GLASSMORPHISM THEME
  // ============================================================
  document.body.className = 'theme-pearl';
  document.documentElement.className = 'theme-pearl';
  if (typeof cyberCursor !== 'undefined' && cyberCursor) {
    cyberCursor.setThemeColor('#2563EB');
  }

  // ============================================================
  // 6. COPY EMAIL & PHONE CLIPBOARD
  // ============================================================
  const copyEmailBtn = document.getElementById('copyEmailBtn');
  const emailTarget = document.getElementById('emailCopyTarget');
  const copyPhoneBtn = document.getElementById('copyPhoneBtn');
  const phoneTarget = document.getElementById('phoneCopyTarget');

  if (copyEmailBtn && emailTarget) {
    copyEmailBtn.addEventListener('click', () => {
      const email = emailTarget.textContent.trim();
      navigator.clipboard.writeText(email).then(() => {
        showToast('Email address copied to clipboard!');
        if (typeof soundEngine !== 'undefined') soundEngine.playPoint();
      }).catch(() => {
        showToast(`Email: ${email}`);
      });
    });
  }

  if (copyPhoneBtn && phoneTarget) {
    copyPhoneBtn.addEventListener('click', () => {
      navigator.clipboard.writeText('+919962353867').then(() => {
        showToast('WhatsApp & Mobile copied: +91 99623 53867');
        if (typeof soundEngine !== 'undefined') soundEngine.playPoint();
      }).catch(() => {
        showToast('Phone: +91 99623 53867');
      });
    });
  }

  // ============================================================
  // 7. SCI-FI CONTACT FORM & DIRECT WHATSAPP TRANSMISSION
  // ============================================================
  const contactForm = document.getElementById('contactForm');
  const formSubmitBtn = document.getElementById('formSubmitBtn');
  const submitBtnText = document.getElementById('submitBtnText');
  const formFeedback = document.getElementById('formFeedback');

  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const name = document.getElementById('senderName')?.value.trim() || 'Visitor';
      const email = document.getElementById('senderEmail')?.value.trim() || 'Not provided';
      const subject = document.getElementById('senderSubject')?.value || 'Portfolio Collaboration';
      const message = document.getElementById('senderMessage')?.value.trim() || '';

      if (submitBtnText) submitBtnText.textContent = 'ROUTING TO WHATSAPP (+91 99623 53867)...';
      if (formSubmitBtn) formSubmitBtn.disabled = true;

      if (typeof soundEngine !== 'undefined') soundEngine.playWarp();

      // Formulate formatted WhatsApp transmission
      const waText = `*⚡ New Portfolio Transmission // Sanjay S.*\n\n` +
        `👤 *Name / Codename:* ${name}\n` +
        `📧 *Email:* ${email}\n` +
        `🎯 *Subject:* ${subject}\n\n` +
        `💬 *Message:*\n${message}\n\n` +
        `━━━━━━━━━━━━━━━━━━━\n` +
        `🌐 _Dispatched from Sanjay S 3D Portfolio Terminal_`;

      const waUrl = `https://api.whatsapp.com/send?phone=919962353867&text=${encodeURIComponent(waText)}`;

      setTimeout(() => {
        // Open WhatsApp directly with formatted message to Sanjay's number
        window.open(waUrl, '_blank');

        if (submitBtnText) submitBtnText.textContent = 'WHATSAPP CHAT LAUNCHED!';
        if (formFeedback) {
          formFeedback.innerHTML = `<span style="color: #25d366; font-weight: 600;"><i class="fa-brands fa-whatsapp"></i> Uplink established! WhatsApp chat opened to transmit your message directly to Sanjay S (+91 99623 53867).</span>`;
        }

        showToast('Transmission routed to Sanjay S (+91 99623 53867) on WhatsApp!');
        if (typeof soundEngine !== 'undefined') soundEngine.playPoint();

        contactForm.reset();

        setTimeout(() => {
          if (submitBtnText) submitBtnText.textContent = 'TRANSMIT VIA WHATSAPP';
          if (formSubmitBtn) formSubmitBtn.disabled = false;
        }, 3500);
      }, 700);
    });
  }

  // Interactive Skill Rack Plates + Contact Focus Role Chips
  const rackPlates = document.querySelectorAll('.skill-rack-plate');
  rackPlates.forEach((plate) => {
    plate.addEventListener('click', (e) => {
      e.stopPropagation();
      const wasFocused = plate.classList.contains('is-focused-plate');
      rackPlates.forEach((p) => p.classList.remove('is-focused-plate'));
      if (!wasFocused) plate.classList.add('is-focused-plate');
      if (typeof soundEngine !== 'undefined') soundEngine.playClick();
    });
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.skill-rack-plate')) {
      rackPlates.forEach((p) => p.classList.remove('is-focused-plate'));
    }
  });

  const topicChips = document.querySelectorAll('#contactRoleChips .topic-chip');
  const senderSubjectSelect = document.getElementById('senderSubject');
  topicChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      topicChips.forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      if (senderSubjectSelect) {
        senderSubjectSelect.value = chip.getAttribute('data-topic') || 'Full Stack Web Development';
      }
      if (typeof soundEngine !== 'undefined') soundEngine.playClick();
    });
  });

  // ============================================================
  // 8. 3D TILT EFFECT ON CARDS ([data-tilt]) - CACHED TO PREVENT REFLOW
  // ============================================================
  const tiltElements = document.querySelectorAll('[data-tilt]:not(.project-card)');

  tiltElements.forEach(card => {
    let rect = null;
    const isHeroProfileCard = card.classList.contains('hero-image-card');

    card.addEventListener('mouseenter', () => {
      rect = card.getBoundingClientRect();
    });

    card.addEventListener('mousemove', (e) => {
      if (!rect) rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      const baseRotateY = isHeroProfileCard ? -12 : 0;
      const baseRotateX = isHeroProfileCard ? 4 : 0;
      const baseRotateZ = isHeroProfileCard ? 4 : 0;
      const rotateX = baseRotateX + ((y - centerY) / centerY) * -5;
      const rotateY = baseRotateY + ((x - centerX) / centerX) * 5;

      card.style.transform = `perspective(1200px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) rotateZ(${baseRotateZ}deg) scale3d(1.015, 1.015, 1.015)`;
    });

    card.addEventListener('mouseleave', () => {
      rect = null;
      card.style.transform = '';
    });
  });

  // ============================================================
  // 9. TOAST NOTIFICATION UTILITY
  // ============================================================
  const toastEl = document.getElementById('cyberToast');
  const toastMsgEl = document.getElementById('toastMessage');
  let toastTimer = null;

  window.showToast = function(message) {
    if (!toastEl || !toastMsgEl) return;
    toastMsgEl.textContent = message;
    toastEl.classList.add('show');

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
    }, 2800);
  };

  // ============================================================
  // 10. HERO PROFILE PHOTO UPLOADER & LOCAL STORAGE PERSISTENCE
  // ============================================================
  const heroPhotoUpload = document.getElementById('heroPhotoUpload');
  const heroProfileImg = document.getElementById('heroProfileImg');

  // Load custom photo if explicitly saved via v2 uploader, otherwise display S.Sanjay's portrait
  try {
    const savedPhoto = localStorage.getItem('sanjay_custom_hero_photo_v2');
    if (savedPhoto && savedPhoto.startsWith('data:image') && heroProfileImg) {
      heroProfileImg.src = savedPhoto;
    } else if (heroProfileImg) {
      heroProfileImg.src = 'assets/sanjay-portrait.jpg';
    }
  } catch (err) {
    if (heroProfileImg) heroProfileImg.src = 'assets/sanjay-portrait.jpg';
  }

  if (heroPhotoUpload && heroProfileImg) {
    heroPhotoUpload.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;

      // Validate file type
      if (!file.type.startsWith('image/')) {
        showToast('Please select a valid image file (JPG, PNG, WebP)');
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const rawData = event.target.result;

        // Downscale image using canvas so it stays crisp and fits within localStorage quota
        const img = new Image();
        img.onload = () => {
          const maxDim = 760;
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w > h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const compressedData = canvas.toDataURL('image/jpeg', 0.88);

          heroProfileImg.src = compressedData;
          if (window.heroPortraitCard3D && typeof window.heroPortraitCard3D.setPortraitSource === 'function') {
            window.heroPortraitCard3D.setPortraitSource(compressedData);
          }
          try {
            localStorage.setItem('sanjay_custom_hero_photo_v2', compressedData);
          } catch (storageErr) {
            console.warn('Could not persist image to localStorage:', storageErr);
          }

          showToast('Profile photo updated in 3D glass card!');
          if (typeof soundEngine !== 'undefined') soundEngine.playPoint();
        };
        img.src = rawData;
      };
      reader.readAsDataURL(file);
    });
  }

});

