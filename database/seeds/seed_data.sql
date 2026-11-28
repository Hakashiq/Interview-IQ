-- ==============================================================================
-- InterviewIQ Database Seed Data
-- ==============================================================================

-- 1. Seed Roles
INSERT INTO roles (id, name, description) VALUES
(1, 'ROLE_USER', 'Standard candidate and student user role'),
(2, 'ROLE_ADMIN', 'Platform administrator role with oversight and prompt controls')
ON DUPLICATE KEY UPDATE name=VALUES(name);

-- 2. Seed Question Categories
INSERT INTO categories (id, name, description) VALUES
(1, 'Backend Development', 'Core server-side logic, API design, multithreading, and frameworks'),
(2, 'Frontend Development', 'User interfaces, state management, web performance, and React'),
(3, 'Database & Caching', 'Relational modeling, indexing, transactions, NoSQL, and Redis caching'),
(4, 'DevOps & Cloud', 'Containerization, orchestration, CI/CD pipelines, and cloud services'),
(5, 'Data Structures & Algorithms', 'Arrays, linked lists, trees, graphs, dynamic programming, and complexity'),
(6, 'System Design', 'Scalability, microservices, load balancing, fault tolerance, and message brokers')
ON DUPLICATE KEY UPDATE name=VALUES(name);

-- 3. Seed Standard Skills Catalog
INSERT INTO skills (name, category) VALUES
('Java', 'Backend Development'),
('Python', 'Backend Development'),
('JavaScript', 'Frontend Development'),
('TypeScript', 'Frontend Development'),
('Spring Boot', 'Backend Development'),
('Spring Security', 'Backend Development'),
('Hibernate', 'Database & Caching'),
('React', 'Frontend Development'),
('FastAPI', 'Backend Development'),
('MySQL', 'Database & Caching'),
('PostgreSQL', 'Database & Caching'),
('Redis', 'Database & Caching'),
('Docker', 'DevOps & Cloud'),
('Kubernetes', 'DevOps & Cloud'),
('Git', 'DevOps & Cloud'),
('REST API', 'Backend Development'),
('Data Structures', 'Data Structures & Algorithms'),
('Algorithms', 'Data Structures & Algorithms'),
('System Design', 'System Design')
ON DUPLICATE KEY UPDATE category=VALUES(category);

-- 4. Seed System Configurations
INSERT INTO system_configs (config_key, config_value) VALUES
('MAX_ACTIVE_INTERVIEWS_PER_USER', '3'),
('MAX_DAILY_RESUME_PARSES', '10'),
('MIN_PASSING_SCORE', '70'),
('PROCTORING_TAB_SWITCH_TOLERANCE', '3'),
('DEFAULT_INTERVIEW_TIMER_MINUTES', '45')
ON DUPLICATE KEY UPDATE config_value=VALUES(config_value);

-- 5. Seed Default Admin Prompts
INSERT INTO admin_prompts (prompt_type, name, prompt_text, version, created_at) VALUES
('QUESTION_GENERATION', 'Default Question Generator', 'You are a senior technical interviewer. Generate adaptive questions based on candidate skills.', 1, CURRENT_TIMESTAMP),
('ANSWER_EVALUATION', 'Default Answer Evaluator', 'Evaluate candidate response for technical accuracy, completeness, communication, relevance, and confidence.', 1, CURRENT_TIMESTAMP),
('RESUME_SCORING', 'Default ATS Evaluator', 'Analyze candidate project depth, keyword frequency, metric quantification, and recruiter impact.', 1, CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE version=VALUES(version);

-- 6. Seed Interview Templates
INSERT INTO interview_templates (title, description, job_role, difficulty, question_count, created_at) VALUES
('Junior Java Backend Developer', 'Foundational Java, OOP principles, REST APIs, and basic SQL query construction.', 'Backend Developer', 'BEGINNER', 5, CURRENT_TIMESTAMP),
('Full-Stack Spring Boot & React Specialist', 'Enterprise full-stack assessment covering Spring Boot architecture, React hooks, JWT auth, and database caching.', 'Full-Stack Developer', 'INTERMEDIATE', 6, CURRENT_TIMESTAMP),
('Distributed Systems & Backend Architect', 'Advanced microservices design, high-concurrency scaling, database sharding, and latency optimization.', 'Senior Backend Engineer', 'ADVANCED', 7, CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE title=VALUES(title);
