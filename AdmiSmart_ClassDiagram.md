# AdmiSmart Project - Complete Class Architecture Reference

## OVERVIEW

AdmiSmart is a Test Management System with the following key modules:

- **Authentication & Authorization** - User registration, login, JWT-based auth
- **Test Management** - CECRL and Main tests with dynamic configuration
- **Question Bank** - Multiple question types with options
- **Test Sessions** - Manage candidate test sessions with scoring
- **Role-Based Access Control** - Admin, Evaluator, Candidat roles

---

## 1. ENTITY CLASSES (ORM Models)

### 1.1 User

**File:** `src/entity/User.ts`

| Property        | Type          | Notes                                |
| --------------- | ------------- | ------------------------------------ |
| `userId`        | number (PK)   | Auto-generated                       |
| `first_name`    | string        | Required                             |
| `last_name`     | string        | Required                             |
| `password`      | string        | Hashed with bcrypt, nullable for SSO |
| `email`         | string        | Unique, required                     |
| `phone`         | string        | Optional                             |
| `date_creation` | Date          | Auto-generated timestamp             |
| `googleId`      | string        | Optional, for Google OAuth           |
| `role`          | Role (FK)     | ManyToOne relationship, eager loaded |
| `candidat`      | Candidat (FK) | OneToOne optional relationship       |

**Methods:**

- `hashPassword()`: BeforeInsert hook to hash password with bcrypt

**Relationships:**

- **ManyToOne** → Role (default "CANDIDAT")
- **OneToOne** → Candidat (optional)

---

### 1.2 Role

**File:** `src/entity/Role.ts`

| Property | Type        | Notes                                                     |
| -------- | ----------- | --------------------------------------------------------- |
| `id`     | number (PK) | Auto-generated                                            |
| `name`   | string      | Unique role name (e.g., "CANDIDAT", "ADMIN", "EVALUATOR") |
| `users`  | User[]      | OneToMany relationship                                    |

**Relationships:**

- **OneToMany** → User

---

### 1.3 Candidat

**File:** `src/entity/Candidat.ts`

| Property | Type           | Notes               |
| -------- | -------------- | ------------------- |
| `userId` | number (PK/FK) | Foreign key to User |

**Profile Info:**
| Property | Type | Notes |
|----------|------|-------|
| `cvUrl` | string | URL to CV document |
| `educationLevel` | string | Education background |

**CECRL Test Scores:**
| Property | Type | Notes |
|----------|------|-------|
| `CECRL_EN_LEVEL` | Level enum | Final CEFR level (A1-C2) |
| `CECRL_EN_SCORE` | number | Percentage score |
| `CECRL_FR_LEVEL` | Level enum | French CEFR level |
| `CECRL_FR_SCORE` | number | Percentage score |

**Main Test Scores:**
| Property | Type | Notes |
|----------|------|-------|
| `AI_SCORE` | number | AI evaluation score |
| `JURY_SCORE` | number | Manual jury evaluation |
| `FINAL_SCORE` | number | Combined final score |

**Completion Flags:**
| Property | Type | Notes |
|----------|------|-------|
| `CECRL_EN_COMPLETED` | boolean | English CECRL test completed |
| `CECRL_FR_COMPLETED` | boolean | French CECRL test completed |
| `MAIN_TEST_COMPLETED` | boolean | Main test completed |

**Timestamps:**
| Property | Type | Notes |
|----------|------|-------|
| `CREATED_AT` | Date | Auto-generated |
| `UPDATED_AT` | Date | Auto-updated |

**Relationships:**

- **OneToOne** → User (cascade delete)
- **OneToMany** → Session

---

### 1.4 Config

**File:** `src/entity/Config.ts`

**Basic Information:**
| Property | Type | Notes |
|----------|------|-------|
| `id` | number (PK) | Auto-generated |
| `createdBy` | User (FK) | Admin who created config |
| `description` | string | Config description |
| `testCategory` | TestCategory enum | CECRL or MAIN_TEST |
| `language` | Language enum | EN, FR, AR |
| `level` | Level enum | Target level (A1-C2) |
| `program` | Program enum | Informatique, Génie civil |

**Question Configuration (CECRL):**
| Property | Type | Notes |
|----------|------|-------|
| `questionsPerLevel` | Record<Level, number> | E.g., {"A1": 5, "A2": 5, ...} |
| `levelWeights` | Record<Level, number> | Scoring weights per level |
| `levelPercentageThresholds` | Record<Level, number> | Pass threshold % per level |

