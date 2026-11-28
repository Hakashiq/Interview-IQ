# InterviewIQ — Directory Structure & Layer Mapping

This document provides a comprehensive structural guide to the InterviewIQ codebase, mapping architectural layers to their respective physical folders, modules, and source files.

---

## 1. Top-Level Repository Structure

```text
Interview-IQ/
│
├── frontend/               # Presentation Layer (React 18 + Vite SPA)
├── backend/                # Transactional Business & Orchestration Layer (Spring Boot 3.2.5)
├── ai-service/             # AI, NLP & Document Intelligence Layer (FastAPI Microservice)
├── database/               # Relational DDL Schemas, Seeds & Migration Assets
├── infrastructure/         # Deployment, Containerization & Gateway Configurations
├── tests/                  # Cross-Cutting Test Suites (Unit, Integration, E2E)
├── docs/                   # Architectural & Operational Documentation Suite
├── nginx/                  # Legacy Nginx configs (mirrored in infrastructure/nginx)
│
├── .env.example            # Environment variable specification template
├── .gitignore              # Git ignore rules for node_modules, target, venv
├── docker-compose.yml      # Multi-container local production orchestration
├── render.yaml             # Render PaaS deployment infrastructure-as-code
└── README.md               # Primary landing documentation
```

---

## 2. Layer-by-Layer Architectural Breakdown

### 2.1. Presentation Layer (`frontend/`)
The frontend is built with React 18, Vite for instantaneous HMR, and Tailwind CSS for utility-first styling.

```text
frontend/
├── index.html              # HTML entry point with viewport & font imports
├── package.json            # Node.js dependencies & build scripts
├── vite.config.js          # Vite configuration & proxy definitions
├── tailwind.config.js      # Custom theme colors, typography & layout tokens
├── postcss.config.js       # PostCSS styling pipeline
└── src/
    ├── main.jsx            # React root DOM mounting point
    ├── App.jsx             # Router definition & route security guards
    ├── index.css           # Global Tailwind directives & custom CSS
    │
    ├── assets/             # Static logos, avatars, icons & SVGs
    │
    ├── context/            # React Context providers for global state
    │   └── AuthContext.jsx # Authentication state, token storage, user claims
    │
    ├── components/         # Reusable UI components
    │   ├── common/         # Buttons, Modals, Loaders, Badges, Alert Toasts
    │   ├── layout/         # Navbar, Sidebar, Footer, PageContainer
    │   ├── interview/      # SpeechControls, ProctoringMonitor, TimerWidget
    │   ├── resume/         # ATSScoreCard, KeywordCloud, MarkdownPreviewer
    │   └── charts/         # ScoreTrendChart, SkillRadarChart, ProgressBars
    │
    ├── pages/              # Top-level view routing components
    │   ├── Home.jsx             # Marketing landing page
    │   ├── Login.jsx            # User sign-in with client-side validation
    │   ├── Register.jsx         # Candidate registration & role selection
    │   ├── Dashboard.jsx        # Candidate home dashboard & score trajectory
    │   ├── ResumeUpload.jsx     # Drag-and-drop resume ingestion studio
    │   ├── ResumeAnalysis.jsx   # ATS breakdown & structural diagnostics
    │   ├── ResumePolish.jsx     # Side-by-side ATS resume reformatting studio
    │   ├── InterviewSetup.jsx   # Interview domain, difficulty & parameter wizard
    │   ├── InterviewRoom.jsx    # Real-time voice/video interview session
    │   ├── InterviewResults.jsx # Post-interview multi-dimensional report
    │   ├── QuestionBank.jsx     # Searchable technical & behavioral question catalog
    │   ├── Mentors.jsx          # 1-on-1 human mentor marketplace & booking
    │   ├── Profile.jsx          # Candidate profile & credential management
    │   └── AdminDashboard.jsx   # Admin governance, system metrics & logs
    │
    ├── hooks/              # Custom React hooks
    │   ├── useSpeechRecognition.js # Browser Web Speech API voice capture
    │   ├── useSpeechSynthesis.js   # Browser text-to-speech voice playback
    │   ├── useCameraProctoring.js  # Edge face detection & tab blur tracking
    │   └── useInterviewTimer.js    # Per-question countdown and total time
    │
    └── services/           # API communication layer (Axios / Fetch wrappers)
        ├── api.js          # Base Axios instance with automatic Bearer interceptor
        ├── authService.js  # Login, registration, token refresh APIs
        ├── resumeService.js# Resume upload, parsing & polishing endpoints
        ├── interviewService.js # Session start, question answering, completion
        └── adminService.js # User management & platform telemetry APIs
```

