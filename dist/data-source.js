"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppDataSource = void 0;
require("reflect-metadata");
const typeorm_1 = require("typeorm");
const User_1 = require("./entity/User");
const Role_1 = require("./entity/Role");
const Candidat_1 = require("./entity/Candidat");
const QuestionOption_1 = require("./entity/QuestionOption");
const Question_1 = require("./entity/Question");
const Config_1 = require("./entity/Config");
const CandidateAnswer_1 = require("./entity/CandidateAnswer");
const SessionQuestion_1 = require("./entity/SessionQuestion");
const Session_1 = require("./entity/Session");
// Add other entities
exports.AppDataSource = new typeorm_1.DataSource({
    type: "postgres",
    host: process.env.DB_HOST || "localhost",
    port: parseInt(process.env.DB_PORT || "5432"),
    username: process.env.DB_USERNAME || "postgres",
    password: process.env.DB_PASSWORD || "1234",
    database: process.env.DB_NAME || "admismart_db",
    synchronize: true, // dev only, use migrations in prod
    logging: true,
    entities: [
        User_1.User,
        Role_1.Role,
        Candidat_1.Candidat,
        Session_1.Session,
        SessionQuestion_1.SessionQuestion,
        CandidateAnswer_1.CandidateAnswer,
        Config_1.Config,
        Question_1.Question,
        QuestionOption_1.QuestionOption,
    ],
    migrations: ["src/migrations/*.ts"],
});
