"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppDataSource = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
dotenv_1.default.config({ path: path_1.default.resolve(__dirname, "../.env"), override: true });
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
const DimensionCriterion_1 = require("./entity/DimensionCriterion");
const Program_1 = require("./entity/Program");
const Dimension_1 = require("./entity/Dimension");
const ProgramDimension_1 = require("./entity/ProgramDimension");
const Criterion_1 = require("./entity/Criterion");
const ProgramDimensionCriterion_1 = require("./entity/ProgramDimensionCriterion");
const ConfigMain_1 = require("./entity/ConfigMain");
// Add other entities
exports.AppDataSource = new typeorm_1.DataSource({
    type: "postgres",
    host: process.env.DB_HOST || "localhost",
    port: parseInt(process.env.DB_PORT || "5432"),
    username: process.env.DB_USERNAME || "postgres",
    password: process.env.DB_PASSWORD || "1234",
    database: process.env.DB_NAME || "admismart_db",
    synchronize: process.env.DB_SYNCHRONIZE === "true" || process.env.NODE_ENV !== "production",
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
        Program_1.Program,
        Dimension_1.Dimension,
        ProgramDimension_1.ProgramDimension,
        Criterion_1.Criterion,
        ProgramDimensionCriterion_1.ProgramDimensionCriterion,
        DimensionCriterion_1.DimensionCriterion,
        ConfigMain_1.ConfigMain,
    ],
    // Schema changes for production go through migrations (npm run migration:run); synchronize is dev-only.
    migrations: [path_1.default.join(__dirname, "migrations", "*.{ts,js}")],
    subscribers: []
});
