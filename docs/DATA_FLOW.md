# InterviewIQ — End-to-End Data Flow & Sequence Traces

This document details how data flows across the client browser, edge reverse proxy, Spring Boot transactional backend, FastAPI AI microservice, and relational databases. Sequence diagrams illustrate key execution paths.

---

## 1. User Registration & JWT Authentication Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as Candidate Browser
    participant Nginx as Edge Gateway (Nginx)
    participant AuthCtrl as AuthController
    participant AuthSvc as AuthService
    participant UserRepo as UserRepository
    participant JWT as JwtTokenProvider
    participant DB as MySQL Database

    User->>Nginx: POST /api/auth/login {email, password}
    Nginx->>AuthCtrl: Forward /api/auth/login
    AuthCtrl->>AuthSvc: authenticateUser(loginRequest)
    AuthSvc->>UserRepo: findByEmail(email)
    UserRepo->>DB: SELECT * FROM users WHERE email = ?
    DB-->>UserRepo: User Record + BCrypt Hash
    UserRepo-->>AuthSvc: User Entity
    AuthSvc->>AuthSvc: PasswordEncoder.matches(raw, hashed)
    alt Password Invalid
        AuthSvc-->>AuthCtrl: Throw BadCredentialsException
        AuthCtrl-->>User: HTTP 401 Unauthorized
    else Password Valid
        AuthSvc->>JWT: generateToken(authentication)
        JWT-->>AuthSvc: Signed HMAC-SHA256 Token
        AuthSvc-->>AuthCtrl: AuthResponseDTO {token, userDetails}
        AuthCtrl-->>Nginx: HTTP 200 OK + JSON
        Nginx-->>User: HTTP 200 OK + JWT Token
        Note over User: Browser stores token in localStorage & AuthContext
    end
```

### Request & Response Payloads
- **Login Request**:
  ```json
  {
    "email": "user@example.com",
    "password": "SecurePassword123!"
  }
  ```
- **Login Response**:
  ```json
  {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "type": "Bearer",
    "id": 1,
    "username": "candidate_dev",
    "email": "user@example.com",
    "roles": ["ROLE_USER"]
  }
  ```

---

## 2. Resume Ingestion, Extraction & ATS Scoring Flow

```mermaid
sequenceDiagram
    autonumber
    actor Candidate as Candidate Browser
    participant ResumeCtrl as ResumeController
    participant ResumeSvc as ResumeService
    participant AIClient as AIServiceClient
    participant FastAPIRouter as FastAPI resume_router
    participant PDFParser as Document Text Extractor
    participant ATSScorer as Heuristic ATS Scorer
    participant DB as MySQL Database

    Candidate->>ResumeCtrl: POST /api/resumes/upload (Multipart PDF + Bearer JWT)
    Note over ResumeCtrl: JwtAuthenticationFilter validates token claims
    ResumeCtrl->>ResumeSvc: processResume(file, authenticatedUserId)
    ResumeSvc->>ResumeSvc: Store raw file to /uploads/resumes/
    ResumeSvc->>AIClient: parseAndScoreResume(fileBytes)
    AIClient->>FastAPIRouter: POST /ai/resume/parse (multipart/form-data)
    
    FastAPIRouter->>PDFParser: extract_text_from_file(file)
    Note over PDFParser: PyPDF2 / pdfplumber extracts layout-aware text
    PDFParser-->>FastAPIRouter: Raw Extracted Text
    
    FastAPIRouter->>ATSScorer: _parse_resume_heuristically(raw_text)
    Note over ATSScorer: Regex extraction of contact, skills, education, projects
    ATSScorer->>ATSScorer: Calculate ATS Score (0-100) & Section Completeness
    ATSScorer-->>FastAPIRouter: Structured Resume Dict
    
    FastAPIRouter-->>AIClient: JSON {contact, skills, experience, score, suggestions}
    AIClient-->>ResumeSvc: ResumeAnalysisDTO
    ResumeSvc->>DB: INSERT INTO resumes (user_id, raw_text, parsed_json, ats_score)
    DB-->>ResumeSvc: Persisted Resume Record (id: 42)
    ResumeSvc-->>ResumeCtrl: ResumeResponseDTO
    ResumeCtrl-->>Candidate: HTTP 201 Created + Analysis Result
