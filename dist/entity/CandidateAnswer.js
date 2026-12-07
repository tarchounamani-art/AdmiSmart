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
exports.CandidateAnswer = void 0;
const typeorm_1 = require("typeorm");
const SessionQuestion_1 = require("./SessionQuestion");
const MediaType_1 = require("../enums/MediaType");
const TranscriptionStatus_1 = require("../enums/TranscriptionStatus");
let CandidateAnswer = class CandidateAnswer {
};
exports.CandidateAnswer = CandidateAnswer;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)("increment"),
    __metadata("design:type", Number)
], CandidateAnswer.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => SessionQuestion_1.SessionQuestion, sq => sq.SessionAnswers, { onDelete: "CASCADE" }),
    __metadata("design:type", SessionQuestion_1.SessionQuestion)
], CandidateAnswer.prototype, "sessionQuestion", void 0);
__decorate([
    (0, typeorm_1.Column)("int", { array: true, nullable: false, default: () => "'{}'" }),
    __metadata("design:type", Array)
], CandidateAnswer.prototype, "selectedOptionIds", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    __metadata("design:type", String)
], CandidateAnswer.prototype, "textAnswer", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", nullable: true }),
    __metadata("design:type", Boolean)
], CandidateAnswer.prototype, "isCorrect", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    __metadata("design:type", Object)
], CandidateAnswer.prototype, "mediaUrl", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: "enum",
        enum: MediaType_1.MediaType,
        enumName: "candidate_answer_media_type_enum",
        nullable: true,
    }),
    __metadata("design:type", Object)
], CandidateAnswer.prototype, "mediaType", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    __metadata("design:type", Object)
], CandidateAnswer.prototype, "mimeType", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "float", nullable: true }),
    __metadata("design:type", Object)
], CandidateAnswer.prototype, "mediaDuration", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    __metadata("design:type", Object)
], CandidateAnswer.prototype, "transcription", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "float", nullable: true }),
    __metadata("design:type", Object)
], CandidateAnswer.prototype, "transcriptionPrecision", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    __metadata("design:type", Object)
], CandidateAnswer.prototype, "aiEvaluation", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: "enum",
        enum: TranscriptionStatus_1.TranscriptionStatus,
        enumName: "candidate_answer_transcription_status_enum",
        nullable: true,
    }),
    __metadata("design:type", Object)
], CandidateAnswer.prototype, "transcriptionStatus", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: "timestamp with time zone" }),
    __metadata("design:type", Date)
], CandidateAnswer.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: "timestamp with time zone" }),
    __metadata("design:type", Date)
], CandidateAnswer.prototype, "updatedAt", void 0);
exports.CandidateAnswer = CandidateAnswer = __decorate([
    (0, typeorm_1.Entity)()
], CandidateAnswer);
