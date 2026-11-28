# InterviewIQ — System Architecture & Design

## 1. Architectural Philosophy & Principles

The InterviewIQ system is architected around the following foundational principles:

1. **Separation of Concerns**: Clean boundaries between presentation (React SPA), transactional business orchestration (Spring Boot), and document/NLP intelligence (FastAPI).
2. **Resilience & Graceful Degradation**: Core features (resume parsing, ATS scoring, answer evaluation) operate seamlessly via algorithmic heuristics even when external AI providers or remote APIs encounter rate limits or network partitions.
3. **Stateless Security**: Zero server session storage using signed JSON Web Tokens (JWT) and role-based access control (RBAC), enabling horizontal scalability.
4. **Client-Side Edge Privacy**: Video proctoring and speech recognition are processed directly in the client browser (Web Speech API, Canvas/MediaStream), minimizing cloud bandwidth costs and protecting candidate biometrics.
5. **Polyglot Efficiency**: Leveraging Java for enterprise data integrity, concurrent transactional workflows, and type-safe domain logic; and Python for rapid NLP, text extraction, and machine learning integrations.

---

## 2. System Architecture & Topology

```mermaid
flowchart TD
    Client["Browser / Client App\n(React 18 + Vite + Tailwind)"]
    
    subgraph ReverseProxy["Edge & Ingress Layer"]
        Nginx["Nginx Reverse Proxy / Gateway\n(:80 / :443)"]
    end
    
    subgraph CoreBackend["Transactional Business Layer"]
        SpringBoot["InterviewIQ Backend\n(Spring Boot 3.2.5 :8080)\n- Spring Security & JWT\n- REST Controllers\n- Domain Services\n- Spring Data JPA\n- WebSocket Handlers"]
    end
    
    subgraph AIService["AI & NLP Microservice Layer"]
        FastAPI["InterviewIQ AI Service\n(FastAPI :8000)\n- Resume Parser & ATS Scorer\n- Question Generator\n- Answer Evaluator\n- Heuristic Fallbacks\n- Gemini LLM Client"]
    end
    
    subgraph DataStore["Persistence & Caching Layer"]
        MySQL[("MySQL 8.0 Primary DB\n(Users, Resumes, Interviews,\nQuestions, Evaluations, Audit)")]
        H2[("H2 In-Memory DB\n(Local Dev & Testing)")]
        Redis[("Redis 7.0 Cache\n(Token Blacklist,\nSession State, Rate Limits)")]
    end

    Client -->|"HTTP / HTTPS / WSS"| Nginx
    Nginx -->|"/api/* -> :8080"| SpringBoot
    Nginx -->|"/ws/* -> :8080"| SpringBoot
    Nginx -->|"/ai/* -> :8000"| FastAPI
    Nginx -->|"Static Assets (/*)"| Client
    
    SpringBoot -->|"Internal REST Calls\n(RestTemplate / WebClient)"| FastAPI
    SpringBoot -->|"JPA / Hibernate"| MySQL
    SpringBoot -.->|"Optional Local Dev"| H2
    SpringBoot -->|"Lettuce Redis Driver"| Redis
```

---

## 3. C4 Architecture Decomposition

### Level 1: System Context
- **Candidate User**: Uploads resumes, attends mock interviews, receives real-time evaluations, views progress analytics.
- **Mentor User**: Reviews candidate performance, configures availability slots, conducts human mock reviews.
- **Admin User**: Governs users, edits role templates, inspects audit logs, adjusts system prompts.
- **InterviewIQ Platform**: The orchestrating system coordinating user flows, AI inference, and proctoring.
- **External AI Provider (Google Gemini)**: Cloud-based generative model providing deep contextual evaluations and questions.

### Level 2: Container Diagram
| Container | Technology | Responsibilities | Communication |
| :--- | :--- | :--- | :--- |
| **Frontend SPA** | React 18, Vite, Tailwind CSS | UI rendering, client state, audio STT/TTS capture, camera proctoring | HTTPS / WSS to Nginx |
| **Edge Gateway** | Nginx 1.25+ | TLS termination, static file hosting, reverse proxy routing, gzip compression | HTTP / TCP |
| **Backend Service** | Spring Boot 3.2.5, Java 17 | Auth, authorization, business rules, persistence, interview state machine | JDBC / REST / WebSocket |
| **AI Microservice** | FastAPI, Python 3.12, Uvicorn | Document extraction, resume heuristics, NLP scoring, Gemini LLM integrations | Internal HTTP (JSON) |
| **Database** | MySQL 8.0 / H2 | Relational storage for 22 domain entities | TCP (port 3306) |
| **Cache Store** | Redis 7.0 | Ephemeral caching, rate-limiting counters | TCP (port 6379) |

