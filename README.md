# ⚡ TaskFlow — Task & Booking Management with Approval Workflow

A full-stack web application built with **Spring Boot** (backend) and **Angular** (frontend) that enables teams to create, manage, and approve tasks with a role-based workflow.

---

## 🏗 Project Structure

```
taskflow-parent/                  ← Root Maven POM (multi-module)
├── backend/                      ← Spring Boot module
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/taskflow/
│       │   ├── TaskFlowApplication.java
│       │   ├── config/           ← SecurityConfig, DataInitializer, ExceptionHandler
│       │   ├── controller/       ← AuthController, TaskController, UserController, NotificationController
│       │   ├── dto/              ← TaskDto, AuthDto, DashboardDto
│       │   ├── entity/           ← User, Task, Notification
│       │   ├── repository/       ← JPA repositories
│       │   ├── security/         ← JWT utils, AuthTokenFilter, UserDetailsServiceImpl
│       │   └── service/          ← TaskService, AuthService, UserService, NotificationService
│       └── test/                 ← TaskServiceTest (unit tests)
└── frontend-angular/             ← Angular module
    ├── pom.xml                   ← Uses frontend-maven-plugin
    ├── angular.json
    ├── package.json
    └── src/app/
        ├── components/           ← login, dashboard, tasks, calendar, navbar
        ├── services/             ← auth, task, user
        ├── models/               ← TypeScript interfaces
        ├── guards/               ← authGuard, managerGuard
        └── interceptors/         ← JWT token interceptor
```

---

## 🚀 Quick Start

### Prerequisites

| Tool | Version |
|------|---------|
| Java | 17+ |
| Maven | 3.8+ |
| Node.js | 20+ |
| npm | 10+ |

---

### Option A — Run Everything Together (Maven)

```bash
# Clone and enter the project
git clone <repo-url>
cd taskflow

# Build both modules (downloads Node automatically via frontend-maven-plugin)
mvn clean install -DskipTests

# Run the backend (frontend is served as static files in production)
cd backend
mvn spring-boot:run
```

Visit: **http://localhost:8080**

---

### Option B — Run Backend & Frontend Separately (Development)

**Backend:**
```bash
cd backend
mvn spring-boot:run
# API available at http://localhost:8080
# H2 console at http://localhost:8080/h2-console  (JDBC URL: jdbc:h2:mem:taskflowdb)
```

**Frontend:**
```bash
cd frontend-angular
npm install
npm start
# App available at http://localhost:4200
# Proxies /api/* → http://localhost:8080
```

---

## 🔐 Demo Credentials

| Role    | Username   | Password     |
|---------|-----------|--------------|
| Admin   | `admin`   | `admin123`   |
| Manager | `manager1`| `manager123` |
| Manager | `manager2`| `manager123` |
| User    | `alice`   | `user123`    |
| User    | `bob`     | `user123`    |
| User    | `carol`   | `user123`    |

---

## 🗄 Database Configuration

By default the app uses **H2 in-memory** (zero config, perfect for demos).

**Switch to PostgreSQL:**
```properties
# application.properties
spring.datasource.url=jdbc:postgresql://localhost:5432/taskflowdb
spring.datasource.driver-class-name=org.postgresql.Driver
spring.datasource.username=postgres
spring.datasource.password=yourpassword
spring.jpa.database-platform=org.hibernate.dialect.PostgreSQLDialect
spring.jpa.hibernate.ddl-auto=update
```

**Switch to MySQL:**
```properties
spring.datasource.url=jdbc:mysql://localhost:3306/taskflowdb?useSSL=false&allowPublicKeyRetrieval=true
spring.datasource.driver-class-name=com.mysql.cj.jdbc.Driver
spring.datasource.username=root
spring.datasource.password=yourpassword
spring.jpa.database-platform=org.hibernate.dialect.MySQLDialect
spring.jpa.hibernate.ddl-auto=update
```

---

## 🌐 REST API Reference

All endpoints (except `/api/auth/**`) require `Authorization: Bearer <token>`.

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Login → returns JWT |
| POST | `/api/auth/register` | Register new user |

### Tasks

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/tasks` | All | List tasks (role-filtered) |
| POST | `/api/tasks` | All | Create task |
| GET | `/api/tasks/{id}` | All | Get task by ID |
| PUT | `/api/tasks/{id}` | Owner/Manager | Update task |
| DELETE | `/api/tasks/{id}` | Owner/Manager | Delete task |
| PUT | `/api/tasks/{id}/approve` | Manager/Admin | Approve or reject |
| GET | `/api/tasks/export/csv` | All | Export as CSV |
| GET | `/api/tasks/calendar?start=&end=` | All | Calendar range query |
| GET | `/api/tasks/dashboard/stats` | All | Summary counts |

#### Query Parameters for `GET /api/tasks`
- `status` — `PENDING`, `APPROVED`, `REJECTED`
- `sortBy` — `createdDate`, `scheduledDate`, `priority`, `title`
- `sortDir` — `asc`, `desc`

### Users
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users` | List all users |
| GET | `/api/users/me` | Current user profile |

### Notifications
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/notifications` | My notifications |
| GET | `/api/notifications/unread-count` | Unread badge count |
| PUT | `/api/notifications/mark-read` | Mark all as read |

---

## 🧪 Running Unit Tests

```bash
cd backend
mvn test
```

Tests cover `TaskService`:
- Task creation with and without an assigned user
- Manager/Admin approval and rejection
- Access-denial for regular users attempting approval
- Re-approval prevention (idempotency guard)
- Delete access control
- Dashboard stats (role-scoped counts)

---

## ⚙️ Environment / Configuration Summary

| Property | Default | Description |
|----------|---------|-------------|
| `server.port` | `8080` | Backend port |
| `app.jwt.secret` | (see properties) | Change in production! |
| `app.jwt.expiration` | `86400000` (24h) | Token TTL in ms |
| `app.cors.allowed-origins` | `http://localhost:4200` | Frontend origin(s) |
| `spring.h2.console.enabled` | `true` | Disable in production |

---

## 🔧 Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Spring Boot 3.2, Spring Security, Spring Data JPA |
| Auth | JWT (jjwt 0.11) |
| Database | H2 (dev) / PostgreSQL / MySQL |
| ORM | Hibernate via Spring Data JPA |
| CSV Export | OpenCSV 5.9 |
| Frontend | Angular 17 (Standalone Components) |
| Styling | Pure CSS (no UI framework dependency) |
| Build | Maven multi-module + frontend-maven-plugin |
| Tests | JUnit 5 + Mockito |
