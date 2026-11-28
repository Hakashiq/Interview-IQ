# InterviewIQ — Modular Decomposition & Architecture Breakdown

This document provides an exhaustive, granular breakdown of the InterviewIQ platform into independent, decoupled functional modules. It documents the purpose, key components, inputs/outputs, dependencies, and communication patterns of each module.

---

## Modular Hierarchy Overview

```
Entire Platform (InterviewIQ)
│
├── 1. Authentication, Security & RBAC Module
├── 2. Resume Intelligence & ATS Scoring Module
├── 3. Interview Lifecycle & Orchestration Module
├── 4. Real-Time Audio & Speech Interaction Module
├── 5. Edge Proctoring & Anti-Cheat Module
├── 6. AI Evaluation & Feedback Engine Module
├── 7. Question Bank & Knowledge Catalog Module
├── 8. Analytics, Skill Diagnostics & Mentorship Module
└── 9. Administrative Governance & Control Plane Module
```

---

## 1. Authentication, Security & RBAC Module

### Purpose & Responsibilities
Provides enterprise-grade user identity management, credential encryption, stateless session token lifecycle, and role-based access control. Secures all protected REST and WebSocket APIs against unauthorized access.

### Important Files & Components
- **Backend**:
  - `com.interviewiq.security.JwtTokenProvider`: Generates, parses, and cryptographically validates HMAC-SHA256 JWT tokens.
  - `com.interviewiq.security.JwtAuthenticationFilter`: Per-request filter extracting Bearer tokens and configuring the Spring `SecurityContextHolder`.
  - `com.interviewiq.config.SecurityConfig`: Configures CORS policy, CSRF disabling, stateless session management, and endpoint URL permit/secure rules.
  - `com.interviewiq.controller.AuthController`: Handles `/api/auth/register`, `/api/auth/login`, and `/api/auth/me`.
  - `com.interviewiq.service.AuthService`: Orchestrates BCrypt password hashing, credential checks, and token generation.
  - `com.interviewiq.model.User`, `com.interviewiq.model.Role`: JPA entities representing user identity and role associations (`ROLE_USER`, `ROLE_ADMIN`).
- **Frontend**:
  - `src/context/AuthContext.jsx`: React context managing token persistence in `localStorage`, user profile caching, and automatic auth header injection.
  - `src/pages/Login.jsx`, `src/pages/Register.jsx`: Interactive authentication views with validation and error messaging.

### Inputs, Outputs & Communication
- **Inputs**: Registration payload (username, email, password, full name) or login credentials (email, password).
- **Outputs**: Signed JWT token, expiration timestamp, user profile summary with roles.
- **Communication**: Frontend sends credentials via HTTP POST; backend responds with JWT; client attaches token in `Authorization: Bearer <token>` for subsequent requests.

---

## 2. Resume Intelligence & ATS Scoring Module

### Purpose & Responsibilities
Ingests candidate resumes in multiple formats, extracts raw text, performs regex and semantic entity parsing (contact details, categorized skills, education, projects, certifications), calculates comprehensive ATS compatibility scores, and formats polished resume content using the candidate's verified project details.

### Important Files & Components
- **Backend**:
  - `com.interviewiq.controller.ResumeController`: Exposes `/api/resumes/upload`, `/api/resumes/{id}`, `/api/resumes/user/{userId}`.
  - `com.interviewiq.service.ResumeService`: Manages physical file storage, ownership checks, DB persistence, and proxying to the AI microservice.
  - `com.interviewiq.model.Resume`: Entity storing file metadata, extracted raw text, parsed JSON, ATS score, and polished markdown.
- **AI Microservice**:
  - `ai-service/routers/resume_router.py`: Handles `/ai/resume/parse`, `/ai/resume/score`, and `/ai/resume/polish`.
  - Text Extraction: Integrates `PyPDF2` and `pdfplumber` for robust PDF text extraction across multi-column layouts.
  - Section Parser: Employs boundary matching for `PROJECTS`, `EXPERIENCE`, `SKILLS`, `EDUCATION`, and `CERTIFICATIONS`.
  - ATS Scoring Engine: Algorithmic heuristic scoring evaluating contact completeness, section headers, skill breadth, and quantifiable impact metrics.
- **Frontend**:
  - `src/pages/ResumeUpload.jsx`: Drag-and-drop document upload interface with client-side format and size validation.
  - `src/pages/ResumeAnalysis.jsx`: Visual dashboard displaying ATS scores, category breakdowns, and improvement suggestions.
  - `src/pages/ResumePolish.jsx`: Side-by-side comparison studio for original versus polished ATS-optimized resume markdown.