---

## 4. Layered Architectural Decomposition

### 4.1. Spring Boot Backend Architecture

```mermaid
classDiagram
    direction TB
    
    class SecurityFilterChain {
        +JwtAuthenticationFilter
        +CorsConfigurationSource
        +SecurityFilterChain bean
    }
    
    class ControllerLayer {
        +AuthController
        +ResumeController
        +InterviewController
        +QuestionController
        +EvaluationController
        +AnalyticsController
        +MentorController
        +AdminController
    }
    
    class ServiceLayer {
        +AuthService
        +ResumeService
        +InterviewService
        +QuestionService
        +EvaluationService
        +AnalyticsService
        +MentorService
        +AdminService
        +AIServiceClient
    }
    
    class RepositoryLayer {
        +UserRepository
        +RoleRepository
        +ResumeRepository
        +InterviewRepository
        +QuestionRepository
        +EvaluationRepository
        +FeedbackRepository
        +AuditLogRepository
    }
    
    class EntityLayer {
        +User
        +Resume
        +Interview
        +InterviewQuestion
        +AnswerEvaluation
        +Feedback
        +AuditLog
    }

    SecurityFilterChain --> ControllerLayer : Authenticates & Authorizes
    ControllerLayer --> ServiceLayer : Calls Business Logic
    ServiceLayer --> RepositoryLayer : Queries Data
    RepositoryLayer --> EntityLayer : Maps DB Records
```

- **Security & Filter Chain**: Intercepts requests, validates Bearer JWT tokens via `JwtTokenProvider`, populates the `SecurityContextHolder`, and enforces method-level `@PreAuthorize` security.
- **Controller Layer (`com.interviewiq.controller`)**: Thin REST controllers handling HTTP status codes, request validation (`@Valid`), and DTO transformation.
- **Service Layer (`com.interviewiq.service`)**: Encapsulates business transactions, orchestrates communication with the AI microservice via `AIServiceClient`, manages interview state transitions, and guarantees ACID boundaries with `@Transactional`.
- **Repository Layer (`com.interviewiq.repository`)**: Spring Data JPA repositories extending `JpaRepository` with custom JPQL queries, pagination, and projection support.
- **Entity Layer (`com.interviewiq.model`)**: JPA entities defining database schemas, relational foreign keys, indexes, and automated audit timestamps (`@CreationTimestamp`, `@UpdateTimestamp`).

---

### 4.2. FastAPI AI Service Architecture

```mermaid
flowchart LR
    subgraph API_Routers["API Router Layer"]
        RR["Resume Router\n(/ai/resume/*)"]
        QR["Question Router\n(/ai/questions/*)"]
        ER["Evaluation Router\n(/ai/evaluation/*)"]
        HR["Health Router\n(/health, /)"]
    end
    
    subgraph Core_Services["NLP & AI Engine Layer"]
        Extractor["Document Text Extractor\n(PyPDF2 / pdfplumber)"]
        Parser["Resume Parser & Sectionizer\n(Regex + Layout Rules)"]
        Scorer["ATS Heuristic Scorer\n(Contact, Skills, Impact, Depth)"]
        Polisher["Resume Polisher Engine\n(Factual Project Extraction)"]
        Evaluator["Answer Evaluation Engine\n(Accuracy, Clarity, STAR)"]
        GeminiClient["Google Gemini Client\n(google-generativeai)"]
    end
    
    RR --> Extractor
    Extractor --> Parser
    Parser --> Scorer
    Parser --> Polisher
    
    QR --> GeminiClient
    QR -.->|"Fallback"| Scorer
    
    ER --> Evaluator
    Evaluator --> GeminiClient
    Evaluator -.->|"Heuristic Fallback"| Evaluator
```

- **`routers/resume_router.py`**: Handles multipart document uploads, text extraction, structured parsing (contact, skills, experience, education, certifications, projects), ATS score calculation, and formatted markdown resume generation.
- **`routers/question_router.py`**: Accepts job roles, experience levels, and resume context to synthesize technical, behavioral, and architectural interview questions.
- **`routers/evaluation_router.py`**: Receives question prompts and candidate answers, returning comprehensive scores (0-100) across accuracy, clarity, completeness, keyword match, and detailed improvement tips.

