# InterviewIQ — Installation, Configuration & Setup Guide

This guide walks you through setting up and running the complete InterviewIQ platform for both local development and production environments.

---

## 1. System Prerequisites

Before getting started, ensure your system meets the following software requirements:

| Component | Minimum Version | Recommended Version | Verification Command |
| :--- | :--- | :--- | :--- |
| **Java JDK** | Java 17 | Java 17 or 21 LTS | `java -version` |
| **Node.js** | Node.js 18.x | Node.js 20.x LTS | `node -v` |
| **npm** | npm 9.x | npm 10.x | `npm -v` |
| **Python** | Python 3.10 | Python 3.12 | `python --version` |
| **Docker** *(Optional)* | Docker 24.x | Docker Desktop 4.x | `docker --version` |
| **Docker Compose** *(Optional)* | v2.20+ | Latest | `docker compose version` |

---

## 2. Quick-Start with Docker Compose (Recommended for Production / Staging)

The fastest way to spin up the entire multi-service stack (MySQL, Redis, Backend, AI Service, Frontend, and Nginx Gateway) is using Docker Compose.

```bash
# 1. Clone the repository and navigate into the project root
cd Interview-IQ-master

# 2. Copy the example environment file
cp .env.example .env

# 3. Build and launch all containers in detached mode
docker-compose up -d --build

# 4. Inspect container health
docker-compose ps
```

Once running, access the platform at:
- **Application Portal (Nginx)**: `http://localhost`
- **Frontend Dev Server (Direct)**: `http://localhost:5173`
- **Backend API (Direct)**: `http://localhost:8080/api`
- **AI Microservice Swagger Docs**: `http://localhost:8000/docs`

---

## 3. Manual Step-by-Step Local Development Setup

For active day-to-day development, running services directly on the host enables fast hot-reloading and direct debugger attachment.

### Step 3.1. AI Microservice Setup (FastAPI)

1. Open a terminal and navigate to `ai-service`:
   ```bash
   cd Interview-IQ-master/ai-service
   ```

2. Create and activate a Python virtual environment:
   ```bash
   # Windows (PowerShell)
   python -m venv venv
   .\venv\Scripts\Activate.ps1

   # Linux / macOS
   python3 -m venv venv
   source venv/bin/activate
   ```

3. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```

4. Configure environment variables (optional, for Gemini AI integration):
   ```bash
   # In ai-service/.env or system environment
   GEMINI_API_KEY=your_gemini_api_key_here
   ```
   *Note: If no API key is provided, the AI service automatically falls back to built-in deterministic heuristic algorithms for parsing, scoring, and evaluating.*

5. Launch the AI microservice with hot-reload:
   ```bash
   uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```
   Verify by visiting `http://localhost:8000/docs` in your browser.

---

### Step 3.2. Backend Service Setup (Spring Boot)

1. Open a new terminal and navigate to `backend`:
   ```bash
   cd Interview-IQ-master/backend
   ```

2. Choose your database configuration:
   - **Default Local In-Memory (H2)**: Zero configuration required! The backend uses `application-dev.properties` or standard in-memory database settings out of the box.
   - **Production (MySQL)**: Update `src/main/resources/application.properties` with your MySQL credentials:
     ```properties
     spring.datasource.url=jdbc:mysql://localhost:3306/interview_iq?createDatabaseIfNotExist=true&useSSL=false
     spring.datasource.username=root
     spring.datasource.password=rootpassword
     spring.jpa.hibernate.ddl-auto=update
     ```

3. Build and compile the backend:
   ```bash
   # Windows
   .\mvnw.cmd clean compile

   # Linux / macOS
   ./mvnw clean compile
   ```

4. Launch the Spring Boot application:
   ```bash
   # Windows
   .\mvnw.cmd spring-boot:run

   # Linux / macOS
   ./mvnw spring-boot:run
   ```
   The backend will start on `http://localhost:8080/api`.

---

### Step 3.3. Frontend Setup (React + Vite)

1. Open a new terminal and navigate to `frontend`:
   ```bash
   cd Interview-IQ-master/frontend
   ```