**Question Configuration (MAIN_TEST):**
| Property | Type | Notes |
|----------|------|-------|
| `questionsPerDifficulty` | Record<string, number> | E.g., {"easy": 10, "hard": 5} |
| `difficultyWeights` | Record<string, number> | Scoring weights per difficulty |

**Test Settings:**
| Property | Type | Notes |
|----------|------|-------|
| `duration` | number | Time limit in minutes |
| `version` | number | Config version (for updates) |
| `isActive` | boolean | Only one config per language/category can be active |

**Timestamps:**
| Property | Type | Notes |
|----------|------|-------|
| `createdAt` | Date | Auto-generated |
| `updatedAt` | Date | Auto-updated |

**Computed Property:**

- `numberOfQuestions()`: Getter that sums questionsPerLevel values

**Relationship:**

- **ManyToOne** → User (createdBy)
- **Unique Constraint:** (testCategory, language, version)

---

### 1.5 Question

**File:** `src/entity/Question.ts`

| Property           | Type              | Notes                                 |
| ------------------ | ----------------- | ------------------------------------- |
| `id`               | number (PK)       | Auto-generated                        |
| `text`             | string            | Question content                      |
| `language`         | Language enum     | EN, FR, AR                            |
| `languageLevel`    | Level enum        | A1-C2 difficulty level                |
| `questionType`     | QuestionType enum | QCM, QROC, WRITING, MEDIA, CONCEPTION |
| `questionCategory` | TestCategory enum | CECRL or MAIN_TEST                    |
| `program`          | string            | Optional program filter               |
| `difficulty`       | number            | Numeric difficulty score              |
| `options`          | QuestionOption[]  | OneToMany relationship                |
| `createdAt`        | Date              | Auto-generated                        |
| `updatedAt`        | Date              | Auto-updated                          |

**Relationships:**

- **OneToMany** → QuestionOption (cascade)

---

### 1.6 QuestionOption

**File:** `src/entity/QuestionOption.ts`

| Property    | Type          | Notes                                              |
| ----------- | ------------- | -------------------------------------------------- |
| `id`        | number (PK)   | Auto-generated                                     |
| `text`      | string        | Option text content                                |
| `isCorrect` | boolean       | Correct answer indicator (not selected by default) |
| `question`  | Question (FK) | ManyToOne relationship                             |
| `createdAt` | Date          | Auto-generated                                     |
| `updatedAt` | Date          | Auto-updated                                       |

**Relationships:**

- **ManyToOne** → Question (cascade delete)

---

### 1.7 Session

**File:** `src/entity/Session.ts`

**Core Information:**
| Property | Type | Notes |
|----------|------|-------|
| `id` | number (PK) | Auto-generated |
| `candidat` | Candidat (FK) | ManyToOne required |
| `config` | Config (FK) | ManyToOne required |
| `language` | Language enum | EN, FR, AR |
| `sessionQuestions` | SessionQuestion[] | OneToMany relationship |

**Completion Status:**
| Property | Type | Notes |
|----------|------|-------|
| `completed` | boolean | Test submitted flag |
| `CECRL_Score` | number | Final percentage score |
| `CECRL_LEVEL` | Level enum | Final CEFR level (A1-C2) or null |

**Timestamps:**
| Property | Type | Notes |
|----------|------|-------|
| `createdAt` | Date | Test started |
| `updatedAt` | Date | Last modified |

**Relationships:**

- **ManyToOne** → Candidat (cascade delete)
- **ManyToOne** → Config
- **OneToMany** → SessionQuestion (cascade)

---

### 1.8 SessionQuestion

**File:** `src/entity/SessionQuestion.ts`

| Property         | Type              | Notes                     |
| ---------------- | ----------------- | ------------------------- |
| `id`             | number (PK)       | Auto-generated            |
| `sessionId`      | number (FK)       | Foreign key to Session    |
| `session`        | Session           | ManyToOne relationship    |
| `question`       | Question          | ManyToOne relationship    |
| `SessionAnswers` | CandidateAnswer[] | OneToMany relationship    |
| `order`          | number            | Question order in session |

**Relationships:**

- **ManyToOne** → Session (cascade delete)
- **ManyToOne** → Question (cascade delete)
- **OneToMany** → CandidateAnswer (cascade)

