# Database Architecture & Entity-Relationship Model

This directory houses the declarative schema, database seed assets, and architectural documentation for **InterviewIQ**.

---

## 1. Database Overview

InterviewIQ utilizes a relational database architecture supporting **MySQL 8.0+** (production) and **H2 Database** in MySQL compatibility mode (local development).

### Key Characteristics:
- **Connection Pool**: Managed via **HikariCP** (`maximum-pool-size: 20`, `idle-timeout: 300000ms`, `connection-timeout: 20000ms`).
- **ORM Layer**: Spring Data JPA / Hibernate 6.5 with `open-in-view: false` to ensure transactional boundaries and prevent N+1 queries.
- **Auditing**: Automatic timestamp tracking with `@CreatedDate` and `@LastModifiedDate` via `AuditingEntityListener`.
- **Indexing Strategy**: Strategic single-column and composite indexes on high-throughput lookup paths (`email`, `user_id + status`, `interview_question_id`, `token`).

---

## 2. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    USERS ||--o{ USER_ROLES : has
    ROLES ||--o{ USER_ROLES : assigned_to
    USERS ||--o{ REFRESH_TOKENS : owns
    USERS ||--o{ RESUMES : uploads
    USERS ||--o{ STUDENT_SKILLS : possesses
    USERS ||--o{ INTERVIEWS : conducts
    USERS ||--o{ NOTIFICATIONS : receives
    USERS ||--o{ RECOMMENDATIONS : gets
    USERS ||--o{ USER_FEEDBACK : provides

    RESUMES ||--o{ RESUME_SKILLS : contains
    SKILLS ||--o{ RESUME_SKILLS : tagged_in
    SKILLS ||--o{ STUDENT_SKILLS : references
    SKILLS ||--o{ QUESTIONS : targets
    CATEGORIES ||--o{ QUESTIONS : categorizes

    INTERVIEWS ||--o{ INTERVIEW_QUESTIONS : includes
    QUESTIONS ||--o{ INTERVIEW_QUESTIONS : referenced_by
    INTERVIEW_QUESTIONS ||--|| ANSWERS : answered_by
    ANSWERS ||--|| FEEDBACK : evaluated_with

    USERS {
        bigint id PK
        string email UK
        string password
        string full_name
        boolean enabled
        datetime created_at
    }

    RESUMES {
        bigint id PK
        bigint user_id FK
        string file_name
        int resume_score
        int ats_score
        longtext final_resume_content
        json extracted_data
    }

    INTERVIEWS {
        bigint id PK
        bigint user_id FK
        string job_role
        string difficulty
        string status
        int overall_score
        json communication_analysis
    }

    INTERVIEW_QUESTIONS {
        bigint id PK
        bigint interview_id FK
        bigint question_id FK
        int sequence_order
        string status
    }

    ANSWERS {
        bigint id PK
        bigint interview_question_id FK
        text answer_text
        text transcript
        int time_taken_seconds
    }

    FEEDBACK {
        bigint id PK
        bigint answer_id FK
        int technical_accuracy
        int communication
        int completeness
        int overall_score
        text strengths
        text improvements
    }
```

---

## 3. Core Tables and Relationships

| Table | Responsibility | Key Relationships |
| :--- | :--- | :--- |
| `users` | Candidate & Administrator account records | Many-to-Many with `roles`, One-to-Many with `resumes`, `interviews` |
| `roles` | RBAC permission descriptors (`ROLE_USER`, `ROLE_ADMIN`) | Joined through `user_roles` |
| `resumes` | Candidate uploaded documents, text extraction, & ATS metrics | One-to-Many with `resume_skills`, Belongs to `user` |
| `skills` | Master catalog of technical frameworks, tools, and languages | Referenced across resumes, questions, and student skill profiles |
| `interviews` | Mock interview simulation sessions with score aggregates | Belongs to `user`, One-to-Many with `interview_questions` |
| `interview_questions`| Ordered sequence of questions assigned to an interview | Belongs to `interview` and `question`, One-to-One with `answer` |
| `answers` | Transcripts and candidate responses | Belongs to `interview_question`, One-to-One with `feedback` |
| `feedback` | Multi-dimensional AI evaluations and constructive suggestions | One-to-One with `answer` |
| `recommendations` | Personalized roadmaps and topic mastery suggestions | Belongs to `user` |
| `admin_prompts` | Versioned system prompt registry for AI generation/evaluation | Standalone governance table |

---

## 4. Migration & Schema Scripts

- **`database/schemas/schema.sql`**: Full declarative DDL schema.
- **`database/seeds/seed_data.sql`**: Baseline roles, standard skill taxonomies, default admin prompts, and system configs.
