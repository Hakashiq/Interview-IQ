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
        Redis[("Redis 7.0\n(App Cache, JWT Blacklist,\nDistributed Rate Limits)")]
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
| **Cache & Security Store** | Redis 7.0 | TTL-bounded response caching, SHA-256 JWT access-token blacklist, atomic Lua rate limiting | TCP (port 6379) |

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

### ADR 2: Stateless JWT Authentication with Role-Based Access Control and Redis Revocation
- **Decision**: Issue signed JWTs upon authentication, persist refresh tokens in SQL (`RefreshTokenRepository`), and blacklist logged-out access tokens in Redis via SHA-256 token fingerprints until their natural expiration.
- **Rationale**: Preserves stateless request authentication while supporting immediate access-token revocation on logout (`POST /api/auth/logout`) and fail-closed revocation checks during Redis outages.
- **Status**: Implemented and active.

---

## Redis Architecture & Operational Policies

### 1. Responsibilities
Redis 7 (`spring-boot-starter-data-redis` + Lettuce) serves four concrete roles in `Interview-IQ`:
1. **Application Caching (`RedisConfig`, `CacheNames`)**: Caches read-heavy question bank, category, institute directory/detail, and admin dashboard numeric metrics with typed JSON serialization (`GenericJackson2JsonRedisSerializer` backed by a private `ObjectMapper` with `JavaTimeModule` and an allowlisted `BasicPolymorphicTypeValidator`).
2. **JWT Access-Token Blacklist (`RedisTokenBlacklistService`, `JwtAuthenticationFilter`)**: Stores SHA-256 hex fingerprints (`interviewiq:jwt:blacklist:<sha256>`) of logged-out access tokens with TTL equal to remaining token lifetime.
3. **Distributed Rate Limiting (`RedisRateLimiterService`, `RateLimitFilter`)**: Enforces fixed-window limits across backend instances using an atomic Lua script (`INCR` + `EXPIRE` + `TTL`) under keys `interviewiq:rl:<rule>:<subject>`.
4. **Live Health Monitoring (`RedisHealthService`, `AdminController`)**: Executes a live `PING` check via `RedisConnectionFactory` for `/api/admin/detailed-stats` (`systemHealth.redis` = `"UP"` or `"DOWN"`) without exposing credentials or host strings.

### 2. Caches, TTLs, and Invalidation Strategy
| Cache Name (`CacheNames`) | Cached Operation | Key Strategy | Default TTL | Invalidation Triggers |
| :--- | :--- | :--- | :--- | :--- |
| `questions` | `QuestionServiceImpl.getQuestions` | `normalizedCategory:normalizedDifficulty` | `30m` (`APP_CACHE_TTL_QUESTIONS`) | Cleared via `CacheInvalidationService` when AI interview generation saves new resume-based questions |
| `categories` | `QuestionServiceImpl.getCategories` | `'all'` | `30m` (`APP_CACHE_TTL_CATEGORIES`) | Cleared when AI interview generation creates a new `RESUME` category |
| `institutes` | `InstituteServiceImpl.searchInstitutes` | Lowercased trimmed query (`length >= 2`) | `15m` (`APP_CACHE_TTL_INSTITUTES`) | Expires via 15m TTL or explicit `CacheInvalidationService.evictInstitutes()` |
| `instituteById` | `InstituteServiceImpl.getInstituteById` | Institute `id` | `15m` (`APP_CACHE_TTL_INSTITUTES`) | Expires via 15m TTL or explicit `CacheInvalidationService.evictInstituteById(id)` |
| `dashboardStats` | `AdminStatsService.getSummaryStats`, `getDetailedMetrics` | `'summary'`, `'detailed'` | `5m` (`APP_CACHE_TTL_DASHBOARD_STATS`) | Cleared on user registration/creation/ban/unban/deletion, penalty actions, interview start/schedule/completion, and resume upload/reprocessing |

> **Stampede & Mutation Safety**: Read caches use `@Cacheable(..., sync = true)` wrapped by `ResilientCache` for per-JVM stampede protection, and `AdminController` merges live `systemHealth` into a fresh `HashMap` outside the cached `AdminStatsService` map.

### 3. JWT Blacklist Lifecycle
1. On authenticated `POST /api/auth/logout`, `AuthController` / `AuthServiceImpl` revokes any provided SQL refresh token and passes the Bearer access token to `TokenBlacklistService.blacklistToken(accessToken)`.
2. `RedisTokenBlacklistService` computes a lowercase SHA-256 hex digest of the raw JWT and stores `"revoked"` at `interviewiq:jwt:blacklist:<sha256>` with `TTL = expiration - now` (expired tokens are skipped). Raw JWTs are never stored in Redis keys or written to logs.
3. `JwtAuthenticationFilter` validates JWT signature/expiration first, then checks `tokenBlacklistService.isBlacklisted(jwt)` and account enabled/non-banned status before populating `SecurityContextHolder`. Blacklisted or disabled/banned tokens are rejected with HTTP `401 Unauthorized`.

### 4. Distributed Rate-Limiting Rules
`RateLimitFilter` runs after `JwtAuthenticationFilter` (so `SecurityContextHolder` identifies authenticated callers) and emits `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `Retry-After` (on `429 Too Many Requests`). Unauthenticated endpoints key by client IP (ignoring `X-Forwarded-For` / `X-Real-IP` unless `APP_RATE_LIMIT_TRUST_FORWARDED_HEADERS=true`); protected endpoints key by authenticated principal email.

| Rule | Endpoint | Key Scope | Default Limit | Default Window |
| :--- | :--- | :--- | :--- | :--- |
| `login` | `POST /api/auth/login` | IP | `10` | `60s` |
| `register` | `POST /api/auth/register` | IP | `5` | `300s` |
| `id-card-upload` | `POST /api/auth/register/id-card` | IP | `10` | `300s` |
| `refresh` | `POST /api/auth/refresh` | IP | `20` | `60s` |
| `change-password` | `PUT /api/auth/change-password` | Authenticated user | `5` | `300s` |
| `institute-request` | `POST /api/institutes/request` | IP | `5` | `300s` |
| `interview-start` | `POST /api/interviews/start`, `/schedule` | Authenticated user | `10` | `60s` |
| `answer-evaluate` | `POST /api/interviews/{id}/submit-answer` | Authenticated user | `30` | `60s` |
| `resume-analysis` | `POST /api/resumes/upload`, `/latest/reanalyze` | Authenticated user | `10` | `300s` |
| `recommendations` | `POST /api/recommendations/generate` | Authenticated user | `10` | `300s` |

### 5. Failure-Handling Policies & Profiles
- **Non-security application caches (`questions`, `categories`, `institutes`, `instituteById`, `dashboardStats`)**: Graceful degradation to the database via `RedisConfig.errorHandler()` and `ResilientCache` on read/write/serialization errors.
- **Security controls (JWT blacklist & rate limiting)**: **Fail-closed** by default and enforced in `prod` (`application-prod.yml`): if Redis is unreachable or times out, `TokenRevocationCheckException` and `RateLimitUnavailableException` are mapped by `GlobalExceptionHandler` / security filters to HTTP `503 Service Unavailable`.
- **Profiles**:
  - `dev` (`application-dev.yml`): defaults `SPRING_CACHE_TYPE=simple` and permits `APP_JWT_BLACKLIST_FAIL_CLOSED=false` / `APP_RATE_LIMIT_FAIL_CLOSED=false` for local offline H2 development unless overridden.
  - `prod` (`application-prod.yml`): enforces `spring.cache.type: redis`, `blacklist-fail-closed: true`, and `fail-closed: true` with no silent in-memory fallback.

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
