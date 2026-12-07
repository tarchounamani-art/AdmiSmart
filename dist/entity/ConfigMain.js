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
exports.ConfigMain = void 0;
const typeorm_1 = require("typeorm");
const User_1 = require("./User");
const MediaType_1 = require("../enums/MediaType");
const Language_1 = require("../enums/Language");
const Program_1 = require("./Program");
let ConfigMain = class ConfigMain {
};
exports.ConfigMain = ConfigMain;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)("increment"),
    __metadata("design:type", Number)
], ConfigMain.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    __metadata("design:type", String)
], ConfigMain.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    __metadata("design:type", Object)
], ConfigMain.prototype, "questionsPerType", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    __metadata("design:type", String)
], ConfigMain.prototype, "questionsPrompt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    __metadata("design:type", String)
], ConfigMain.prototype, "mediaQuestionPrompt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "enum", enum: Language_1.Language, enumName: "language_enum", nullable: true }),
    __metadata("design:type", String)
], ConfigMain.prototype, "language", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Program_1.Program, { nullable: true, eager: true }),
    (0, typeorm_1.JoinColumn)({ name: "programId" }),
    __metadata("design:type", Program_1.Program)
], ConfigMain.prototype, "program", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "varchar", default: MediaType_1.MediaType.VIDEO }),
    __metadata("design:type", String)
], ConfigMain.prototype, "mediaType", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "int", default: 10 }),
    __metadata("design:type", Number)
], ConfigMain.prototype, "minDurationSeconds", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "int", default: 120 }),
    __metadata("design:type", Number)
], ConfigMain.prototype, "maxDurationSeconds", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_1.User, { nullable: true, eager: true }),
    __metadata("design:type", User_1.User)
], ConfigMain.prototype, "createdBy", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: "timestamp with time zone" }),
    __metadata("design:type", Date)
], ConfigMain.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: "timestamp with time zone" }),
    __metadata("design:type", Date)
], ConfigMain.prototype, "updatedAt", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", Number)
], ConfigMain.prototype, "duration", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: 1 }),
    __metadata("design:type", Number)
], ConfigMain.prototype, "version", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: false }),
    __metadata("design:type", Boolean)
], ConfigMain.prototype, "isActive", void 0);
exports.ConfigMain = ConfigMain = __decorate([
    (0, typeorm_1.Entity)()
], ConfigMain);
