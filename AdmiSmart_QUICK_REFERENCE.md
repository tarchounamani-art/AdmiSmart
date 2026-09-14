# AdmiSmart - Quick Reference Guide

## All Entities at a Glance

| Entity              | Primary Key    | Key Relationships                                       | Purpose                                       |
| ------------------- | -------------- | ------------------------------------------------------- | --------------------------------------------- |
| **User**            | userId (auto)  | →Role (M2O), →Candidat (1:1)                            | Authentication & user account                 |
| **Role**            | id (auto)      | ←User (1:M)                                             | Role definitions (CANDIDAT, ADMIN, EVALUATOR) |
| **Candidat**        | userId (FK/PK) | →User (1:1), →Session (1:M)                             | Candidate profile & test scores               |
| **Config**          | id (auto)      | ←User (M2O)                                             | Test configuration template                   |
| **Question**        | id (auto)      | →QuestionOption (1:M)                                   | Question bank entries                         |
| **QuestionOption**  | id (auto)      | ←Question (M2O)                                         | Multiple choice options                       |
| **Session**         | id (auto)      | →Candidat (M2O), →Config (M2O), →SessionQuestion (1:M)  | Active test instance                          |
| **SessionQuestion** | id (auto)      | →Session (M2O), →Question (M2O), →CandidateAnswer (1:M) | Test question with context                    |
| **CandidateAnswer** | id (auto)      | →SessionQuestion (M2O)                                  | Submitted answer                              |
| **EmailOtp**        | id (auto)      | None                                                    | OTP verification record                       |

**Legend:** M2O = Many-to-One, 1:M = One-to-Many, 1:1 = One-to-One, FK = Foreign Key

---

## All Services at a Glance

| Service               | Type      | Key Methods                                                             | Used By                       |
| --------------------- | --------- | ----------------------------------------------------------------------- | ----------------------------- |
| **UserService**       | Static    | createUser() createUser() registerUser() getUserByEmail() getUserByID() | AuthController UserController |
| **OtpService**        | Static    | generateOtp() saveOtp() verifyOtp()                                     | AuthController                |
| **ConfigService**     | Singleton | createConfig() getAllConfigs() getActiveConfig() setActive()            | ConfigController              |
| **TestService**       | Instance  | startTest() getQuestions() submitTest()                                 | TestController                |
| **EvaluationService** | Instance  | evaluate()                                                              | TestService                   |
| **AnswerService**     | Instance  | submitAnswer()                                                          | (Not used in main flow)       |

---

## All Controllers at a Glance

| Controller           | Type     | Key Endpoints                                         | Auth Required  |
| -------------------- | -------- | ----------------------------------------------------- | -------------- |
| **AuthController**   | Static   | register login logout me requestOtp verifyOtp         | No (except me) |
| **UserController**   | Static   | GET/POST/PUT users, GET users/:id, GET users/role/:id | Yes (some)     |
| **ConfigController** | Instance | POST createConfig                                     | Yes            |
| **RoleController**   | Static   | GET/POST/PUT roles                                    | Yes (some)     |
| **TestController**   | Instance | startTest getQuestions submit                         | Yes            |

---

## All Enums at a Glance

| Enum             | Values                                | Used In                                                |
| ---------------- | ------------------------------------- | ------------------------------------------------------ |
| **Language**     | EN, FR, AR                            | User, Question, Config, Session                        |
| **Level**        | A1, A2, B1, B2, C1, C2                | Candidat, Question, Config, Session, EvaluationService |
| **Program**      | info (Informatique), gc (Génie civil) | Question, Config                                       |
| **QuestionType** | QCM, QROC, WRITING, MEDIA, CONCEPTION | Question                                               |
| **TestCategory** | CECRL, MAIN_TEST                      | Question, Config, Session, TestController              |

---

## Middleware at a Glance

| Middleware                | Purpose                            | Input             | Output                  |
| ------------------------- | ---------------------------------- | ----------------- | ----------------------- |
| **authenticateJWT**       | Verify JWT from cookies            | req.cookies.token | req.user (TokenPayload) |
| **authorizeRoles(roles)** | Check if user role in allowed list | req.user.role     | next() or 403 error     |

---

## Entity Relationships Visualization

