import dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.resolve(__dirname, "../.env"), override: true });

import "reflect-metadata";
import { DataSource } from "typeorm";
import { User } from "./entity/User";
import { Role } from "./entity/Role";
import { Candidat } from "./entity/Candidat";
import { QuestionOption } from "./entity/QuestionOption";
import { Question } from "./entity/Question";
import { Config } from "./entity/Config";
import { CandidateAnswer } from "./entity/CandidateAnswer";
import { SessionQuestion } from "./entity/SessionQuestion";
import { Session } from "./entity/Session";
import { DimensionCriterion } from "./entity/DimensionCriterion";
import { Program } from "./entity/Program";
import { Dimension } from "./entity/Dimension";
import { ProgramDimension } from "./entity/ProgramDimension";
import { Criterion } from "./entity/Criterion";
import { ProgramDimensionCriterion } from "./entity/ProgramDimensionCriterion";
import { ConfigMain } from "./entity/ConfigMain";
// Add other entities

export const AppDataSource = new DataSource({
  type: "postgres",
  host: process.env.DB_HOST || "localhost",
  port: parseInt(process.env.DB_PORT || "5432"),
  username: process.env.DB_USERNAME || "postgres",
  password: process.env.DB_PASSWORD || "1234",
  database: process.env.DB_NAME || "admismart_db",
  synchronize: process.env.DB_SYNCHRONIZE === "true" || process.env.NODE_ENV !== "production",
  logging: true,
  entities: [
    User,
    Role,
    Candidat,
    Session,
    SessionQuestion,
    CandidateAnswer,
    Config,
    Question,
    QuestionOption,
    Program,
    Dimension,
    ProgramDimension,
    Criterion,
    ProgramDimensionCriterion,
    DimensionCriterion,
    ConfigMain,
  ],
  // Schema changes for production go through migrations (npm run migration:run); synchronize is dev-only.
  migrations: [path.join(__dirname, "migrations", "*.{ts,js}")],
  subscribers: []
});

