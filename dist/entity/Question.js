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
exports.Question = void 0;
// src/entity/BankQuestion.ts
const typeorm_1 = require("typeorm");
const Level_1 = require("../enums/Level");
const QuestionType_1 = require("../enums/QuestionType");
const QuestionOption_1 = require("./QuestionOption");
const Language_1 = require("../enums/Language");
const TestCategory_1 = require("../enums/TestCategory");
const Program_1 = require("./Program");
let Question = class Question {
};
exports.Question = Question;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], Question.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", String)
], Question.prototype, "text", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "enum", enum: Language_1.Language, enumName: "language_enum" }),
    __metadata("design:type", String)
], Question.prototype, "language", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "enum", enum: Level_1.Level, enumName: "level_enum", nullable: true }),
    __metadata("design:type", Object)
], Question.prototype, "languageLevel", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "enum", enum: QuestionType_1.QuestionType, enumName: "question_type_enum" }),
    __metadata("design:type", String)
], Question.prototype, "questionType", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "enum", enum: TestCategory_1.TestCategory, enumName: "question_category_enum" }),
    __metadata("design:type", String)
], Question.prototype, "questionCategory", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Program_1.Program, { nullable: true, eager: true }),
    (0, typeorm_1.JoinColumn)({ name: "programId" }),
    __metadata("design:type", Program_1.Program)
], Question.prototype, "program", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => QuestionOption_1.QuestionOption, option => option.question, { cascade: true }),
    __metadata("design:type", Array)
], Question.prototype, "options", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "int", default: 1 }),
    __metadata("design:type", Number)
], Question.prototype, "difficulty", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: false }),
    __metadata("design:type", Boolean)
], Question.prototype, "isAiGenerated", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    __metadata("design:type", Object)
], Question.prototype, "expectation", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "int", nullable: true }),
    __metadata("design:type", Object)
], Question.prototype, "minLength", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "int", nullable: true }),
    __metadata("design:type", Object)
], Question.prototype, "maxLength", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    __metadata("design:type", Object)
], Question.prototype, "recordingMode", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "int", nullable: true }),
    __metadata("design:type", Object)
], Question.prototype, "minDurationSeconds", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "int", nullable: true }),
    __metadata("design:type", Object)
], Question.prototype, "maxDurationSeconds", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], Question.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], Question.prototype, "updatedAt", void 0);
exports.Question = Question = __decorate([
    (0, typeorm_1.Entity)()
], Question);
