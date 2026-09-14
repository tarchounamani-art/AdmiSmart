# AdmiSmart Project - Architecture Summary

## Project Overview

**AdmiSmart** is a comprehensive Test Management System built with:

- **Backend:** Node.js + Express + TypeScript + TypeORM
- **Frontend:** React + Vite + TypeScript
- **Database:** PostgreSQL
- **Authentication:** JWT + Google OAuth2
- **Deployment:** Docker-ready

The system manages language proficiency assessments (CECRL tests) and custom evaluations with role-based access control.

---

## Backend Project Structure

```
src/
├── entity/                    # TypeORM Entity Models (Database Schemas)
│   ├── User.ts               # User account with authentication
│   ├── Role.ts               # User roles (CANDIDAT, ADMIN, EVALUATOR)
│   ├── Candidat.ts           # Candidate profile with test scores
│   ├── Config.ts             # Test configuration template
│   ├── Question.ts           # Question bank
│   ├── QuestionOption.ts     # Multiple choice options
│   ├── Session.ts            # Active test session
│   ├── SessionQuestion.ts    # Questions in session
│   ├── CandidateAnswer.ts    # Submitted answers
│   ├── EmailOtp.ts           # OTP verification
│   └── passport.ts           # Passport OAuth2 strategy
│
├── enums/                     # TypeScript Enumerations
│   ├── Language.ts           # EN, FR, AR
│   ├── Level.ts              # A1-C2 CEFR levels
│   ├── Program.ts            # Program types
│   ├── QuestionType.ts       # QCM, QROC, WRITING, MEDIA, CONCEPTION
│   └── TestCategory.ts       # CECRL, MAIN_TEST
│
├── controllers/               # HTTP Request Handlers
│   ├── AuthController.ts     # Register, Login, OTP, OAuth
│   ├── UserController.ts     # User CRUD
│   ├── ConfigController.ts   # Test configuration
│   ├── RoleController.ts     # Role management
│   └── TestController.ts     # Test operations
│
├── services/                  # Business Logic
│   ├── userService.ts        # User operations
│   ├── otpService.ts         # OTP generation/verification
│   ├── ConfigService.ts      # Test config management
│   └── Test/
│       ├── TestService.ts    # Test session management
│       ├── AnswerService.ts  # Answer submission
│       └── EvaluationService.ts  # Scoring & CEFR level calculation
│
├── middleware/                # Express Middleware
│   ├── authMiddleware.ts     # JWT verification
│   └── roleMiddleware.ts     # Role-based authorization
│
├── routes/                    # HTTP Route Definitions
│   ├── authRoutes.ts
│   ├── userRoutes.ts
│   ├── ConfigRoutes.ts
│   ├── RoleRoutes.ts
│   └── testRoutes.ts
│
├── utils/                     # Utility Functions
│   └── mailer.ts             # Email/OTP sending
│
├── seed/                      # Database Seeding
│   └── EN_seedLanguageQuestions.ts  # Sample question data
│
├── data-source.ts            # TypeORM DataSource Configuration
├── server.ts                  # Express App Entry Point
└── testEnv.ts                # Test Environment Config
```

---

## Frontend Project Structure

```
AdmiSmart_client/
├── src/
│   ├── App.tsx               # Main application component
│   ├── main.tsx              # React entry point
│   │
│   ├── pages/                # Page Components
│   │   ├── Login.tsx         # Login page
│   │   ├── Register.tsx      # Registration page
│   │   ├── Privacy.tsx
│   │   ├── terms.tsx
│   │   ├── Unauthorized.tsx
│   │   └── dashboard/
│   │       ├── admin/
│   │       │   └── Admin_Dashboard.tsx
│   │       └── candidat/
│   │           └── Candidat_Dashboard.tsx
│   │
│   ├── components/           # Reusable Components
│   │   ├── LanguageSwitcher.tsx
│   │   └── PrivateRoute.tsx
│   │
│   ├── context/              # React Context (State Management)
│   │   └── AuthContext.tsx   # Authentication state
│   │
│   ├── services/             # API Client Services
│   │   ├── authService.ts    # Auth API calls
│   │   └── userService.ts    # User API calls
│   │
│   ├── hooks/                # Custom React Hooks
│   │
│   ├── guards/               # Route Protection
│   │   └── ProtectedRoute.tsx
│   │
│   ├── i18n/                 # Internationalization
│   │   ├── i18n.ts
│   │   └── locales/
│   │       ├── en/translation.json
│   │       └── fr/translation.json
│   │
│   ├── entities/             # TypeScript Interfaces
│   │   ├── User.ts
│   │   └── Role.ts
│   │
│   ├── common/               # Common Utilities
│   │   └── utils.ts
│   │
│   └── assets/               # Static assets
│
├── public/                   # Public static files
├── index.html                # Main HTML file
├── vite.config.ts           # Vite bundler config
├── tsconfig.json            # TypeScript config
└── eslint.config.js         # ESLint config
```

