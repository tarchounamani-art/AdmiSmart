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
exports.Config = void 0;
const typeorm_1 = require("typeorm");
const User_1 = require("./User");
const Language_1 = require("../enums/Language");
const Level_1 = require("../enums/Level");
const TestCategory_1 = require("../enums/TestCategory");
const Program_1 = require("../enums/Program");
let Config = class Config {
    // ✅ Computed — not stored in DB
    get numberOfQuestions() {
        return Object.values(this.questionsPerLevel ?? {})
            .reduce((sum, n) => sum + n, 0);
    }
};
exports.Config = Config;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)("increment"),
    __metadata("design:type", Number)
], Config.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_1.User),
    __metadata("design:type", User_1.User)
], Config.prototype, "createdBy", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    __metadata("design:type", String)
], Config.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "enum", enum: Language_1.Language, enumName: "language_enum" }),
    __metadata("design:type", String)
], Config.prototype, "language", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "enum", enum: Level_1.Level, enumName: "level_enum", nullable: true }),
    __metadata("design:type", String)
], Config.prototype, "level", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "enum", enum: Program_1.Program, enumName: "program_enum", nullable: true }),
    __metadata("design:type", String)
], Config.prototype, "program", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    __metadata("design:type", Object)
], Config.prototype, "questionsPerLevel", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    __metadata("design:type", Object)
], Config.prototype, "questionsPerDifficulty", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    __metadata("design:type", Object)
], Config.prototype, "difficultyWeights", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    __metadata("design:type", Object)
], Config.prototype, "levelWeights", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    __metadata("design:type", Object)
], Config.prototype, "levelPercentageThresholds", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", Number)
], Config.prototype, "duration", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", Number)
], Config.prototype, "version", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "enum", enum: TestCategory_1.TestCategory, enumName: "test_category_enum" }),
    __metadata("design:type", String)
], Config.prototype, "testCategory", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: false }),
    __metadata("design:type", Boolean)
], Config.prototype, "isActive", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: "timestamp with time zone" }),
    __metadata("design:type", Date)
], Config.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: "timestamp with time zone" }),
    __metadata("design:type", Date)
], Config.prototype, "updatedAt", void 0);
exports.Config = Config = __decorate([
    (0, typeorm_1.Entity)(),
    (0, typeorm_1.Unique)(["testCategory", "language", "version"])
], Config);
