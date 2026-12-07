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
exports.Candidat = void 0;
// src/entity/Candidat.ts
const typeorm_1 = require("typeorm");
const User_1 = require("./User");
const Level_1 = require("../enums/Level");
const Session_1 = require("./Session");
let Candidat = class Candidat {
};
exports.Candidat = Candidat;
__decorate([
    (0, typeorm_1.PrimaryColumn)(),
    __metadata("design:type", Number)
], Candidat.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.OneToOne)(() => User_1.User, (user) => user.candidat, {
        onDelete: "CASCADE",
    }),
    (0, typeorm_1.JoinColumn)({ name: "userId" }),
    __metadata("design:type", User_1.User)
], Candidat.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    __metadata("design:type", Object)
], Candidat.prototype, "interest", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", String)
], Candidat.prototype, "educationLevel", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "enum", enum: Level_1.Level, nullable: true, enumName: "level_enum" }),
    __metadata("design:type", Object)
], Candidat.prototype, "CECRL_EN_LEVEL", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "float", nullable: true }),
    __metadata("design:type", Number)
], Candidat.prototype, "CECRL_EN_SCORE", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "enum", enum: Level_1.Level, nullable: true, enumName: "level_enum" }),
    __metadata("design:type", Object)
], Candidat.prototype, "CECRL_FR_LEVEL", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "float", nullable: true }),
    __metadata("design:type", Number)
], Candidat.prototype, "CECRL_FR_SCORE", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "float", nullable: true }),
    __metadata("design:type", Number)
], Candidat.prototype, "AI_SCORE", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "float", nullable: true }),
    __metadata("design:type", Number)
], Candidat.prototype, "JURY_SCORE", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "float", nullable: true }),
    __metadata("design:type", Number)
], Candidat.prototype, "FINAL_SCORE", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: false }),
    __metadata("design:type", Boolean)
], Candidat.prototype, "CECRL_EN_COMPLETED", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: false }),
    __metadata("design:type", Boolean)
], Candidat.prototype, "CECRL_FR_COMPLETED", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: false }),
    __metadata("design:type", Boolean)
], Candidat.prototype, "MAIN_TEST_COMPLETED", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => Session_1.Session, s => s.candidat),
    __metadata("design:type", Array)
], Candidat.prototype, "sessions", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: "timestamp with time zone" }),
    __metadata("design:type", Date)
], Candidat.prototype, "CREATED_AT", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: "timestamp with time zone" }),
    __metadata("design:type", Date)
], Candidat.prototype, "UPDATED_AT", void 0);
exports.Candidat = Candidat = __decorate([
    (0, typeorm_1.Entity)()
], Candidat);
