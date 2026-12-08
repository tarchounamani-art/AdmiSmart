"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Session = void 0;
exports.createInitialMainTestEvaluation = createInitialMainTestEvaluation;
const typeorm_1 = require("typeorm");
const Candidat_1 = require("./Candidat");
const Language_1 = require("../enums/Language");
const Level_1 = require("../enums/Level");
const Config_1 = require("./Config");
const ConfigMain_1 = require("./ConfigMain");
const SessionQuestion_1 = require("./SessionQuestion");
const TestCategory_1 = require("../enums/TestCategory");
const SessionStatus_1 = require("../enums/SessionStatus");
const MainTestEvaluationStatus_1 = require("../enums/MainTestEvaluationStatus");
function createInitialMainTestEvaluation() {
    return {
        evaluationStatus: MainTestEvaluationStatus_1.MainTestEvaluationStatus.PENDING,
        evaluatedAt: null,
        globalScore: null,
        questionCriteriaMappings: [],
        questionResults: [],
        criterionScores: [],
        dimensionScores: [],
        strengths: [],
        improvements: [],
        juryStatus: "PENDING",
        juryComment: null,
        juryScore: null,
    };
}
let Session = class Session {
    initializeMainTestEvaluation() {
        if (this.testCategory === TestCategory_1.TestCategory.MAIN_TEST) {
            this.mainTestEvaluation ?? (this.mainTestEvaluation = createInitialMainTestEvaluation());
            return;
        }
        this.mainTestEvaluation = null;
    }
};
exports.Session = Session;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], Session.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Candidat_1.Candidat, (c) => c.sessions, {
        nullable: false,
        onDelete: "CASCADE",
    }),
    __metadata("design:type", Candidat_1.Candidat)
], Session.prototype, "candidat", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => SessionQuestion_1.SessionQuestion, sq => sq.session, { cascade: true }),
    __metadata("design:type", Array)
], Session.prototype, "sessionQuestions", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "enum", enum: Language_1.Language, enumName: "language_enum", nullable: true }),
    __metadata("design:type", String)
], Session.prototype, "language", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "enum", enum: TestCategory_1.TestCategory, enumName: "test_category_enum" }),
    __metadata("design:type", String)
], Session.prototype, "testCategory", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Config_1.Config, { nullable: true, onDelete: "SET NULL" }),
    __metadata("design:type", Config_1.Config)
], Session.prototype, "config", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => ConfigMain_1.ConfigMain, { nullable: true, onDelete: "SET NULL" }),
    __metadata("design:type", ConfigMain_1.ConfigMain)
], Session.prototype, "configMain", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    __metadata("design:type", Object)
], Session.prototype, "programSnapshot", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    __metadata("design:type", Object)
], Session.prototype, "mainTestEvaluation", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], Session.prototype, "completed", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: "enum",
        enum: SessionStatus_1.SessionStatus,
        enumName: "session_status_enum",
        default: SessionStatus_1.SessionStatus.IN_PROGRESS,
    }),
    __metadata("design:type", String)
], Session.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "timestamp with time zone", nullable: true }),
    __metadata("design:type", Object)
], Session.prototype, "startedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "timestamp with time zone", nullable: true }),
    __metadata("design:type", Object)
], Session.prototype, "expiresAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "timestamp with time zone", nullable: true }),
    __metadata("design:type", Object)
], Session.prototype, "abandonedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "float", nullable: true }),
    __metadata("design:type", Object)
], Session.prototype, "CECRL_Score", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "enum", enum: Level_1.Level, enumName: "level_enum", nullable: true }),
    __metadata("design:type", Object)
], Session.prototype, "CECRL_LEVEL", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], Session.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], Session.prototype, "updatedAt", void 0);
__decorate([
    (0, typeorm_1.BeforeInsert)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], Session.prototype, "initializeMainTestEvaluation", null);
exports.Session = Session = __decorate([
    (0, typeorm_1.Entity)()
], Session);