---

### 2.2. Transactional Business Layer (`backend/`)
Built with Spring Boot 3.2.5 on Java 17, providing robust REST APIs, transaction management, and security.

```text
backend/
├── pom.xml                 # Maven build manifest & dependency tree
├── mvnw / mvnw.cmd         # Maven wrapper executables
└── src/
    ├── main/
    │   ├── java/com/interviewiq/
    │   │   ├── InterviewIqApplication.java # Spring Boot main entry point
    │   │   │
    │   │   ├── config/         # Spring Configuration Beans
    │   │   │   ├── SecurityConfig.java     # Spring Security 6 filter chain
    │   │   │   ├── WebMvcConfig.java       # CORS mapping & static resource routing
    │   │   │   └── WebSocketConfig.java    # STOMP / WebSocket endpoint broker
    │   │   │
    │   │   ├── security/       # Stateless Authentication Infrastructure
    │   │   │   ├── JwtTokenProvider.java        # HMAC-SHA256 token signer & parser
    │   │   │   ├── JwtAuthenticationFilter.java # Per-request Bearer token extractor
    │   │   │   └── UserPrincipal.java           # Spring Security UserDetails adapter
    │   │   │
    │   │   ├── controller/     # REST API Controllers (@RestController)
    │   │   │   ├── AuthController.java        # /api/auth/*
    │   │   │   ├── ResumeController.java      # /api/resumes/*
    │   │   │   ├── InterviewController.java   # /api/interviews/*
    │   │   │   ├── QuestionController.java    # /api/questions/*
    │   │   │   ├── EvaluationController.java  # /api/evaluations/*
    │   │   │   ├── AnalyticsController.java   # /api/analytics/*
    │   │   │   ├── MentorController.java      # /api/mentors/*
    │   │   │   └── AdminController.java       # /api/admin/*
    │   │   │
    │   │   ├── service/        # Business Logic & Orchestration (@Service)
    │   │   │   ├── AuthService.java           # Credential verification & registration
    │   │   │   ├── ResumeService.java         # File ingestion & AI proxying
    │   │   │   ├── InterviewService.java      # Interview state machine & scoring
    │   │   │   ├── QuestionService.java       # Question bank search & retrieval
    │   │   │   ├── EvaluationService.java     # Answer grading & feedback persistence
    │   │   │   ├── AnalyticsService.java      # Metric aggregation & radar charts
    │   │   │   ├── MentorService.java         # Slot booking & availability
    │   │   │   ├── AdminService.java          # User governance & telemetry
    │   │   │   └── AIServiceClient.java       # HTTP client to FastAPI microservice
    │   │   │
    │   │   ├── repository/     # Spring Data JPA Repositories
    │   │   │   ├── UserRepository.java
    │   │   │   ├── RoleRepository.java
    │   │   │   ├── ResumeRepository.java
    │   │   │   ├── InterviewRepository.java
    │   │   │   ├── InterviewQuestionRepository.java
    │   │   │   ├── QuestionRepository.java
    │   │   │   ├── EvaluationRepository.java
    │   │   │   ├── MentorRepository.java
    │   │   │   ├── MentorBookingRepository.java
    │   │   │   └── AuditLogRepository.java
    │   │   │
    │   │   ├── model/          # JPA Domain Entities (@Entity)
    │   │   │   ├── User.java, Role.java, ERole.java
    │   │   │   ├── Resume.java
    │   │   │   ├── Interview.java, InterviewQuestion.java, InterviewStatus.java
    │   │   │   ├── Question.java, Category.java, Difficulty.java
    │   │   │   ├── AnswerEvaluation.java, Feedback.java
    │   │   │   ├── Mentor.java, MentorBooking.java
    │   │   │   └── AuditLog.java, SystemConfig.java
    │   │   │
    │   │   ├── dto/            # Data Transfer Objects & Payloads
    │   │   │   ├── request/    # LoginRequest, RegisterRequest, AnswerRequest...
    │   │   │   └── response/   # AuthResponse, ResumeResponse, EvaluationDTO...
    │   │   │
    │   │   └── exception/      # Global Exception Handling
    │   │       ├── GlobalExceptionHandler.java # @ControllerAdvice filter
    │   │       ├── ResourceNotFoundException.java
    │   │       └── BadRequestException.java
    │   │
    │   └── resources/
    │       ├── application.properties         # Main application configuration
    │       ├── application-dev.properties     # H2 database profile
    │       └── application-prod.properties    # MySQL database profile
    │
    └── test/java/com/interviewiq/ # Automated Test Suite
        ├── security/JwtTokenProviderTest.java
        └── service/ResumeServiceTest.java
```