---

### 1.9 CandidateAnswer

**File:** `src/entity/CandidateAnswer.ts`

| Property            | Type                 | Notes                                      |
| ------------------- | -------------------- | ------------------------------------------ |
| `id`                | number (PK)          | Auto-generated                             |
| `sessionQuestion`   | SessionQuestion (FK) | ManyToOne relationship                     |
| `selectedOptionIds` | number[]             | Array of selected option IDs               |
| `textAnswer`        | string               | For QROC, WRITING, MEDIA, CONCEPTION types |
| `isCorrect`         | boolean              | Optional correctness flag                  |
| `createdAt`         | Date                 | Auto-generated                             |
| `updatedAt`         | Date                 | Auto-updated                               |

**Relationships:**

- **ManyToOne** → SessionQuestion (cascade delete)

---

### 1.10 EmailOtp

**File:** `src/entity/EmailOtp.ts`

| Property    | Type        | Notes                   |
| ----------- | ----------- | ----------------------- |
| `id`        | number (PK) | Auto-generated          |
| `email`     | string      | Recipient email         |
| `otp`       | string      | 6-digit OTP code        |
| `expiresAt` | Date        | Expiry time (5 minutes) |
| `verified`  | boolean     | Verification status     |
| `createdAt` | Date        | Auto-generated          |

---

## 2. ENUM CLASSES

### 2.1 Language

**File:** `src/enums/Language.ts`

```typescript
export enum Language {
  EN = "EN",
  FR = "FR",
  AR = "AR",
}
```

---

### 2.2 Level

**File:** `src/enums/Level.ts`

```typescript
export enum Level {
  A1 = "A1",
  A2 = "A2",
  B1 = "B1",
  B2 = "B2",
  C1 = "C1",
  C2 = "C2",
}
```

---

### 2.3 Program

**File:** `src/enums/Program.ts`

```typescript
export enum Program {
  info = "Informatique",
  gc = "Génie civil",
}
```

---

### 2.4 QuestionType

**File:** `src/enums/QuestionType.ts`

```typescript
export enum QuestionType {
  QCM = "QCM", // Multiple choice
  QROC = "QROC", // Short answer
  WRITING = "WRITING", // Essay
  MEDIA = "MEDIA", // Media-based
  CONCEPTION = "CONCEPTION", // Design/conception
}
```

---

### 2.5 TestCategory

**File:** `src/enums/TestCategory.ts`

```typescript
export enum TestCategory {
  CECRL = "CECRL",
  MAIN_TEST = "MAIN_TEST",
}
```

---

## 3. SERVICE CLASSES

### 3.1 UserService

**File:** `src/services/userService.ts`

**Type:** Static utility class

**Methods:**

| Method           | Signature                                             | Returns                 | Notes                                                          |
| ---------------- | ----------------------------------------------------- | ----------------------- | -------------------------------------------------------------- |
| `createUser`     | `(userData: Partial<User>, roleId?: number)`          | `Promise<User>`         | Creates user with role; creates Candidat if role is "CANDIDAT" |
| `registerUser`   | `(userData: Partial<User>, defaultRoleName?: string)` | `Promise<User>`         | Registration with default role lookup                          |
| `getUserByEmail` | `(email: string, includePassword?: boolean)`          | `Promise<User \| null>` | Finds user by email; includes password if requested            |
| `getUserByID`    | `(userId: number)`                                    | `Promise<User \| null>` | Finds user by ID with role loaded                              |

**Dependencies:**

- AppDataSource (TypeORM)
- User, Role, Candidat repositories

---

### 3.2 OtpService

**File:** `src/services/otpService.ts`

**Type:** Static utility class

**Methods:**

| Method        | Signature                      | Returns            | Notes                             |
| ------------- | ------------------------------ | ------------------ | --------------------------------- |
| `generateOtp` | `()`                           | `string`           | Generates 6-digit random OTP      |
| `saveOtp`     | `(email: string, otp: string)` | `Promise<void>`    | Saves OTP to DB with 5-min expiry |
| `verifyOtp`   | `(email: string, otp: string)` | `Promise<boolean>` | Verifies OTP; marks as verified   |

**Dependencies:**

- AppDataSource (TypeORM)
- EmailOtp repository

---

### 3.3 ConfigService

**File:** `src/services/ConfigService.ts`

**Type:** Instance-based class

