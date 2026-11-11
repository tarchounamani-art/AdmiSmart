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
exports.ProgramDimensionCriterion = void 0;
const typeorm_1 = require("typeorm");
const ProgramDimension_1 = require("./ProgramDimension");
const Criterion_1 = require("./Criterion");
let ProgramDimensionCriterion = class ProgramDimensionCriterion {
};
exports.ProgramDimensionCriterion = ProgramDimensionCriterion;
__decorate([
    (0, typeorm_1.PrimaryColumn)(),
    __metadata("design:type", Number)
], ProgramDimensionCriterion.prototype, "programId", void 0);
__decorate([
    (0, typeorm_1.PrimaryColumn)(),
    __metadata("design:type", Number)
], ProgramDimensionCriterion.prototype, "dimensionId", void 0);
__decorate([
    (0, typeorm_1.PrimaryColumn)(),
    __metadata("design:type", Number)
], ProgramDimensionCriterion.prototype, "criterionId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => ProgramDimension_1.ProgramDimension, (programDimension) => programDimension.criteria, {
        onDelete: "CASCADE",
    }),
    (0, typeorm_1.JoinColumn)([
        { name: "programId", referencedColumnName: "programId" },
        { name: "dimensionId", referencedColumnName: "dimensionId" },
    ]),
    __metadata("design:type", ProgramDimension_1.ProgramDimension)
], ProgramDimensionCriterion.prototype, "programDimension", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Criterion_1.Criterion, (criterion) => criterion.programDimensionCriteria, {
        onDelete: "CASCADE",
    }),
    (0, typeorm_1.JoinColumn)({ name: "criterionId" }),
    __metadata("design:type", Criterion_1.Criterion)
], ProgramDimensionCriterion.prototype, "criterion", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "float", default: 0 }),
    __metadata("design:type", Number)
], ProgramDimensionCriterion.prototype, "criteriaWeight", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: 0 }),
    __metadata("design:type", Number)
], ProgramDimensionCriterion.prototype, "order", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: true }),
    __metadata("design:type", Boolean)
], ProgramDimensionCriterion.prototype, "isActive", void 0);
exports.ProgramDimensionCriterion = ProgramDimensionCriterion = __decorate([
    (0, typeorm_1.Entity)()
], ProgramDimensionCriterion);
