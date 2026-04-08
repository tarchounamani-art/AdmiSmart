import "reflect-metadata";
import { DataSource } from "typeorm";
import { User } from "./entity/User";
import { Role } from "./entity/Role";
import { Candidat } from "./entity/Candidat";
import { QuestionOption } from "./entity/QuestionOption";
import { Question } from "./entity/Question";
import { TestLanguageConfig } from "./entity/TestLanguageConfig";
import { CandidateAnswer } from "./entity/CandidateAnswer";
import { SessionQuestion } from "./entity/SessionQuestion";
import { Session } from "./entity/Session";
// Add other entities

export const AppDataSource = new DataSource({
  type: "postgres",
  host: process.env.DB_HOST || "localhost",
  port: parseInt(process.env.DB_PORT || "5432"),
  username: process.env.DB_USERNAME || "postgres",
  password: process.env.DB_PASSWORD || "1234",
  database: process.env.DB_NAME || "admismart_db",
  synchronize: true, // dev only, use migrations in prod
  logging: true,
  entities: [
    User,
    Role, 
    Candidat ,
    Session,
    SessionQuestion,
    CandidateAnswer,
    TestLanguageConfig,
    Question,
    QuestionOption,
  ],
  migrations: ["src/migrations/*.ts"],
});

