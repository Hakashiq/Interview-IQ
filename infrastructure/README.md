# Infrastructure & Deployment Architecture

This directory organizes all containerization, reverse proxying, environment configurations, and cloud deployment manifests for **InterviewIQ**.

---

## 1. Directory Structure

```text
infrastructure/
├── docker/
│   └── docker-compose.yml       # Production multi-container composition
├── nginx/
│   └── nginx.conf               # Reverse proxy, SSL, and WebSocket routing config
├── deployment/
│   └── render.yaml              # PaaS Infrastructure-as-Code blueprint
└── README.md                    # Infrastructure guide & operational topology
```

---

## 2. Service Topology & Port Allocation

| Component | Technology | Internal Port | External Port | Role |
| :--- | :--- | :--- | :--- | :--- |
| **Nginx** | Nginx Alpine | `80` | `80` | Unified Gateway, SSL termination, Reverse Proxy |
| **Frontend** | React + Vite + Nginx | `80` | `5173` | UI delivery, Client routing, Speech APIs |
| **Backend** | Spring Boot 3.3.5 | `8080` | `8080` | Business Logic, JWT Auth, JPA Data, WebSockets |
| **AI Service** | FastAPI + PyMuPDF | `8000` | `8000` | Resume intelligence, Adaptive question & answer scoring |
| **Database** | MySQL 8.0 | `3306` | `3306` | Persistent Relational Store (or H2 in local dev) |
| **Cache** | Redis 7 Alpine | `6379` | `6379` | Fast key-value store for session state & query caching |

---

## 3. Network Architecture & Routing

```
                         [ Client Browser ]
                                 │
                     HTTP / HTTPS (Port 80/443)
                                 ▼
                         [ Nginx Reverse Proxy ]
                     ┌───────────┼───────────┐
                     │           │           │
           /         │      /api/│/ws/       │ /ai/
           ▼         │           ▼           ▼
   [ Frontend:5173 ] │   [ Backend:8080 ] [ AI Service:8000 ]
                     │           │                   ▲
                     │           ├───────────────────┘
                     │           │ (HTTP Internal)
                     │           ▼
                     │   ┌───────────────┐
                     └───┤  MySQL:3306   │
                         │  Redis:6379   │
                         └───────────────┘
```

---

## 4. Launching the Container Fleet

From the project root:
```bash
docker compose -f infrastructure/docker/docker-compose.yml up --build -d
```
Verify container health:
```bash
docker compose -f infrastructure/docker/docker-compose.yml ps
```