---

### 2.3. AI Microservice Layer (`ai-service/`)
Lightweight, high-performance Python 3.12 service with FastAPI, PyPDF2, and Google Gemini.

```text
ai-service/
├── main.py                 # FastAPI application root, CORS & router mounting
├── requirements.txt        # Python dependency manifest
├── Dockerfile              # Containerization definition
└── routers/                # Sub-API Routers
    ├── resume_router.py    # Document text extraction, ATS scoring & polishing
    ├── question_router.py  # Adaptive question synthesis & difficulty grading
    └── evaluation_router.py# Answer evaluation & constructive feedback scoring
```

---

### 2.4. Database Layer (`database/`)
Contains all SQL DDL migrations, reference schemas, and initial bootstrap seeds.

```text
database/
├── README.md               # Database entity-relationship catalog & indexing strategy
├── schemas/
│   └── schema.sql          # 22-table complete DDL schema with primary/foreign keys
└── seeds/
    └── seed_data.sql       # Reference seeds (roles, categories, skills, templates)
```

---

### 2.5. Infrastructure Layer (`infrastructure/`)
Contains production deployment configurations, Docker compositions, and gateway proxies.

```text
infrastructure/
├── README.md               # Infrastructure topology & orchestration instructions
├── docker/
│   └── docker-compose.yml  # Multi-service composition (MySQL, Redis, Backend, AI, UI, Nginx)
├── nginx/
│   └── nginx.conf          # Reverse proxy routing rules, compression & WebSocket proxy
└── deployment/
    └── render.yaml         # Render PaaS infrastructure-as-code deployment blueprint
```

---

### 2.6. Testing Layer (`tests/`)
Contains cross-layer test suites for automated verification.

```text
tests/
├── README.md               # Testing guide, strategy & execution instructions
├── unit/                   # Unit test specifications
├── integration/            # Multi-service integration tests
└── e2e/                    # End-to-end automated workflow scripts (Python)
    └── test_full_workflow.py # Full lifecycle test (Auth -> Resume -> Interview -> Results)
```

---

### 2.7. Documentation Suite (`docs/`)
Comprehensive architectural, operational, and user manuals.

```text
docs/
├── PROJECT_OVERVIEW.md     # Vision, user personas, capabilities & tech stack
├── ARCHITECTURE.md         # System topology, C4 diagrams, ADRs & cross-cutting concerns
├── MODULE_BREAKDOWN.md     # Detailed breakdown of all 9 independent modules
├── DATA_FLOW.md            # Sequence diagrams & data flow traces for all flows
├── DIRECTORY_STRUCTURE.md  # Detailed folder hierarchy & layer mapping (this document)
└── SETUP.md                # Installation, environment config, startup & troubleshooting
```