```

---

## 3. Resume Polishing & Fact-Preserving Formatting Flow

```mermaid
sequenceDiagram
    autonumber
    actor Candidate as Candidate Browser
    participant ResumeCtrl as ResumeController
    participant ResumeSvc as ResumeService
    participant AIClient as AIServiceClient
    participant FastAPI as FastAPI resume_router
    participant Polisher as Resume Polisher Engine

    Candidate->>ResumeCtrl: POST /api/resumes/{id}/polish
    ResumeCtrl->>ResumeSvc: polishResume(resumeId, userId)
    ResumeSvc->>ResumeSvc: Verify ownership (userId == resume.userId)
    ResumeSvc->>AIClient: requestPolishedResume(rawText, parsedJson)
    AIClient->>FastAPI: POST /ai/resume/polish
    FastAPI->>Polisher: _generate_polished_resume_content(candidate_info)
    
    Note over Polisher: Extracts actual projects (InterviewIQ, RentTech, etc.)
    Note over Polisher: Preserves exact tech stacks, live links & metrics
    Note over Polisher: Formats high-impact ATS bullet points
    
    Polisher-->>FastAPI: Polished Markdown Text
    FastAPI-->>AIClient: JSON {polished_content: "# HAK ASHIQ M..."}
    AIClient-->>ResumeSvc: Polished String
    ResumeSvc->>ResumeSvc: Update Resume.polishedContent
    ResumeSvc-->>ResumeCtrl: Updated ResumeDTO
    ResumeCtrl-->>Candidate: HTTP 200 OK + Polished Markdown
```

---

## 4. Adaptive Interview Creation & Question Seeding Flow

```mermaid
sequenceDiagram
    autonumber
    actor Candidate as Candidate Browser
    participant InterCtrl as InterviewController
    participant InterSvc as InterviewService
    participant AIClient as AIServiceClient
    participant FastAPI as FastAPI question_router
    participant Gemini as Google Gemini / Heuristics
    participant DB as MySQL Database

    Candidate->>InterCtrl: POST /api/interviews/setup {category, difficulty, targetRole, resumeId}
    InterCtrl->>InterSvc: createInterview(setupRequest, userId)
    InterSvc->>DB: INSERT INTO interviews (status: PENDING)
    
    alt Resume provided
        InterSvc->>DB: SELECT * FROM resumes WHERE id = ?
        DB-->>InterSvc: Candidate Skills & Projects
    end
    
    InterSvc->>AIClient: generateQuestions(role, category, difficulty, candidateSkills)
    AIClient->>FastAPI: POST /ai/questions/generate
    FastAPI->>Gemini: Prompt: Generate 5 adaptive interview questions
    alt Gemini Available
        Gemini-->>FastAPI: 5 Tailored Questions with Sample Answers
    else Gemini Unavailable / Offline
        FastAPI->>FastAPI: Heuristic Fallback Question Catalog
        FastAPI-->>FastAPI: 5 Pre-compiled Role Questions
    end
    FastAPI-->>AIClient: List<QuestionPayload>
    AIClient-->>InterSvc: List<QuestionDTO>
    
    loop For each Question
        InterSvc->>DB: INSERT INTO interview_questions (interview_id, question_text, order_idx)
    end
    
    InterSvc->>DB: UPDATE interviews SET status = 'IN_PROGRESS'
    InterSvc-->>InterCtrl: InterviewSessionDTO
    InterCtrl-->>Candidate: HTTP 201 Created {interviewId, firstQuestion, totalQuestions}
