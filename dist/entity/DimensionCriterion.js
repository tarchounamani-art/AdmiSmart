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
exports.DimensionCriterion = void 0;
const typeorm_1 = require("typeorm");
const ProgramDimension_1 = require("./ProgramDimension");
let DimensionCriterion = class DimensionCriterion {
};
exports.DimensionCriterion = DimensionCriterion;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)("increment"),
    __metadata("design:type", Number)
], DimensionCriterion.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => ProgramDimension_1.ProgramDimension, { nullable: true, eager: true }),
    (0, typeorm_1.JoinColumn)({ name: "programDimensionId" }),
    __metadata("design:type", ProgramDimension_1.ProgramDimension)
], DimensionCriterion.prototype, "programDimension", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", String)
], DimensionCriterion.prototype, "name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "float", default: 0 }),
    __metadata("design:type", Number)
], DimensionCriterion.prototype, "weight", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    __metadata("design:type", String)
], DimensionCriterion.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: true }),
    __metadata("design:type", Boolean)
], DimensionCriterion.prototype, "isActive", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: 0 }),
    __metadata("design:type", Number)
], DimensionCriterion.prototype, "order", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: "timestamp with time zone" }),
    __metadata("design:type", Date)
], DimensionCriterion.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: "timestamp with time zone" }),
    __metadata("design:type", Date)
], DimensionCriterion.prototype, "updatedAt", void 0);
exports.DimensionCriterion = DimensionCriterion = __decorate([
    (0, typeorm_1.Entity)()
], DimensionCriterion);