---

## Database Schema Summary

### Core Entities

| Entity            | Purpose                | Relations                                            |
| ----------------- | ---------------------- | ---------------------------------------------------- |
| `User`            | User account           | HasOne Role, HasOne Candidat                         |
| `Role`            | Role definition        | HasMany Users                                        |
| `Candidat`        | Candidate profile      | HasOne User, HasMany Sessions                        |
| `Config`          | Test blueprint         | CreatedBy User                                       |
| `Question`        | Question entry         | HasMany QuestionOptions                              |
| `QuestionOption`  | Multiple choice option | BelongsTo Question                                   |
| `Session`         | Active test            | BelongsTo Candidat, Config; HasMany SessionQuestions |
| `SessionQuestion` | Question in session    | BelongsTo Session, Question; HasMany Answers         |
| `CandidateAnswer` | Answer submission      | BelongsTo SessionQuestion                            |
| `EmailOtp`        | OTP record             | Independent                                          |

### Key Constraints

- User.email: UNIQUE
- Config (testCategory, language, version): UNIQUE
- Candidat.userId: UNIQUE (OneToOne)
- Cascade deletes: Candidat→User, Session→Candidat, SessionQuestion→Session

---

## Core Business Logic

### 1. User Authentication

- **Registration:** Email + password (bcrypt hashed) + auto-create Candidat
- **Login:** Email + password verification → JWT token
- **OAuth:** Google OAuth2 with Passport
- **OTP:** 6-digit codes with 5-minute expiry for verification

### 2. Test Configuration

- **Flexible Setup:** Different configs for CECRL vs MAIN_TEST
- **CECRL Config:** Questions per level, weights, thresholds
- **MAIN_TEST Config:** Questions per difficulty, weighted scoring
- **Activation Model:** Only one config active per language/category

### 3. Test Execution

1. **Start Test:**
   - Load active config
   - Query question bank by level/difficulty
   - Create session + session questions
   - Shuffle questions

2. **Submit Test:**
   - Save all answers atomically
   - Evaluate scoring per level
   - Apply penalties for wrong selections
   - Progressive CEFR validation (A1→A2→...→C2)
   - Return final level + percentage

### 4. Scoring Algorithm

```
For each question:
  - Calculate correct/wrong selections ratio
  - Apply wrong answer penalty (reduces score)
  - Multiply by level weight

For each level:
  - Sum weighted scores
  - Calculate percentage

Final Level:
  - Start at A1, progress if percentage ≥ threshold
  - Stop at first level below threshold
  - Return highest passing level
```

---

## API Endpoint Categories

### Authentication Routes

```
POST   /AdmiSmart/auth/register      → Register user
POST   /AdmiSmart/auth/login         → Login with JWT
POST   /AdmiSmart/auth/logout        → Logout
GET    /AdmiSmart/auth/me            → Get current user
POST   /AdmiSmart/auth/request-otp   → Request OTP
POST   /AdmiSmart/auth/verify-otp    → Verify OTP
GET    /AdmiSmart/auth/sso/google    → Google OAuth callback
```

### User Management

```
GET    /AdmiSmart/users              → List all users
POST   /AdmiSmart/users              → Create user
GET    /AdmiSmart/users/:id          → Get user by ID
PUT    /AdmiSmart/users/:id          → Update user
GET    /AdmiSmart/users/role/:id     → Get users by role
```

