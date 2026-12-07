"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CriterionService = void 0;
const data_source_1 = require("../data-source");
const Criterion_1 = require("../entity/Criterion");
class CriterionService {
    async createCriterion(payload) {
        const criterionRepo = data_source_1.AppDataSource.getRepository(Criterion_1.Criterion);
        const criterion = criterionRepo.create(payload);
        return await criterionRepo.save(criterion);
    }
    async getAllCriteria() {
        const criterionRepo = data_source_1.AppDataSource.getRepository(Criterion_1.Criterion);
        return await criterionRepo.find({
            order: { name: "ASC" },
        });
    }
    async getCriterionById(id) {
        const criterionRepo = data_source_1.AppDataSource.getRepository(Criterion_1.Criterion);
        const criterion = await criterionRepo.findOne({
            where: { id },
            relations: ["programDimensionCriteria", "programDimensionCriteria.programDimension", "programDimensionCriteria.programDimension.program"],
        });
        if (!criterion) {
            throw new Error("Criterion not found");
        }
        return criterion;
    }
    async getCriterionByName(name) {
        const criterionRepo = data_source_1.AppDataSource.getRepository(Criterion_1.Criterion);
        const criterion = await criterionRepo.findOne({
            where: { name },
            relations: ["programDimensionCriteria", "programDimensionCriteria.programDimension", "programDimensionCriteria.programDimension.program"],
        });
        if (!criterion) {
            throw new Error("Criterion not found");
        }
        return criterion;
    }
    async getProgramDimensionsForCriterion(criterionId) {
        const criterionRepo = data_source_1.AppDataSource.getRepository(Criterion_1.Criterion);
        const criterion = await criterionRepo.findOne({
            where: { id: criterionId },
            relations: ["programDimensionCriteria", "programDimensionCriteria.programDimension", "programDimensionCriteria.programDimension.program"],
        });
        if (!criterion) {
            throw new Error("Criterion not found");
        }
        return criterion.programDimensionCriteria;
    }
    async updateCriterion(id, data) {
        const criterionRepo = data_source_1.AppDataSource.getRepository(Criterion_1.Criterion);
        const criterion = await criterionRepo.findOneBy({ id });
        if (!criterion) {
            throw new Error("Criterion not found");
        }
        criterionRepo.merge(criterion, data);
        return await criterionRepo.save(criterion);
    }
    async deleteCriterion(id) {
        const criterionRepo = data_source_1.AppDataSource.getRepository(Criterion_1.Criterion);
        const result = await criterionRepo.delete(id);
        if (!result.affected) {
            throw new Error("Criterion not found");
        }
        return { message: "Criterion deleted successfully" };
    }
}
exports.CriterionService = CriterionService;
