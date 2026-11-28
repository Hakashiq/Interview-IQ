# InterviewIQ — Test Strategy & Test Suite Guide

This document outlines the testing architecture, test categorization, and execution instructions for the InterviewIQ platform.

---

## 1. Testing Pyramid & Strategy

The platform employs a multi-tiered testing strategy:

```
          /\
         /  \
        /E2E \       End-to-End Tests (tests/e2e/)
       /------\      - Automated user journey verification across all microservices
      /  Int.  \     Integration Tests (backend/src/test/ & tests/integration/)
     /----------\    - Service-to-database, JPA queries, Spring Security filters
    /    Unit    \   Unit Tests (backend/src/test/, ai-service tests, frontend tests)
   /--------------\  - Isolated business logic, JWT validation, heuristics, utility functions
```

---

## 2. Test Directory Layout

```text
tests/
├── README.md               # This testing guide
│
├── unit/                   # Unit test notes and fixtures
│
├── integration/            # Multi-service integration test configs
│
└── e2e/                    # End-to-end automated verification scripts
    └── test_full_workflow.py # Comprehensive workflow test executing against live microservices
```

---

## 3. Running Unit Tests

### 3.1. Backend Unit Tests (Spring Boot / JUnit 5)
Backend unit tests are located in `backend/src/test/java/com/interviewiq/`:
- `security/JwtTokenProviderTest.java`: Tests token generation, signature validation, expiration checking, and claim parsing.
- `service/ResumeServiceTest.java`: Tests resume retrieval, ownership verification, and fallback ATS scoring.

Execute via Maven wrapper:
```bash
cd backend
./mvnw test-compile
```

### 3.2. AI Service Unit & Heuristic Tests (FastAPI / pytest)
To verify the AI service heuristic parsers and evaluators:
```bash
cd ai-service
pytest
```

---

## 4. Running End-to-End (E2E) Tests

The automated E2E test script `tests/e2e/test_full_workflow.py` verifies the entire distributed system:
1. Verifies that the AI microservice is responsive on port 8000.
2. Validates the `/ai/questions/generate` endpoint for role-based questions.
3. Tests the `/ai/evaluation/evaluate-answer` endpoint with technical and behavioral answers.
4. Tests the `/ai/resume/score` endpoint with candidate text.
5. Verifies that the Backend API is responsive on port 8080.
6. Validates the question catalog endpoints `/api/questions`.

### Execution:
```bash
python tests/e2e/test_full_workflow.py
```
Expected output:
```
=============================================================
  InterviewIQ End-to-End System Verification Test
=============================================================
[PASS] AI Microservice Root & Docs Available
[PASS] Question Generation Service Responsive
[PASS] Answer Evaluation Service (Accuracy, Clarity, Feedback) Verified
[PASS] Resume Heuristic ATS Scorer Functional
[PASS] Backend API Gateway Accessible
[PASS] Public Question Catalog Functional
=============================================================
  ALL TESTS PASSED (6/6) - Platform Functional & Healthy
=============================================================
```