```
User
  ├─ has one Role (M2O)
  ├─ has many Configs created (1:M)
  └─ has one Candidat (1:1)
       └─ has many Sessions (1:M)
            ├─ belongs to one Config (M2O)
            └─ has many SessionQuestions (1:M)
                 ├─ belongs to one Question (M2O)
                 │    └─ has many QuestionOptions (1:M)
                 └─ has many CandidateAnswers (1:M)

Role
  └─ has many Users (1:M)

EmailOtp
  └─ Independent (no relations)
```

---

## Operation Workflows

### 1. User Registration

```
POST /auth/register
→ AuthController.register()
→ UserService.registerUser()
→ Create User with default CANDIDAT role
→ BeforeInsert hook: bcrypt.hash(password)
→ Save User to DB
→ Auto-create Candidat entity
→ Return user object
```

### 2. User Login

```
POST /auth/login
→ AuthController.login()
→ UserService.getUserByEmail(email, true) [with password]
→ bcrypt.compare(password, storedPassword)
→ AuthController.generateJwt(user)
→ Set httpOnly cookie with JWT
→ Return user + token
```

### 3. Test Execution

```
POST /test_CECRL/start
→ TestController.startTest()
→ TestService.startTest(candidatId, language, testCategory)
→ Find active Config for language + testCategory
→ Load questions by level per config.questionsPerLevel
→ Create Session in DB
→ Create SessionQuestions in DB (with shuffling)
→ Return SessionQuestion array

GET /test_CECRL/:sessionId/questions
→ TestController.getQuestions()
→ TestService.getQuestions()
→ Return SessionQuestions with Question + QuestionOptions

POST /test_CECRL/submit
→ TestController.submit()
→ TestService.submitTest()
→ Save CandidateAnswers batch
→ EvaluationService.evaluate() [scoring logic]
→ Update Session with results
→ Return levelPercentages + finalLevel
```

### 4. OTP Verification

```
POST /auth/request-otp
→ AuthController.requestOtp()
→ OtpService.generateOtp() [6-digit random]
→ OtpService.saveOtp(email, otp) [5-min expiry]
→ sendOtpEmail(email, otp) [Gmail SMTP]

POST /auth/verify-otp
→ AuthController.verifyOtp()
→ OtpService.verifyOtp()
→ Check EmailOtp expiry + verified flag
→ Mark record as verified
→ Return success
```

---

## Database Query Patterns

### User Operations

```typescript
// Get user with role
userRepo.findOne({ where: { userId }, relations: ["role"] });

// Get user by email with password
userRepo
  .createQueryBuilder("user")
  .addSelect("user.password")
  .leftJoinAndSelect("user.role", "role")
  .where("user.email = :email", { email })
  .getOne();
```

### Config Operations

```typescript
// Get active config
configRepo.findOne({
  where: { language, testCategory, isActive: true },
  relations: ["createdBy"],
});

// Unique constraint (testCategory, language, version)
```

### Test Operations

```typescript
// Get session questions in order
sessionQuestionRepo.find({
  where: { session: { id: sessionId } },
  relations: ["question", "question.options"],
  order: { order: "ASC" },
});

// Batch save answers
answerRepo.save(candidateAnswers);

// Transaction for consistency
AppDataSource.transaction(async (manager) => {
  // Create session + session questions atomically
});
```

---

## Error Handling Reference

| Scenario                | Status | Response                                |
| ----------------------- | ------ | --------------------------------------- |
| Missing required field  | 400    | { message: "... is required" }          |
| User not found          | 404    | { message: "User not found" }           |
| Invalid credentials     | 401    | { message: "Invalid password" }         |
| Unauthorized (no token) | 401    | { message: "Token required" }           |
| Invalid/expired JWT     | 403    | { message: "Invalid or expired token" } |
| Role not authorized     | 403    | { message: "Access denied" }            |
| Server error            | 500    | { message: error.message }              |

---

## Key Computed Properties

| Entity               | Property                   | Calculation                      |
| -------------------- | -------------------------- | -------------------------------- |
| **Config**           | numberOfQuestions (getter) | Sum of questionsPerLevel values  |
| **Session**          | N/A                        | -                                |
| **EvaluationResult** | globalPercentage           | (totalScore / maxScore) × 100    |
| **EvaluationResult** | levelPercentages           | Per-level (earned / max) × 100   |
| **EvaluationResult** | finalLevel                 | Highest level with % ≥ threshold |