**Constructor:** `constructor(private dataSource: DataSource)`

**Methods:**

| Method            | Signature                                       | Returns                   | Notes                                                                       |
| ----------------- | ----------------------------------------------- | ------------------------- | --------------------------------------------------------------------------- |
| `createConfig`    | `(createdBy: any, configData: Partial<Config>)` | `Promise<Config>`         | Creates config with validation; Different validation for CECRL vs MAIN_TEST |
| `getAllConfigs`   | `()`                                            | `Promise<Config[]>`       | Fetches all configs with creator                                            |
| `getActiveConfig` | `(lang: string, testCategory: TestCategory)`    | `Promise<Config \| null>` | Gets active config for language/category                                    |
| `setActive`       | `(configId: number, isActive: boolean)`         | `Promise<void>`           | Activates/deactivates config                                                |
| `parse` (private) | `(lang: string)`                                | `Language`                | Safe enum parsing                                                           |

**Dependencies:**

- AppDataSource
- UserService
- Config repository

**Singleton:** `export const configService = new ConfigService(AppDataSource);`

---

### 3.4 TestService

**File:** `src/services/Test/TestService.ts`

**Type:** Instance-based class

**Methods:**

| Method         | Signature                                                              | Returns                      | Notes                                            |
| -------------- | ---------------------------------------------------------------------- | ---------------------------- | ------------------------------------------------ |
| `startTest`    | `(candidatId: number, language: Language, testCategory: TestCategory)` | `Promise<Session>`           | Creates session, loads questions based on config |
| `getQuestions` | `(sessionId: number)`                                                  | `Promise<SessionQuestion[]>` | Gets session questions in order with options     |
| `submitTest`   | `(sessionId: number, answers: {questionId, selectedOptionIds}[])`      | `Promise<EvaluationResult>`  | Submits all answers, evaluates, updates session  |

**Key Logic:**

- For CECRL: Loads questions per level based on config
- Shuffles questions
- Calls EvaluationService for scoring
- Saves result to Session

**Dependencies:**

- AppDataSource
- Session, SessionQuestion, CandidateAnswer, Config, Question repositories
- EvaluationService

---

### 3.5 AnswerService

**File:** `src/services/Test/AnswerService.ts`

**Type:** Instance-based class

**Methods:**

| Method         | Signature                                                                  | Returns                       | Notes                                                 |
| -------------- | -------------------------------------------------------------------------- | ----------------------------- | ----------------------------------------------------- |
| `submitAnswer` | `(sessionQuestionId: number, selectedOptionIds?: number[], text?: string)` | `Promise<{success: boolean}>` | Saves single answer (not currently used in main flow) |

**Dependencies:**

- AppDataSource
- CandidateAnswer, SessionQuestion repositories

---

### 3.6 EvaluationService

**File:** `src/services/Test/EvaluationService.ts`

**Type:** Instance-based class

**Methods:**

| Method     | Signature                                      | Returns            | Notes                                  |
| ---------- | ---------------------------------------------- | ------------------ | -------------------------------------- |
| `evaluate` | `(answers: EvaluationInput[], config: Config)` | `EvaluationResult` | Calculates scores and final CEFR level |

**Scoring Algorithm:**

1. Groups answers by level
2. Calculates correct/wrong ratios per question
3. Applies penalty for wrong selections
4. Weights by config weights
5. Applies progressive validation (must pass A1 to get A2, etc.)
6. Returns final level at highest passing threshold

**EvaluationInput Type:**

```typescript
type EvaluationInput = {
  sessionQuestion: any;
  selectedOptionIds: number[];
};
```

**EvaluationResult Type:**

```typescript
{
  totalScore: number;
  maxScore: number;
  globalPercentage: number;
  levelScores: Record<string, { earned; max }>;
  levelPercentages: Record<string, number>;
  finalLevel: Level | null;
}
```

---

## 4. CONTROLLER CLASSES

### 4.1 AuthController

**File:** `src/controllers/authController.ts`

**Type:** Static method-based controller

**Methods:**

