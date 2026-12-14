/**
 * S.Sanjay - Portfolio Core Data
 * B.Tech AIDS 2nd Year, Gojan School of Business and Technology
 * Full Stack Developer • Data Analyst • Game Developer
 */

const PORTFOLIO_DATA = {
  profile: {
    name: "S.Sanjay",
    tagline: "Full Stack Developer • App Developer • Data Analyst • Game Developer",
    degree: "B.Tech Artificial Intelligence and Data Science (AIDS)",
    year: "2nd Year",
    institution: "Gojan School of Business and Technology",
    location: "Chennai / Tamil Nadu, India",
    phone: "+91 99623 53867",
    whatsapp: "https://wa.me/919962353867",
    email: "nscare62@gmail.com",
    github: "https://github.com",
    linkedin: "https://linkedin.com",
    bio: "B.Tech AI & Data Science builder crafting full-stack web platforms, mobile apps, ML analytics tools, and interactive 3D games."
  },

  projects: [
    {
      id: "svarsh-tech",
      name: "Svarsh Technologies",
      category: "fullstack",
      badge: "Fabrication Store",
      index: "01",
      image: "assets/projects/01-svarsh.svg",
      tagline: "3D Printers, Laser Engravers & Robotics Storefront",
      summary: "Production fabrication e-commerce platform for Svarsh Technologies showcasing industrial 3D printers, laser engravers, and robotic arms with custom ordering workflows.",
      techStack: ["React.js", "Tailwind CSS", "E-Commerce", "UI/UX"],
      features: [
        "Interactive equipment catalog with custom build specs",
        "Responsive product configurator & direct inquiry checkout",
        "Clean industrial pearl-light layout tuned for conversion"
      ],
      architecture: "Component-driven SPA hosted on GitHub Pages with responsive product cards and stateful cart interactions.",
      liveDemoUrl: "https://savarshtechnologies.github.io/e-commerce-/"
    },
    {
      id: "ecom-graph-rec",
      name: "E-Com Graph Recommender",
      category: "ai-data",
      badge: "Graph AI Engine",
      index: "02",
      image: "assets/projects/02-ecom-graph.svg",
      tagline: "Graph Neural Network Product Recommendations",
      summary: "AI-powered e-commerce recommendation engine modeling user-item interaction graphs to surface real-time personalized shopping matches.",
      techStack: ["Python", "Graph Neural Nets", "FastAPI", "React"],
      features: [
        "Bipartite user-product graph embeddings for related items",
        "Real-time collaborative filtering & cold-start ranking",
        "Interactive storefront preview powered by similarity weights"
      ],
      architecture: "Graph inference API hosted on Render paired with an interactive frontend client.",
      liveDemoUrl: "https://ecom-graph-rec-lbw9.onrender.com"
    },
    {
      id: "cyberguard",
      name: "CyberGuard App",
      category: "security",
      badge: "Cyber Security",
      index: "03",
      image: "assets/projects/03-cyberguard.svg",
      tagline: "Real-Time Threat Monitor & Security Auditing",
      summary: "Proactive cybersecurity telemetry dashboard for auditing endpoint vulnerabilities, flagging suspicious traffic patterns, and scoring system security posture.",
      techStack: ["Python", "Node.js", "WebSockets", "Security"],
      features: [
        "Real-time anomaly alerts & packet inspection telemetry",
        "Vulnerability posture ratings with guided remediation",
        "Automated security compliance audit export"
      ],
      architecture: "Event-driven WebSocket telemetry backend feeding reactive chart & radar components.",
      liveDemoUrl: "#"
    },
    {
      id: "worksession",
      name: "WorkSessionTracker",
      category: "productivity",
      badge: "Productivity Suite",
      index: "04",
      image: "assets/projects/04-worksession.svg",
      tagline: "Precision Focus Timer & Analytics Heatmaps",
      summary: "Offline-first productivity tool tracking deep-work blocks, focus scores, and longitudinal streak heatmaps with drift-free Web Worker timing.",
      techStack: ["React.js", "Web Workers", "IndexedDB"],
      features: [
        "Custom Pomodoro & deep-focus interval timers",
        "Contribution-style daily & weekly focus heatmaps",
        "Zero-latency local persistence with session tags"
      ],
      architecture: "Drift-free background Web Worker timer paired with local IndexedDB state indexing.",
      liveDemoUrl: "#"
    },
    {
      id: "retail-web",
      name: "Retail Demand Intelligence",
      category: "ai-data",
      badge: "TFT Forecasting",
      index: "05",
      image: "assets/projects/05-retail-demand.svg",
      tagline: "Temporal Fusion Transformer Demand Forecasting",
      summary: "Retail analytics suite powered by Temporal Fusion Transformers (TFT) to forecast SKU demand trends, reduce stockouts, and accelerate inventory planning.",
      techStack: ["TFT AI", "React", "Forecasting", "REST API"],
      features: [
        "Multi-horizon retail demand forecasting dashboards",
        "Inventory stockout risk indicators & SKU analytics",
        "High-clarity data visualization for store planners"
      ],
      architecture: "Decoupled React frontend communicating with transformer-based forecasting endpoints.",
      liveDemoUrl: "https://retail-demand-frontend.onrender.com"
    },
    {
      id: "automlfe",
      name: "AutoMLFE Suite",
      category: "ai-data",
      badge: "AutoML Pipeline",
      index: "06",
      image: "assets/projects/06-automlfe.svg",
      tagline: "Automated Feature Engineering & Model Benchmark",
      summary: "End-to-end AutoML web workspace performing automated feature synthesis, data imputation, and side-by-side Random Forest / XGBoost benchmarking.",
      techStack: ["Python", "Scikit-Learn", "FastAPI", "Pandas"],
      features: [
        "Automated missing-value handling & feature scaling",
        "Polynomial & interaction feature synthesis",
        "Live multi-model leaderboard & ROC evaluation"
      ],
      architecture: "Asynchronous Python FastAPI ML execution pipeline with interactive metrics visualization.",
      liveDemoUrl: "#"
    },
    {
      id: "hvid",
      name: "HVID Identity Platform",
      category: "security",
      badge: "Identity Trust",
      index: "07",
      image: "assets/projects/07-hvid.svg",
      tagline: "Identity Confirmation & Trust Infrastructure",
      summary: "Identity confirmation infrastructure built to verify real identities, strengthen individual and business onboarding trust, and monitor verification status.",
      techStack: ["Full Stack", "Auth Trust", "Identity API", "Node.js"],
      features: [
        "Dedicated individual, business & admin trust portals",
        "Fast real-time identity confirmation checks",
        "Privacy-first verification audit trail"
      ],
      architecture: "Modular verification web platform deployed on Render with role-separated workflows.",
      liveDemoUrl: "https://hvid.onrender.com"
    },
    {
      id: "vortex-edge",
      name: "VORTEX EDGE Cloud",
      category: "ai-data",
      badge: "Edge Cloud AI",
      index: "08",
      image: "assets/projects/08-vortex-edge.svg",
      tagline: "Industrial Edge Anomaly Detection Platform",
      summary: "Edge-cloud monitoring platform detecting real-time industrial telemetry anomalies and operational drift before equipment failures occur.",
      techStack: ["Edge AI", "Cloud Telemetry", "Anomaly Detection"],
      features: [
        "Low-latency edge sensor anomaly scoring",
        "Live industrial operational telemetry dashboard",
        "Proactive drift & fault detection alerts"
      ],
      architecture: "Edge-cloud analytics web platform processing continuous sensor streams on Render.",
      liveDemoUrl: "https://edgecloud.onrender.com"
    },
    {
      id: "healthchain",
      name: "HealthChain IoMT",
      category: "security",
      badge: "Healthcare Web3",
      index: "09",
      image: "assets/projects/09-healthchain.svg",
      tagline: "Blockchain Privacy-Preserving IoMT Healthcare",
      summary: "Privacy-preserving Internet of Medical Things (IoMT) platform combining blockchain integrity with encrypted medical device telemetry sharing.",
      techStack: ["Blockchain", "IoMT", "Privacy Security", "Web App"],
      features: [
        "Tamper-evident medical data integrity via blockchain",
        "Privacy-preserving patient telemetry permissions",
        "Real-time IoMT health stream dashboard"
      ],
      architecture: "Secure IoMT telemetry workflow integrating cryptographic verification and Render web delivery.",
      liveDemoUrl: "https://med-1-5ayw.onrender.com"
    },
    {
      id: "apex-cargame",
      name: "Apex 3D Car Racing",
      category: "games",
      badge: "3D WebGL Game",
      index: "10",
      image: "assets/projects/10-cargame.svg",
      tagline: "Three.js Hypercar Mega-Garage & GP Racing Game",
      summary: "Real-time Three.js 3D motorsport racing simulator featuring a 22-car interactive walk-around mega-garage, career Grand Prix circuits, dynamic weather, and custom physics.",
      techStack: ["Three.js", "WebGL", "JavaScript", "Game Physics"],
      features: [
        "Interactive 22-car 3D showroom with paint customization & walk mode",
        "Multi-lap Grand Prix AI & obstacle circuits with live HUD telemetry",
        "Custom Procedural Web Audio engine & persistent career progression"
      ],
      architecture: "Real-time Three.js WebGL rendering pipeline with custom vehicle physics and browser audio synthesis.",
      liveDemoUrl: "https://nscare62-maker.github.io/cargame/"
    }
  ],

  gates: [
    { index: 0, z: 0, name: "GATE 0 // HOME HERO", title: "Identity & Origin" },
    { index: 1, z: 1500, name: "GATE 1 // ABOUT PROFILE", title: "B.Tech AIDS Profile" },
    { index: 2, z: 3000, name: "GATE 2 // FEATURED PROJECTS", title: "Flagship Projects (10)" },
    { index: 3, z: 4500, name: "GATE 3 // TECHNICAL SKILLS", title: "Technical Skills" },
    { index: 4, z: 6000, name: "GATE 4 // EXPERIENCE & LAB", title: "Game & Data Lab" },
    { index: 5, z: 7500, name: "GATE 5 // CONTACT TERMINAL", title: "Contact Terminal" }
  ]
};

if (typeof window !== 'undefined') {
  window.PORTFOLIO_DATA = PORTFOLIO_DATA;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = PORTFOLIO_DATA;
}