---

## Type Definitions

### TokenPayload

```typescript
{
  userId: number;
  role: string;
  iat?: number;   // JWT issued at
  exp?: number;   // JWT expiry
}
```

### EvaluationInput

```typescript
{
  sessionQuestion: SessionQuestion;
  selectedOptionIds: number[];
}
```

### EvaluationResult

```typescript
{
  totalScore: number;
  maxScore: number;
  globalPercentage: number;
  levelScores: Record<Level, { earned; max }>;
  levelPercentages: Record<Level, number>;
  finalLevel: Level | null;
}
```

---

## Common Filtering & Sorting

```typescript
// Filter users by role
userRepo.find({
  where: { role: { id: roleId } },
  relations: ["role"],
});

// Get roles with users
roleRepo.find({ relations: ["users"] });

// Get roles with ordering
sessionQuestionRepo.find({
  order: { order: "ASC" }, // questions in session order
});

// Most recent OTP
otpRepo.findOne({
  where: { email, otp, verified: false },
  order: { createdAt: "DESC" },
});
```

---

## Service Dependencies Graph

```
AuthController
├─ UserService
├─ OtpService
└─ Mailer (utils)

UserController
└─ UserService

ConfigController
├─ UserService
└─ ConfigService
    └─ UserService

RoleController
└─ (direct DB access)

TestController
├─ TestService
│   ├─ EvaluationService
│   └─ (DB repos)
└─ UserService
```

---

## JWT Token Format

```
Header:  { alg: "HS256", typ: "JWT" }
Payload: { userId: number, role: string, iat: timestamp, exp: timestamp }
Secret:  process.env.JWT_SECRET (default: "default_secret")
Expiry:  1 hour
Storage: httpOnly cookie (secure: false for localhost)
```

---

## CEFR Scoring Rules

1. **Per Question Scoring:**
   - Identify correct and wrong options
   - Count correct selections: ratio = correctSelected / totalCorrect
   - Count wrong selections: penalty = wrongSelected / totalWrong
   - Score = max(0, ratio - penalty)
   - Weighted score = score × levelWeight

2. **Per Level Aggregation:**
   - Sum weighted scores for all questions of that level
   - Level% = (earned / max) × 100

3. **Final Level Determination:**
   - Iterate A1 → A2 → ... → C2
   - If level% ≥ threshold: set as finalLevel, continue
   - Else: stop and return previous finalLevel
   - Result: Highest level where candidate passes threshold

---

## Database Constraints Summary

| Entity          | Constraint | Details                                      |
| --------------- | ---------- | -------------------------------------------- |
| User            | Unique     | email, googleId                              |
| Config          | Unique     | (testCategory, language, version)            |
| Candidat        | OneToOne   | userId FK with cascade delete                |
| Session         | Cascade    | Delete session when candidat deleted         |
| SessionQuestion | Cascade    | Delete answers when session question deleted |

---

## Authentication Flow

```
1. Register → Create User + Candidat + Hash Password
2. Login → Verify Password → Generate JWT → Set Cookie
3. Request OTP → Generate + Save + Email OTP
4. Verify OTP → Check Expiry → Mark Verified
5. Logout → Clear JWT Cookie
6. Middleware → Extract JWT → Verify Signature → Attach to Request
```

---

## Files & Locations Reference

| Component         | File Location                          |
| ----------------- | -------------------------------------- |
| User Entity       | src/entity/User.ts                     |
| User Service      | src/services/userService.ts            |
| Auth Controller   | src/controllers/authController.ts      |
| Auth Routes       | src/routes/authRoutes.ts               |
| Auth Middleware   | src/middleware/authMiddleware.ts       |
| TestService       | src/services/Test/TestService.ts       |
| EvaluationService | src/services/Test/EvaluationService.ts |
| ConfigService     | src/services/ConfigService.ts          |
| OtpService        | src/services/otpService.ts             |
| Mailer            | src/utils/mailer.ts                    |
| Languages Enum    | src/enums/Language.ts                  |
| Levels Enum       | src/enums/Level.ts                     |
| DataSource        | src/data-source.ts                     |
| Server Entry      | src/server.ts                          |
