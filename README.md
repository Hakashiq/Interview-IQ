<div align="center">

# InterviewIQ 🎯
### Enterprise-Ready AI Mock Interview & Resume Intelligence Platform

[![React](https://img.shields.io/badge/Frontend-React%2019-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Spring Boot](https://img.shields.io/badge/Backend-Spring%20Boot%203.3-6DB33F?logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![Java](https://img.shields.io/badge/Language-Java%2021-ED8B00?logo=openjdk&logoColor=white)](https://openjdk.org/projects/jdk/21/)
[![FastAPI](https://img.shields.io/badge/AI%20Service-FastAPI%200.115-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Language-Python%203.12-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![Google Gemini](https://img.shields.io/badge/LLM-Google%20Gemini%202.0%20Flash-4285F4?logo=google&logoColor=white)](https://ai.google.dev/)
[![Tailwind CSS](https://img.shields.io/badge/UI-Tailwind%20CSS%203.4-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Docker](https://img.shields.io/badge/Orchestration-Docker%20Compose-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)

<p align="center">
  <strong>An end-to-end, adaptive placement simulation platform closing the gap between university coursework and high-bar tech hiring.</strong>
  <br />
  Featuring dynamic question synthesis, real-time client-side proctoring verification, speech dictation, 5-dimensional ATS resume auditing, and institutional mentorship dashboards.
</p>

[Key Features](#-key-features) •
[Architecture](#-system-architecture) •
[Quick Start](#-quick-start) •
[Configuration](#-configuration--environment-variables) •
[API Reference](#-api-endpoints-overview) •
[Production Deployment](#-production-deployment)

---

</div>

## 🌟 Executive Overview

Landing a competitive software engineering role requires technical depth, architectural articulation, and composure under pressure. Traditional mock interviews rely on expensive peer networks or static question dumps that fail to simulate realistic interview conditions.

**InterviewIQ** delivers a complete, autonomous technical interview lifecycle:
1. **Interactive Simulation**: Adaptive, domain-targeted technical rounds with audio synthesizers, speech-to-text dictation, and voice waveform visualizers.
2. **Proctored Integrity**: Privacy-first, client-side gaze estimation and attention tracking powered by **Google MediaPipe FaceLandmarker WASM**, ensuring exam focus without server-side video streaming.
3. **Multidimensional Assessment**: NLP rubric grading analyzing technical accuracy, completeness, communication clarity, relevance, and speech fluency.
4. **ATS Resume Intelligence**: Deep document extraction (PDF/DOCX), keyword match grading, technical depth scoring, and real-time structured Markdown resume generation.
5. **Clean Porcelain Studio UI**: A minimalist, high-contrast user interface built with Inter and JetBrains Mono typography for focus and accessibility.

---

## ✨ Key Features

### 🎙️ Adaptive AI Mock Interviews
- **Role Tracks & Subjects**: Practice for Software Engineer (SDE), Full Stack Developer, Backend Specialist, Data Engineer, or modular domains (DSA, OOP, System Design, Spring Boot, React, Networks, OS, Behavioral).
- **Resume-Tailored Rounds**: Upload a CV to dynamically generate questions focused strictly on your verified projects and claimed technology stack.
- **Synthesizer Personas**: Configurable interviewer voices (Neha - Technical Recruiter, Aditya - Staff Engineer, RoboRecruit - Algorithmic Evaluator).
- **Voice Dictation**: Dictate answers directly via continuous Web Speech Recognition or construct responses in the monospaced response editor.

### 🛡️ Privacy-First Computer Vision & Proctoring
- **Zero-Latency In-Browser Vision**: Powered by Google MediaPipe FaceLandmarker (`@mediapipe/tasks-vision`) running locally on WebAssembly — video feeds never leave the candidate's machine.
- **Attention & Focus Verification**: Real-time orientation and presence tracking ensuring candidate focus throughout the round.
- **Session Continuity Guard**: Automated distraction alerts and configurable focus policies protecting exam credibility.

### 📄 5-Dimensional ATS Resume Intelligence
- **Multi-Format Extraction**: Ingests `.pdf` (via PyMuPDF / `fitz`) and `.docx` documents.
- **5 Evaluation Dimensions**:
  - **Overall Score**: Comprehensive candidate market readiness.
  - **ATS Compatibility**: Format parseability, headers, and contact structure.
  - **Recruiter Impact**: Action verbs, bullet punchiness, and readability.
  - **Technical Depth**: Frameworks, cloud tools, and architecture concepts.
  - **Interview Preparedness**: Quantified impact metrics and accomplishment proof.
- **Clean Markdown Generator**: Converts messy resume extracts into clean, parseable text with one-click clipboard copying.

### 📊 Telemetry Analytics & Growth Radar
- **Score Trajectory Trends**: Chronological performance plotting powered by Chart.js.
- **Competency Heatmaps**: Aggregated performance metrics broken down by job role and category.
- **Actionable AI Prescriptions**: Automated diagnostic recommendations highlighting recurring weak concepts.

### 👨‍🏫 Institutional Mentor & Administration Hubs
- **Candidate Cohort Oversight**: Monitor assigned students, review test transcripts, and inspect verification credentials.
- **Integrity Audit Log**: Inspect timestamps, violation categories, and context details of exam sessions.
- **Platform Control**: Super Admin console to configure AI temperature, default models, ATS scoring weights, and manage platform roles.

---

### 🏗️ System Architecture

InterviewIQ follows a containerized, microservices-adjacent architecture aggregated behind an Nginx gateway:

```mermaid
graph TD
    subgraph Client Tier
        Browser["React 19 SPA (Client Browser)"]
        MediaPipe["MediaPipe WASM (Client-Side Vision)"]
        Browser --- MediaPipe
    end

    subgraph Gateway Tier
        NginxGateway["Nginx Gateway Proxy (:80)"]
    end

    subgraph Service Tier
        SpringBoot["Spring Boot 3.3 Backend (:8080)<br/>Java 21 • Virtual Threads"]
        FastAPI["FastAPI AI Service (:8000)<br/>Python 3.12 • NLP Engine"]
    end

    subgraph Data & External Tier
        MySQL[("MySQL 8.0 Database (:3306)")]
        Redis[("Redis 7 Cache (:6379)")]
        Gemini["Google Gemini 2.0 Flash API"]
    end

    Browser <-->|HTTP / WebSockets| NginxGateway
    NginxGateway <-->|/api/*| SpringBoot
    NginxGateway <-->|/ai/*| FastAPI
    NginxGateway <-->|/*| Browser

    SpringBoot <-->|Spring Data JPA| MySQL
    SpringBoot <-->|"Lettuce (Cache, Blacklist, Rate Limits)"| Redis
    SpringBoot <-->|REST Client| FastAPI
    FastAPI <-->|HTTPS| Gemini
```

### Architecture Highlights
- **Client-Side Vision Offloading**: Heavy frame analysis is executed on the candidate's browser using GPU-delegated MediaPipe WebAssembly, keeping server operational costs zero and preserving user privacy.
- **Dual-Tier Resiliency Strategy**: The Python AI microservice queries Google Gemini for semantic reasoning; if external API keys are unavailable or encounter rate limits, it seamlessly falls back to local heuristic token-matching algorithms (`spaCy` + token overlap).
- **Stateless JWT Security with Redis Revocation**: Spring Boot authenticates requests via stateless JWTs paired with SQL refresh-token revocation and a SHA-256 Redis access-token blacklist on logout (fail-closed by default in production).
- **Redis Caching, Rate Limiting & Health**: Spring Data Redis provides TTL-bounded typed JSON caching (`questions`, `categories`, `institutes`, `instituteById`, `dashboardStats`), atomic Lua distributed rate limiting, and live `RedisConnectionFactory` health monitoring in admin diagnostics.

---

## 📁 Repository Structure

```
interview-iq/
├── ai-service/                   # Python FastAPI Microservice
│   ├── models/schemas.py         # Pydantic request/response validation schemas
│   ├── routers/                  # Modular API endpoints
│   │   ├── evaluation_router.py  # Answer scoring & transcript fluency analysis
│   │   ├── question_router.py    # Adaptive interview question generation
│   │   ├── recommendation_router.py # Personalized study roadmap generator
│   │   └── resume_router.py      # PDF/DOCX parsing & 5D ATS scoring
│   ├── config.py                 # Gemini SDK & environment configuration
│   ├── main.py                   # FastAPI application entry & health checks
│   ├── requirements.txt          # Python dependency manifest
│   └── Dockerfile                # AI service container definition
├── backend/                      # Java Spring Boot Backend
│   ├── src/main/java/com/interviewiq/
│   │   ├── config/               # Security, CORS, Redis, WebSockets, Schedulers
│   │   ├── controller/           # REST API endpoints (Auth, Interview, Resume, Admin)
│   │   ├── dto/                  # Request & response data transfer objects
│   │   ├── entity/               # JPA entity mappings (User, Interview, Question, Feedback)
│   │   ├── repository/           # Spring Data JPA repositories
│   │   ├── security/             # JWT authentication filters & provider
│   │   └── service/              # Core business logic implementations
│   ├── src/main/resources/
│   │   ├── application.yml       # Parameterized application configuration
│   │   └── data.sql              # Initial system seed data
│   ├── pom.xml                   # Maven build configuration
│   └── Dockerfile                # Multi-stage JDK 21 build container
├── frontend/                     # React 19 Frontend SPA
│   ├── src/
│   │   ├── api/axios.js          # Axios client with JWT refresh interceptors
│   │   ├── components/layout/    # AppLayout, Navbar, Sidebar, ParticleBackground
│   │   ├── context/AuthContext.jsx # Global auth & permissions state
│   │   ├── pages/                # Redesigned Clean Porcelain Studio views
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── InterviewSessionPage.jsx  # Proctoring HUD + Waveform Visualizer
│   │   │   ├── InterviewResultsPage.jsx  # Score Dial + Evaluation Breakdown
│   │   │   ├── ResumeUploadPage.jsx      # ATS Dials + Keyword Inspector
│   │   │   ├── AnalyticsPage.jsx
│   │   │   └── ...
│   │   └── index.css             # Clean Porcelain design tokens & typography
│   ├── tailwind.config.js        # Extended design tokens & custom keyframes
│   ├── vite.config.js            # Vite bundler configuration
│   └── Dockerfile                # Multi-stage static Nginx container
├── nginx/                        # Gateway Configuration
│   └── nginx.conf                # Reverse proxy path-routing definitions
├── docker-compose.yml            # Complete multi-service orchestration
└── render.yaml                   # Infrastructure-as-Code for cloud deployment
```

---

## 🚀 Quick Start

### Prerequisites
- [Docker](https://docs.docker.com/get-docker/) (v24+) & [Docker Compose](https://docs.docker.com/compose/) (v2+)
- *Or for manual development*: Node.js 20+, Java 21 JDK, Python 3.12, Maven 3.9+, and MySQL 8.0.

---

### Option A: Complete Docker Compose Deployment (Recommended)

1. **Clone the repository**:
   ```bash
   git clone https://github.com/your-username/interview-iq.git
   cd interview-iq
   ```

2. **Configure your environment**:
   Copy the example environment file and customize as needed:
   ```bash
   cp .env.example .env
   ```

   Generate a secure 64-byte JWT secret and configure your Gemini API key:
   ```bash
   # Generate a 64-byte secret key (Linux / macOS / Git Bash)
   openssl rand -hex 64
   ```

   Update `.env`:
   ```env
   # Database & Infrastructure
   MYSQL_ROOT_PASSWORD=your_secure_db_password
   MYSQL_DATABASE=interviewiq
   SPRING_DATASOURCE_URL=jdbc:mysql://mysql:3306/interviewiq?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
   SPRING_DATASOURCE_USERNAME=root
   SPRING_DATASOURCE_PASSWORD=your_secure_db_password
   SPRING_REDIS_HOST=redis
   SPRING_REDIS_PORT=6379
   SPRING_REDIS_PASSWORD=
   SPRING_CACHE_TYPE=redis

   # AI Client & Secrets
   AI_SERVICE_URL=http://ai-service:8000
   APP_JWT_SECRET=your_generated_64_byte_hex_secret_here
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

3. **Start all services**:
   ```bash
   docker compose up --build
   ```

4. **Access the application**:
   - **Frontend Application**: [http://localhost](http://localhost) (or `http://localhost:80`)
   - **Spring Boot API**: `http://localhost:8080/api`
   - **AI Microservice**: `http://localhost:8000/docs`

---

### Option B: Local Development Setup (Step-by-Step)

#### 1. Start Database & Cache
Ensure MySQL is running on port `3306` with a database named `interviewiq`.

#### 2. Start the Python AI Microservice
```bash
cd ai-service
python -m venv venv

# Windows
.\venv\Scripts\activate
# macOS/Linux
source venv/bin/activate

pip install -r requirements.txt
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
*Health check:* Verify at [http://localhost:8000/health](http://localhost:8000/health).

#### 3. Start the Spring Boot Backend
```bash
cd backend
# Build and run with Maven
./mvnw spring-boot:run
# Windows
.\mvnw.cmd spring-boot:run
```
*Health check:* Verify at [http://localhost:8080/api/health](http://localhost:8080/api/health).

#### 4. Start the React Frontend
```bash
cd frontend
npm install
npm run dev
```
*Application URL:* Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 🔑 Initial Setup & Seed Roles

During initial development startup, sample role records (`ROLE_STUDENT`, `ROLE_MENTOR`, `ROLE_ADMIN`) and initial question banks are initialized via standard database seeders (`DataSeeder.java`).

> **Security Note**: In staging or production environments, seed credentials should be removed or immediately rotated through the administrative console.

---

## ⚙️ Configuration & Environment Variables

A full template is provided in [`.env.example`](file:///.env.example). Key parameters include:

| Variable | Description | Recommended Setting |
| :--- | :--- | :--- |
| `SPRING_DATASOURCE_URL` | JDBC connection string | Managed MySQL endpoint |
| `SPRING_DATASOURCE_USERNAME` | Database username | Secured database user |
| `SPRING_DATASOURCE_PASSWORD` | Database password | Strong database secret |
| `SPRING_REDIS_HOST` | Hostname for Redis 7 | `redis` or managed Redis instance |
| `SPRING_REDIS_PORT` | Port for Redis 7 | `6379` |
| `SPRING_REDIS_PASSWORD` | Redis password (optional in local Docker; required if ACL/auth enabled) | Strong Redis secret |
| `SPRING_CACHE_TYPE` | Cache provider (`redis` in prod, `simple` allowed explicitly in `dev`) | `redis` |
| `APP_JWT_BLACKLIST_ENABLED` | Enable Redis access-token blacklist checks | `true` |
| `APP_JWT_BLACKLIST_FAIL_CLOSED` | Reject protected requests with HTTP 503 when Redis blacklist lookup fails | `true` |
| `APP_RATE_LIMIT_ENABLED` | Enable Redis Lua distributed rate limiting | `true` |
| `APP_RATE_LIMIT_FAIL_CLOSED` | Return HTTP 503 on rate-limiter Redis failure | `true` |
| `APP_RATE_LIMIT_TRUST_FORWARDED_HEADERS` | Trust `X-Forwarded-For` / `X-Real-IP` only behind a trusted reverse proxy | `false` |
| `APP_CACHE_TTL_QUESTIONS` / `_CATEGORIES` / `_INSTITUTES` / `_DASHBOARD_STATS` | Override per-cache Redis TTLs | `30m` / `30m` / `15m` / `5m` |
| `AI_SERVICE_URL` | Target endpoint for Python AI service | Internal network address (e.g., `http://ai-service:8000`) |
| `APP_JWT_SECRET` | 512-bit hex secret key for signing JWT tokens | Randomly generated 64-byte hex string |
| `APP_CORS_ALLOWED_ORIGINS` | Comma-delimited list of permitted frontend origins | Exact production domain(s) |
| `GEMINI_API_KEY` | Google Gemini 2.0 Flash developer API key | Secure API key (falls back to local NLP heuristics if omitted) |
| `VITE_API_URL` | Base API target URL for frontend Axios calls | `/api` (behind reverse proxy) or explicit backend domain |

---

## 📡 API Endpoints Overview

### Authentication (`/api/auth`)
- `POST /register`: Register a new candidate or mentor account with verification.
- `POST /login`: Authenticate credentials and receive JWT access + refresh tokens.
- `POST /refresh`: Exchange refresh token for a newly minted access token.
- `POST /logout`: Revoke the SQL refresh token (if provided) and blacklist the active access token in Redis.
- `PUT /change-password`: Update credentials for authenticated user.

### Interviews & Simulation (`/api/interviews`)
- `POST /start`: Initialize an adaptive interview session with topic, difficulty, and question count.
- `POST /schedule`: Schedule an interview round for future calendar reminder.
- `GET /{id}`: Fetch interview metadata and question sequence.
- `GET /{id}/next-question`: Retrieve next unanswered question in sequence.
- `POST /{id}/submit-answer`: Submit candidate response; returns dimensional evaluation feedback.
- `POST /{id}/complete`: Conclude interview session and compute composite score.
- `GET /{id}/results`: Retrieve performance report, score dial, and question breakdown.
- `GET /history`: Fetch completed interview history for authenticated user.

### Resume Intelligence (`/api/resumes`)
- `POST /upload`: Multipart upload (PDF/DOCX) for extraction, ATS scoring, and feedback generation.
- `GET /history`: Fetch previously uploaded resume analyses.
- `GET /{id}`: Retrieve detailed breakdown of specific resume evaluation.

### Administration & Moderation (`/api/admin`)
- `GET /stats`: Retrieve system counts (total users, interviews conducted, resumes parsed).
- `GET /users`: List all platform users with roles, education, and security states.
- `POST /users`: Register an administrative, mentor, or student account.
- `POST /users/{id}/toggle-admin`: Modify user administrative privileges.
- `POST /users/{id}/ban`: Issue temporary suspension lockout.
- `POST /users/{id}/unban`: Lift suspension.
- `DELETE /users/{id}`: Delete a user account and associated audit data.
- `GET /violations`: Audit session integrity logs.

---

## 🚢 Production Deployment

### Cloud Deployment (Render / Railway / VPS)

1. **Deploy Managed Database**:
   - Create a MySQL instance (e.g., Aiven, PlanetScale, AWS RDS).
   - Create a Redis instance (e.g., Upstash, Redis Cloud).

2. **Deploy AI Microservice**:
   - Environment: Python 3.12.
   - Build Command: `pip install -r requirements.txt`.
   - Start Command: `python -m uvicorn main:app --host 0.0.0.0 --port $PORT`.
   - Environment Variable: `GEMINI_API_KEY=<your_key>`.

3. **Deploy Backend**:
   - Environment: Docker or Java 21 runtime.
   - Set environment variables pointing to your managed MySQL, Redis, and deployed AI service URL.
   - Set `APP_JWT_SECRET` and `APP_CORS_ALLOWED_ORIGINS` to match your deployed frontend domain.

4. **Deploy Frontend**:
   - Build Command: `npm install && npm run build`.
   - Output Directory: `dist`.
   - Environment Variable: `VITE_API_URL=https://your-backend-domain.com/api`.
   - Ensure SPA redirect rules are active (`/* -> /index.html`).

---

## 🧪 Verification & Testing

Verify build integrity across all three layers:

```bash
# 1. Frontend Production Build Check
cd frontend
npm run build
# Expected Output: Built in ~18s, dist/ bundle generated with 0 errors.

# 2. Backend Maven Compilation
cd ../backend
./mvnw clean package -DskipTests
# Expected Output: BUILD SUCCESS, target/interview-iq-backend-0.0.1-SNAPSHOT.jar generated.

# 3. AI Service Health Probe
curl http://localhost:8000/health
# Expected Output: {"status":"healthy","service":"interviewiq-ai"}
```

---

## 📄 License & Acknowledgments

This project is licensed under the **MIT License**.

- Built with [Google MediaPipe](https://developers.google.com/mediapipe) for browser-based vision computing.
- Powered by [Google Gemini](https://ai.google.dev/) Generative AI.
- Styled according to modern UI design guidelines using [Tailwind CSS](https://tailwindcss.com/).