---

### 4.3. React Frontend Architecture

```mermaid
flowchart TD
    App["App Root (App.jsx)"]
    Router["React Router (BrowserRouter)"]
    AuthProvider["AuthContext Provider\n(Token, User, Login, Logout)"]
    
    subgraph Layouts["Layout Components"]
        Nav["Navbar (Role-aware)"]
        Sidebar["Sidebar (Dashboard navigation)"]
        Footer["Footer"]
    end
    
    subgraph FeaturePages["Feature Pages & Views"]
        AuthPages["Login / Register / Profile"]
        DashboardPage["Dashboard & Analytics"]
        ResumePage["Resume Upload & Polishing Studio"]
        InterviewRoom["Live Interview Room\n- SpeechRecognition Hook\n- SpeechSynthesis Engine\n- Camera Proctoring Hook\n- Timer & Transcript Log"]
        ResultsPage["Interview Scorecard & Diagnostics"]
        QuestionBank["Question Catalog & Practice"]
        MentorPage["Mentor Discovery & Booking"]
        AdminPage["Admin Governance & Metrics"]
    end
    
    App --> Router
    Router --> AuthProvider
    AuthProvider --> Layouts
    Layouts --> FeaturePages
```

- **State & Context**: `AuthContext` provides global authentication state, token persistence in `localStorage`, and automatic authorization headers across all API service calls.
- **Real-Time Edge Hooks**:
  - `useSpeechRecognition`: Leverages the browser's native `webkitSpeechRecognition` to stream live spoken words into answer text boxes with automatic punctuation.
  - `useSpeechSynthesis`: Uses `window.speechSynthesis` to vocalize interview questions in natural accents.
  - `useCameraProctoring`: Samples video frames at 1Hz via HTML5 `<canvas>` to detect face presence, multiple faces, and tab/window visibility state changes.

---

## 5. Architectural Decision Records (ADRs)

### ADR 1: Polyglot Microservices Strategy
- **Decision**: Decouple the transactional application into a Java Spring Boot backend and a Python FastAPI AI microservice.
- **Rationale**: Java excels at enterprise transactions, strict typing, Spring Security RBAC, and reliable relational persistence. Python is the unmatched industry standard for NLP libraries (PyPDF2, pdfplumber, spaCy, NLTK) and rapid LLM SDK integration.
- **Status**: Implemented and active in production.

### ADR 2: Stateless JWT Authentication with Role-Based Access Control
- **Decision**: Issue signed, self-contained HMAC-SHA256 JWTs upon successful credentials verification.
- **Rationale**: Eliminates sticky sessions, simplifies horizontal clustering, allows Nginx or downstream services to independently verify claims, and provides fine-grained role authorization (`ROLE_USER`, `ROLE_ADMIN`).
- **Status**: Implemented and active.

### ADR 3: Deterministic Heuristic Fallbacks for AI Endpoints
- **Decision**: Guarantee that all AI endpoints (`/ai/resume/parse`, `/ai/resume/score`, `/ai/evaluation/evaluate-answer`) implement rich, deterministic heuristic fallbacks that execute instantly without requiring external network connectivity or paid API keys.
- **Rationale**: Eliminates hard failure modes during API rate limits, third-party outages, or offline evaluation environments, guaranteeing a zero-downtime developer and candidate experience.
- **Status**: Implemented and active.

### ADR 4: Client-Side Edge Proctoring
- **Decision**: Perform face detection, absent face alarms, and window visibility monitoring directly inside the candidate's browser rather than streaming raw video streams to a centralized server.
- **Rationale**: Saves massive server bandwidth and computing costs, complies with biometric privacy expectations, and operates with zero cloud video infrastructure overhead.
- **Status**: Implemented and active.

### ADR 5: Dual Database Profile (H2 In-Memory vs. MySQL 8.0)
- **Decision**: Support an automatic in-memory H2 database profile for local zero-dependency development and testing, alongside a robust MySQL 8.0 schema for staging and production.
- **Rationale**: Allows any new developer to clone and run the application instantly without installing local database servers, while retaining production schema fidelity.
- **Status**: Implemented and active.