| Method        | Signature                                      | Notes                                           |
| ------------- | ---------------------------------------------- | ----------------------------------------------- |
| `generateJwt` | `(user: User): string`                         | Creates JWT with userId and role                |
| `register`    | `(req: Request, res: Response): Promise<void>` | Validates input, calls UserService.registerUser |
| `login`       | `(req: Request, res: Response): Promise<void>` | Compares password, generates JWT, sets cookie   |
| `logout`      | `(req: Request, res: Response): Promise<void>` | Clears token cookie                             |
| `me`          | `(req: any, res: any): Promise<void>`          | Returns authenticated user from req.user        |
| `requestOtp`  | `(req: Request, res: Response): Promise<void>` | Generates OTP, sends email                      |
| `verifyOtp`   | `(req: Request, res: Response): Promise<void>` | Verifies OTP from EmailOtp table                |

**Dependencies:**

- UserService
- OtpService
- sendOtpEmail (mailer)
- jsonwebtoken
- bcrypt

**JWT Config:**

- Secret: `process.env.JWT_SECRET` (default: "default_secret")
- Expiry: 1 hour
- Cookie: httpOnly, sameSite: "lax"

---

### 4.2 UserController

**File:** `src/controllers/UserController.ts`

**Type:** Static method-based controller

| Method              | Signature                       | Notes                        |
| ------------------- | ------------------------------- | ---------------------------- |
| `createUser`        | `(req: Request, res: Response)` | Creates user via UserService |
| `getUserById`       | `(req: Request, res: Response)` | Gets user by userId          |
| `updateUser`        | `(req: Request, res: Response)` | Updates user and/or role     |
| `getAllUsers`       | `(req: Request, res: Response)` | Returns all users            |
| `getAllUsersByRole` | `(req: Request, res: Response)` | Filters users by roleId      |

**Dependencies:**

- UserService
- User, Role repositories

---

### 4.3 ConfigController

**File:** `src/controllers/ConfigController.ts`

**Type:** Instance-based controller

| Method         | Signature                       | Notes                                   |
| -------------- | ------------------------------- | --------------------------------------- |
| `createConfig` | `(req: Request, res: Response)` | Authenticates user, calls ConfigService |

**Dependencies:**

- UserService
- configService (ConfigService singleton)
- Authentication required

---

### 4.4 RoleController

**File:** `src/controllers/RoleController.ts`

**Type:** Static method-based controller

| Method        | Signature                       | Notes                     |
| ------------- | ------------------------------- | ------------------------- |
| `createRole`  | `(req: Request, res: Response)` | Creates new role          |
| `getAllRoles` | `(req: Request, res: Response)` | Gets all roles with users |
| `updateRole`  | `(req: Request, res: Response)` | Updates role by ID        |

**Dependencies:**

- Role repository

---

### 4.5 TestController

**File:** `src/controllers/TestController.ts`

**Type:** Instance-based controller

**Methods:**

| Method         | Signature                       | Notes                                            |
| -------------- | ------------------------------- | ------------------------------------------------ |
| `startTest`    | `(req: Request, res: Response)` | Starts test session; validates language/category |
| `getQuestions` | `(req: Request, res: Response)` | Returns questions for session                    |
| `submit`       | `(req: Request, res: Response)` | Submits all answers at once                      |

**Dependencies:**

- TestService
- UserService
- Authentication required

---

## 5. MIDDLEWARE CLASSES

### 5.1 TokenPayload Type

**File:** `src/middleware/authMiddleware.ts`

```typescript
export type TokenPayload = JwtPayload & {
  userId: number;
  role: string;
};
```

Extended on Express Request:

```typescript
declare module "express-serve-static-core" {
  interface Request {
    user?: TokenPayload;
  }
}
```

### 5.2 authenticateJWT Middleware

**Signature:** `(req: Request, res: Response, next: NextFunction) => void`

**Process:**

1. Extracts token from cookies
2. Verifies JWT with secret
3. Attaches decoded user to `req.user`
4. Calls next() on success

**Returns:** 401 (no token), 403 (invalid/expired)

---

### 5.3 authorizeRoles Middleware

**Signature:** `(allowedRoles: string[]): Middleware`

**Factory function that returns middleware:**

1. Checks `req.user?.role`
2. Validates against allowedRoles array
3. Calls next() if authorized

**Returns:** 403 if role missing or not in allowed list

---

## 6. UTILITY CLASSES

### 6.1 Mailer

**File:** `src/utils/mailer.ts`

**Configuration:**

- Service: Gmail SMTP
- Auth: `process.env.SMTP_USER`, `process.env.SMTP_PASS`

**Functions:**

