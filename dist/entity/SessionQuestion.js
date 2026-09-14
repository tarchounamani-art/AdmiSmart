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
exports.SessionQuestion = void 0;
const typeorm_1 = require("typeorm");
const Session_1 = require("./Session");
const Question_1 = require("./Question");
const CandidateAnswer_1 = require("./CandidateAnswer");
let SessionQuestion = class SessionQuestion {
};
exports.SessionQuestion = SessionQuestion;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], SessionQuestion.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", Number)
], SessionQuestion.prototype, "sessionId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Session_1.Session, session => session.sessionQuestions, { onDelete: "CASCADE" }),
    (0, typeorm_1.JoinColumn)({ name: "sessionId" }),
    __metadata("design:type", Session_1.Session)
], SessionQuestion.prototype, "session", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Question_1.Question, { onDelete: "CASCADE" }),
    __metadata("design:type", Question_1.Question)
], SessionQuestion.prototype, "question", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => CandidateAnswer_1.CandidateAnswer, answer => answer.sessionQuestion, { cascade: true }),
    __metadata("design:type", Array)
], SessionQuestion.prototype, "SessionAnswers", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "int" }),
    __metadata("design:type", Number)
], SessionQuestion.prototype, "order", void 0);
exports.SessionQuestion = SessionQuestion = __decorate([
    (0, typeorm_1.Entity)()
], SessionQuestion);