### Inputs, Outputs & Communication
- **Inputs**: Multipart resume binary file (`.pdf`, `.docx`, `.txt`) and user context.
- **Outputs**: Parsed JSON object containing extracted contact, skills array, project list, ATS score (0-100), and polished markdown document.
- **Communication**: Frontend uploads file to Spring Boot backend (`/api/resumes/upload`), backend forwards file to FastAPI microservice (`/ai/resume/parse`), and persists parsed results into MySQL.

---

## 3. Interview Lifecycle & Orchestration Module

### Purpose & Responsibilities
Governs the state machine of an interview from creation, question sequencing, live answering, time enforcement, to final completion and score compilation.

### Important Files & Components
- **Backend**:
  - `com.interviewiq.controller.InterviewController`: Exposes endpoints to create, fetch, start, answer, and complete interviews (`/api/interviews/*`).
  - `com.interviewiq.service.InterviewService`: Implements state transitions (`PENDING` -> `IN_PROGRESS` -> `COMPLETED`), manages question ordering, and calculates cumulative performance.
  - `com.interviewiq.model.Interview`: Stores candidate reference, category, difficulty, duration, total score, and proctoring score.
  - `com.interviewiq.model.InterviewQuestion`: Maps each question in an interview to candidate answers, individual scores, and feedback.
  - `com.interviewiq.model.InterviewStatus`: State enum (`PENDING`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`).
- **Frontend**:
  - `src/pages/InterviewSetup.jsx`: Configuration wizard allowing candidates to pick domain, role, question count, and difficulty.
  - `src/pages/InterviewRoom.jsx`: Unified live interview room orchestrating webcam stream, timers, question voice playback, answer input, and real-time proctoring.
  - `src/pages/InterviewResults.jsx`: Post-interview comprehensive debriefing scorecard.

### Inputs, Outputs & Communication
- **Inputs**: Target role, category (Technical, Behavioral, System Design), difficulty (Junior, Mid, Senior), optional resume ID.
- **Outputs**: Structured interview session containing sequenced questions, answer logs, and timestamped events.
- **Communication**: Spring Boot coordinates with FastAPI (`/ai/questions/generate`) to seed questions, then returns session details to React.

---

## 4. Real-Time Audio & Speech Interaction Module

### Purpose & Responsibilities
Provides a conversational, hands-free interview simulation by converting spoken candidate responses into live text and vocalizing interview questions through natural speech synthesis.

### Important Files & Components
- **Frontend**:
  - `src/hooks/useSpeechRecognition.js`: Manages the browser's `SpeechRecognition` / `webkitSpeechRecognition` lifecycle, handling speech interim results, final transcript accumulation, and error recovery.
  - `src/hooks/useSpeechSynthesis.js`: Wraps `window.speechSynthesis` and `SpeechSynthesisUtterance`, selecting natural voices, regulating speech rate, pitch, and cancellation.
  - `src/components/interview/SpeechControls.jsx`: Visual microphone toggle with animated audio wave indicators showing speech activity.

### Inputs, Outputs & Communication
- **Inputs**: Real-time microphone audio input stream from candidate; text question prompts.
- **Outputs**: Real-time transcribed text string; synthesized audible question speech.
- **Communication**: Runs entirely client-side via native W3C Web Speech APIs; transcripts are bound directly to the answer form state.

---

## 5. Edge Proctoring & Anti-Cheat Module

### Purpose & Responsibilities
Monitors assessment integrity during interview sessions by detecting face presence, gaze deviations, absence from frame, multiple persons, window blur, tab switching, and clipboard shortcuts without transmitting high-bandwidth video to servers.

### Important Files & Components
- **Frontend**:
  - `src/hooks/useCameraProctoring.js`: Captures webcam video stream, periodically draws frames to a hidden HTML5 canvas, detects face bounds, and tracks window focus/blur and tab visibility change events.
  - `src/components/interview/ProctoringMonitor.jsx`: Compact live camera overlay widget displaying real-time integrity status badges and warning toasts upon infractions.
- **Backend**:
  - `com.interviewiq.model.Interview`: Persists proctoring flags count, integrity score (0-100), and infraction event logs upon interview completion.

### Inputs, Outputs & Communication
- **Inputs**: Browser `navigator.mediaDevices.getUserMedia` video stream; DOM `visibilitychange` and `blur` events.
- **Outputs**: Warning toasts to candidate; aggregated infraction count; integrity score deduction.
- **Communication**: Client collects infraction counters during the session and transmits the final integrity metrics to `/api/interviews/{id}/complete`.

---

## 6. AI Evaluation & Feedback Engine Module

### Purpose & Responsibilities
Analyzes candidate answers against interview questions, scoring responses across accuracy, clarity, completeness, and keyword relevance while providing constructive feedback and exemplary model answers.

### Important Files & Components
- **AI Microservice**:
  - `ai-service/routers/evaluation_router.py`: Handles `/ai/evaluation/evaluate-answer`.
  - Heuristic Evaluator: Computes word count sufficiency, technical keyword overlap, question keyword matching, and structural patterns (STAR format for behavioral questions).
  - Generative Evaluator: Integrates Google Gemini API (`gemini-1.5-flash` / `gemini-pro`) with carefully designed system prompts to evaluate conceptual nuance.
- **Backend**:
  - `com.interviewiq.service.EvaluationService`: Handles evaluation persistence, rating aggregations, and caching.
  - `com.interviewiq.model.AnswerEvaluation`: Entity storing breakdown scores, suggestions, and model answer text.

### Inputs, Outputs & Communication
- **Inputs**: Question text, category, difficulty, candidate answer text.
- **Outputs**: Overall score (0-100), accuracy score, clarity score, completeness score, keyword match percentage, strengths list, improvements list, and model answer.
- **Communication**: Spring Boot calls FastAPI via POST `/ai/evaluation/evaluate-answer`; evaluates synchronously or provides heuristic fallback if offline.

---

## 7. Question Bank & Knowledge Catalog Module

### Purpose & Responsibilities
Maintains an extensive repository of categorized technical, algorithmic, behavioral, and architectural questions with difficulty levels, tags, and suggested answers for self-paced practice.

### Important Files & Components
- **Backend**:
  - `com.interviewiq.controller.QuestionController`: Exposes `/api/questions`, `/api/questions/category/{categoryId}`, `/api/questions/search`.
  - `com.interviewiq.service.QuestionService`: Provides paginated queries, full-text keyword search, and category filtering.
  - `com.interviewiq.model.Question`, `com.interviewiq.model.Category`: JPA entities for questions and taxonomy.
- **Frontend**:
  - `src/pages/QuestionBank.jsx`: Searchable, filterable question directory with difficulty tags, company tags, and expand-to-reveal solution hints.

### Inputs, Outputs & Communication
- **Inputs**: Category ID, difficulty filter, search query, page number and size.
- **Outputs**: Paginated list of question DTOs with metadata and solutions.
- **Communication**: Standard REST GET requests from React frontend to Spring Boot backend.

---

## 8. Analytics, Skill Diagnostics & Mentorship Module

### Purpose & Responsibilities
Aggregates user interview history into meaningful progress visualizations, diagnoses recurring technical weaknesses, and connects candidates with industry mentors for 1-on-1 human coaching sessions.

### Important Files & Components
- **Backend**:
  - `com.interviewiq.controller.AnalyticsController`: Exposes `/api/analytics/dashboard/{userId}`, `/api/analytics/progress/{userId}`.
  - `com.interviewiq.service.AnalyticsService`: Computes average scores, interview count, category-wise proficiencies, and streak data.
  - `com.interviewiq.controller.MentorController`, `com.interviewiq.service.MentorService`: Manages mentor profiles, availability slots, and booking appointments.
  - `com.interviewiq.model.Mentor`, `com.interviewiq.model.MentorBooking`: Relational models for mentorship sessions.
- **Frontend**:
  - `src/pages/Dashboard.jsx`: Executive overview featuring score progression charts, recent interviews, and quick-action shortcuts.
  - `src/pages/Mentors.jsx`: Mentor marketplace with filtering by company, expertise, hourly rate, and booking modal.

### Inputs, Outputs & Communication
- **Inputs**: User ID, date ranges, mentor booking requests.
- **Outputs**: Aggregated analytical DTOs, chart data series, confirmed booking records.
- **Communication**: REST endpoints querying MySQL aggregate views and JPA projection queries.

---

## 9. Administrative Governance & Control Plane Module

### Purpose & Responsibilities
Provides authorized platform administrators with tools to manage users, configure global AI system prompts, curate interview role templates, and inspect security audit logs.

### Important Files & Components
- **Backend**:
  - `com.interviewiq.controller.AdminController`: Secured via `@PreAuthorize("hasRole('ADMIN')")`, exposing `/api/admin/*`.
  - `com.interviewiq.service.AdminService`: Handles administrative mutations, user status toggles, template creation, and system telemetry.
  - `com.interviewiq.model.AuditLog`: Records security-sensitive operations (logins, role changes, config edits).
  - `com.interviewiq.model.SystemConfig`: Key-value configuration store for runtime tunable parameters.
- **Frontend**:
  - `src/pages/AdminDashboard.jsx`: Administrative dashboard with user management table, prompt configuration editor, and audit log viewer.

### Inputs, Outputs & Communication
- **Inputs**: Admin JWT credentials, configuration parameters, role modification requests.
- **Outputs**: System telemetry data, user lists, audit records, updated configuration state.
- **Communication**: REST endpoints protected by Spring Security method security.
