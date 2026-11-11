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
exports.ProgramDimension = void 0;
const typeorm_1 = require("typeorm");
const Program_1 = require("./Program");
const Dimension_1 = require("./Dimension");
const ProgramDimensionCriterion_1 = require("./ProgramDimensionCriterion");
let ProgramDimension = class ProgramDimension {
};
exports.ProgramDimension = ProgramDimension;
__decorate([
    (0, typeorm_1.PrimaryColumn)(),
    __metadata("design:type", Number)
], ProgramDimension.prototype, "programId", void 0);
__decorate([
    (0, typeorm_1.PrimaryColumn)(),
    __metadata("design:type", Number)
], ProgramDimension.prototype, "dimensionId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Program_1.Program, (program) => program.programDimensions, { onDelete: "CASCADE" }),
    (0, typeorm_1.JoinColumn)({ name: "programId" }),
    __metadata("design:type", Program_1.Program)
], ProgramDimension.prototype, "program", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Dimension_1.Dimension, (dimension) => dimension.programDimensions, { onDelete: "CASCADE" }),
    (0, typeorm_1.JoinColumn)({ name: "dimensionId" }),
    __metadata("design:type", Dimension_1.Dimension)
], ProgramDimension.prototype, "dimension", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "float", default: 0 }),
    __metadata("design:type", Number)
], ProgramDimension.prototype, "dimensionWeight", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => ProgramDimensionCriterion_1.ProgramDimensionCriterion, (programDimensionCriterion) => programDimensionCriterion.programDimension),
    __metadata("design:type", Array)
], ProgramDimension.prototype, "criteria", void 0);
exports.ProgramDimension = ProgramDimension = __decorate([
    (0, typeorm_1.Entity)()
], ProgramDimension);