### Test Configuration

```
POST   /AdmiSmart/test_config        → Create config
GET    /AdmiSmart/test_config        → Get all configs
```

### Test Execution

```
POST   /AdmiSmart/test_CECRL/start           → Start test session
GET    /AdmiSmart/test_CECRL/:sessionId/questions → Get questions
POST   /AdmiSmart/test_CECRL/submit          → Submit answers
```

### Role Management

```
GET    /AdmiSmart/roles              → List roles
POST   /AdmiSmart/roles              → Create role
PUT    /AdmiSmart/roles/:id          → Update role
```

---

## Key Design Patterns

### 1. Service Layer Pattern

- **UserService:** Static utility methods for user operations
- **OtpService:** Static utility for OTP handling
- **ConfigService:** Singleton instance for config management
- **TestService:** Orchestrates entire test workflow
- **EvaluationService:** Encapsulates scoring logic

### 2. Repository Pattern (TypeORM)

- AppDataSource provides repositories for each entity
- Controllers/Services use repositories for data access
- Queries are type-safe and reusable

### 3. Middleware Stack

- Authentication: Verify JWT from cookies
- Authorization: Check role-based access
- Error handling: Catch exceptions, return appropriate status codes

### 4. Transaction Management

- `AppDataSource.transaction()` for atomic operations
- Used in TestService.startTest() for session creation
- Ensures consistency when creating related records

### 5. Enum Pattern

- Type-safe constants for languages, levels, question types
- Used for database enum columns
- Enables compile-time checking

---

## Security Features

1. **Password Hashing:** bcrypt with 10 salt rounds
2. **JWT Authentication:** 1-hour token expiry, httpOnly cookies
3. **Role-Based Access Control:** Middleware checks user roles
4. **SQL Injection Prevention:** TypeORM parameterized queries
5. **CORS Configuration:** Restricted to localhost (development)
6. **Google OAuth2:** Trusted third-party authentication

---

## Environment Variables

```
DATABASE_URL=postgresql://user:password@localhost:5432/admismart
JWT_SECRET=your_jwt_secret_key
SMTP_USER=your_gmail@gmail.com
SMTP_PASS=your_app_password
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
```

---

## Dependencies

### Backend

- **typeorm** - ORM
- **express** - Web framework
- **jsonwebtoken** - JWT
- **bcrypt** - Password hashing
- **nodemailer** - Email service
- **pg** - PostgreSQL driver
- **passport** - OAuth2
- **cookie-parser** - Cookie middleware
- **cors** - CORS middleware
- **dotenv** - Environment variables

### Frontend

- **react** - UI library
- **react-router-dom** - Routing
- **axios** - HTTP client
- **i18next** - Internationalization
- **vite** - Bundler

---

## Development Setup

### Backend

```bash
cd AdmiSmart
npm install
npm run dev  # or npm run build
```

### Frontend

```bash
cd AdmiSmart_client
npm install
npm run dev  # or npm run build
```

### Database

```bash
# Initialize TypeORM migrations
npm run migration:run
```

---

## Testing

Test file: `testRegister.js` (Node.js script for manual testing)

Example test workflows:

1. Register → Login → Get Current User
2. Start Test → Get Questions → Submit Answers
3. Create Config → Activate Config

---

## Future Enhancements

1. **Additional Test Categories:** Support for domain-specific assessments
2. **Admin Analytics:** Dashboard for test statistics
3. **Question Bank Advanced:** Difficulty levels, tags, categorization
4. **Manual Evaluation:** Jury review for essay/conception questions
5. **Mobile App:** React Native version for candidates
6. **Real-time Notifications:** WebSocket for test status updates

---

## Documentation Files Created

1. **AdmiSmart_ClassDiagram.md** - Comprehensive class reference
2. **Class Diagrams (Mermaid):**
   - Complete Class Diagram (entities, services, controllers)
   - Database Entity-Relationship Diagram
   - Layered Architecture Dependencies
   - Registration Flow Sequence
   - Test Start Flow Sequence
   - Test Submission & Evaluation Flow Sequence