2. Install Node dependencies:
   ```bash
   npm install
   ```

3. Configure API base URL (if different from default):
   In `frontend/src/services/api.js`:
   ```javascript
   const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';
   ```

4. Launch the Vite development server:
   ```bash
   npm run dev
   ```
   The frontend will start with hot-module reloading on `http://localhost:5173`.

---

## 4. Database Initialization & Seed Data

When running against MySQL or initializing custom question banks, you can execute the pre-built schema and seed scripts located in the `database/` layer:

1. **Schema DDL**: Execute `database/schemas/schema.sql` to establish the 22 relational tables with foreign keys and indexes.
2. **Standard Seeds**: Execute `database/seeds/seed_data.sql` to populate default user roles (`ROLE_USER`, `ROLE_ADMIN`), interview categories, standard technology skills, admin system prompts, and interview templates.

Example via MySQL CLI:
```bash
mysql -u root -p interview_iq < database/schemas/schema.sql
mysql -u root -p interview_iq < database/seeds/seed_data.sql
```

---

## 5. Environment Variables Reference

| Variable | Target Service | Default | Description |
| :--- | :--- | :--- | :--- |
| `PORT` | Backend / AI | 8080 / 8000 | Port to bind service |
| `SPRING_PROFILES_ACTIVE` | Backend | `dev` | Active Spring profile (`dev` for H2, `prod` for MySQL) |
| `SPRING_DATASOURCE_URL` | Backend | `jdbc:h2:mem:interviewiq` | JDBC connection string |
| `JWT_SECRET` | Backend | *Internal Secret* | HMAC-SHA256 signing key (min 256 bits) |
| `JWT_EXPIRATION_MS` | Backend | `86400000` | Token lifetime (24 hours in milliseconds) |
| `AI_SERVICE_URL` | Backend | `http://localhost:8000` | Internal URL pointing to FastAPI microservice |
| `GEMINI_API_KEY` | AI Service | `""` | Google Gemini API key for generative intelligence |
| `VITE_API_URL` | Frontend | `http://localhost:8080/api` | Base REST endpoint for browser Axios client |

---

## 6. Verification & Smoke Test Checklist

Once all three services are running:

- [ ] **AI Service Health**: Visit `http://localhost:8000/docs` and confirm the Swagger UI renders all `/ai/*` endpoints.
- [ ] **Backend Health**: Execute `curl http://localhost:8080/api/questions` and verify a `200 OK` JSON response.
- [ ] **Frontend Loading**: Navigate to `http://localhost:5173` and verify the InterviewIQ landing page renders cleanly.
- [ ] **User Registration**: Register a new user account at `http://localhost:5173/register` and verify redirection to the Dashboard.
- [ ] **Resume Parsing**: Navigate to `/resume/upload`, drop a `.pdf` resume, and confirm ATS score calculation and polished content generation.
- [ ] **Mock Interview**: Start a practice interview, grant microphone/camera permissions, test speech transcription, submit an answer, and view the real-time AI evaluation score.

---

## 7. Common Troubleshooting & FAQs

### Q1: The AI service shows `GEMINI_API_KEY is not set`. Will it still work?
**Yes.** The AI service features built-in deterministic heuristic algorithms for parsing resumes, calculating ATS metrics, generating role-based questions, and evaluating answers. An API key is optional and only required if you wish to use remote Google Gemini LLM generation.

### Q2: Port 8080 or 8000 is already in use.
- Identify the process using the port:
  - Windows: `netstat -ano | findstr :8080` then `taskkill /PID <PID> /F`
  - Linux/Mac: `lsof -i :8080` then `kill -9 <PID>`
- Alternatively, modify the port in `application.properties` (backend) or `--port 8001` (FastAPI).

### Q3: Browser speech-to-text does not work.
- Ensure you are using a modern browser supporting the Web Speech API (Google Chrome, Microsoft Edge, or Safari).
- Verify microphone permissions are granted in the browser address bar.

### Q4: Camera proctoring shows "Candidate not in frame" continuously.
- Check webcam illumination and ensure your face is well-lit and centered within the camera preview box.