| Function       | Signature                                     | Notes                          |
| -------------- | --------------------------------------------- | ------------------------------ |
| `sendOtpEmail` | `(email: string, otp: string): Promise<void>` | Sends HTML email with OTP code |

---

## 7. DATA ACCESS STRUCTURE

### AppDataSource (TypeORM DataSource)

**File:** `src/data-source.ts`

**Repositories created from:**

```typescript
AppDataSource.getRepository(Entity);
```

**Used throughout services for:**

- Query building
- Transaction management
- Entity persistence

---

## 8. KEY ARCHITECTURAL PATTERNS

### Layered Architecture

```
Controllers (HTTP layer)
    └→ Services (Business logic)
         └→ Repositories (Data access)
              └→ Database
```

### Service Patterns

- **Static Utility:** UserService, OtpService (stateless)
- **Instance-based:** ConfigService, TestService (singleton or new instance)

### Dependency Injection

- Services injected into controllers
- DataSource injected into services

### Transaction Management

- TestService.startTest() uses `AppDataSource.transaction()`
- Ensures consistency when creating session + questions

### Error Handling

- Try-catch in controllers and services
- Status codes: 400 (bad request), 401 (auth), 403 (forbidden), 404 (not found), 500 (server error)

---

## 9. KEY WORKFLOWS

### Registration Flow

```
Register Request
  → AuthController.register()
  → UserService.registerUser()
  → Create User (with default CANDIDAT role)
  → Create Candidat profile (auto)
  → Hash password (BeforeInsert hook)
  → Return user
```

### Login Flow

```
Login Request
  → AuthController.login()
  → UserService.getUserByEmail() [with password]
  → Verify password with bcrypt.compare()
  → Generate JWT (userId + role)
  → Set httpOnly cookie
  → Return user
```

### Test Taking Flow

```
Start Test
  → TestController.startTest()
  → TestService.startTest()
  → Find Candidat
  → Load active Config
  → Create Session
  → Load questions by level from question bank
  → Shuffle questions
  → Create SessionQuestions with order

Get Questions
  → TestController.getQuestions()
  → TestService.getQuestions()
  → Return SessionQuestions with Question details + Options

Submit Test
  → TestController.submit()
  → TestService.submitTest()
  → Save all CandidateAnswers
  → EvaluationService.evaluate()
    - Calculate per-level scores
    - Apply progressive CEFR validation
    - Determine final level
  → Update Session with results
  → Return evaluation result
```

### OTP Flow

```
Request OTP
  → AuthController.requestOtp()
  → OtpService.generateOtp()
  → OtpService.saveOtp()
  → sendOtpEmail()

Verify OTP
  → AuthController.verifyOtp()
  → OtpService.verifyOtp()
  → Check expiry
  → Mark verified
```

---

## 10. SECURITY CONSIDERATIONS

1. **Password Hashing:** bcrypt (10 salt rounds)
2. **JWT:** 1-hour expiry, httpOnly cookies
3. **Role-Based Access Control:** authorizeRoles middleware
4. **SQL Injection Prevention:** TypeORM parameterized queries
5. **CORS:** Configured for localhost development

---

## 11. DATABASE CONSTRAINTS

- **User.email:** Unique
- **User.googleId:** Unique (nullable for traditional auth)
- **Config:** Unique(testCategory, language, version)
- **Candidat.userId:** OneToOne with cascade delete
- **Session.candidat:** Cascade delete on candidat removal
- **SessionQuestion.session:** Cascade delete on session removal

---

## 12. API ENDPOINTS STRUCTURE

```
POST   /AdmiSmart/auth/register
POST   /AdmiSmart/auth/login
POST   /AdmiSmart/auth/logout
GET    /AdmiSmart/auth/me
POST   /AdmiSmart/auth/request-otp
POST   /AdmiSmart/auth/verify-otp

GET    /AdmiSmart/users
POST   /AdmiSmart/users
GET    /AdmiSmart/users/:id
PUT    /AdmiSmart/users/:id
GET    /AdmiSmart/users/role/:id

GET    /AdmiSmart/roles
POST   /AdmiSmart/roles
PUT    /AdmiSmart/roles/:id

POST   /AdmiSmart/test_config
GET    /AdmiSmart/test_config

POST   /AdmiSmart/test_CECRL/start
GET    /AdmiSmart/test_CECRL/:sessionId/questions
POST   /AdmiSmart/test_CECRL/submit
```