```

---

## 5. Live Interview Answering & Real-Time AI Evaluation Flow

```mermaid
sequenceDiagram
    autonumber
    actor Candidate as Candidate
    participant STT as Web Speech API (Browser)
    participant UI as InterviewRoom (React)
    participant InterCtrl as InterviewController
    participant InterSvc as InterviewService
    participant EvalSvc as EvaluationService
    participant FastAPI as FastAPI evaluation_router
    participant DB as MySQL Database

    Candidate->>STT: Speaks Answer ("In my project, we used Redis...")
    STT-->>UI: Real-time Transcript Stream
    Candidate->>UI: Clicks "Submit Answer"
    UI->>InterCtrl: POST /api/interviews/{id}/questions/{qId}/answer {answerText}
    
    InterCtrl->>InterSvc: submitAnswer(interviewId, qId, answerText)
    InterSvc->>DB: UPDATE interview_questions SET user_answer = ?
    
    InterSvc->>EvalSvc: evaluateAnswer(questionText, answerText, category)
    EvalSvc->>FastAPI: POST /ai/evaluation/evaluate-answer
    
    Note over FastAPI: Analyzes technical accuracy, clarity, completeness, keyword match
    FastAPI-->>EvalSvc: JSON {accuracy: 85, clarity: 90, completeness: 80, keywords: 85, feedback, modelAnswer}
    
    EvalSvc->>DB: INSERT INTO answer_evaluations (...)
    DB-->>EvalSvc: Persisted Evaluation
    EvalSvc-->>InterSvc: EvaluationResultDTO
    
    InterSvc->>DB: SELECT next question OR finalize interview
    InterSvc-->>InterCtrl: AnswerSubmissionResponseDTO {evaluation, nextQuestion}
    InterCtrl-->>UI: HTTP 200 OK + Evaluation Summary
```

---

## 6. Client-Side Edge Proctoring & Violation Logging Flow

```mermaid
sequenceDiagram
    autonumber
    actor Candidate as Candidate
    participant Cam as Video Capture (Webcam)
    participant ProctorHook as useCameraProctoring (React)
    participant Toast as Notification Toast
    participant InterCtrl as InterviewController
    participant DB as MySQL Database

    Cam->>ProctorHook: Continuous MediaStream (30 fps)
    loop Every 1000ms (1 Hz Edge Sampling)
        ProctorHook->>ProctorHook: Draw Frame to Canvas -> Face Bounding Box
        alt No Face Detected (> 3s)
            ProctorHook->>Toast: Display Alert: "Candidate not in frame!"
            ProctorHook->>ProctorHook: Increment absentFaceCount++
        else Multiple Faces Detected
            ProctorHook->>Toast: Display Alert: "Multiple faces detected!"
            ProctorHook->>ProctorHook: Increment multipleFacesCount++
        end
    end
    
    Note over Candidate: Candidate switches browser tab
    ProctorHook->>ProctorHook: document.onvisibilitychange / window.onblur
    ProctorHook->>Toast: Display Alert: "Tab switch recorded!"
    ProctorHook->>ProctorHook: Increment tabSwitchCount++
    
    Candidate->>InterCtrl: POST /api/interviews/{id}/complete {proctoringFlags, infractionCount}
    InterCtrl->>DB: UPDATE interviews SET proctoring_score = (100 - penalties), status = 'COMPLETED'
    DB-->>InterCtrl: Updated Interview Record
    InterCtrl-->>Candidate: HTTP 200 OK (Final Scorecard includes Proctoring Report)
```

---

## 7. Performance Analytics & Progress Trajectory Flow

```mermaid
sequenceDiagram
    autonumber
    actor Candidate as Candidate Browser
    participant AnalyticsCtrl as AnalyticsController
    participant AnalyticsSvc as AnalyticsService
    participant DB as MySQL Database

    Candidate->>AnalyticsCtrl: GET /api/analytics/dashboard/{userId}
    AnalyticsCtrl->>AnalyticsSvc: getCandidateAnalytics(userId)
    
    par Query Interview Aggregates
        AnalyticsSvc->>DB: SELECT COUNT(*), AVG(total_score), AVG(proctoring_score) FROM interviews WHERE user_id = ?
    and Query Category Breakdown
        AnalyticsSvc->>DB: SELECT category, AVG(score) FROM interview_questions JOIN interviews ... GROUP BY category
    and Query Score History
        AnalyticsSvc->>DB: SELECT created_at, total_score FROM interviews WHERE user_id = ? ORDER BY created_at ASC
    end
    
    DB-->>AnalyticsSvc: Aggregated Result Sets
    AnalyticsSvc->>AnalyticsSvc: Synthesize Skill Radar, Strengths, Weaknesses
    AnalyticsSvc-->>AnalyticsCtrl: CandidateDashboardAnalyticsDTO
    AnalyticsCtrl-->>Candidate: HTTP 200 OK + Analytics JSON
```
