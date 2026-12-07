"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DimensionService = void 0;
const data_source_1 = require("../data-source");
const Dimension_1 = require("../entity/Dimension");
class DimensionService {
    async createDimension(payload) {
        const dimensionRepo = data_source_1.AppDataSource.getRepository(Dimension_1.Dimension);
        const dimension = dimensionRepo.create(payload);
        return await dimensionRepo.save(dimension);
    }
    async getAllDimensions() {
        const dimensionRepo = data_source_1.AppDataSource.getRepository(Dimension_1.Dimension);
        return await dimensionRepo.find({
            order: { name: "ASC" },
        });
    }
    async getDimensionById(id) {
        const dimensionRepo = data_source_1.AppDataSource.getRepository(Dimension_1.Dimension);
        const dimension = await dimensionRepo.findOne({
            where: { id },
            relations: ["programDimensions", "programDimensions.program"],
        });
        if (!dimension) {
            throw new Error("Dimension not found");
        }
        return dimension;
    }
    async getDimensionByName(name) {
        const dimensionRepo = data_source_1.AppDataSource.getRepository(Dimension_1.Dimension);
        const dimension = await dimensionRepo.findOne({
            where: { name },
            relations: ["programDimensions", "programDimensions.program"],
        });
        if (!dimension) {
            throw new Error("Dimension not found");
        }
        return dimension;
    }
    async getProgramsForDimension(dimensionId) {
        const dimensionRepo = data_source_1.AppDataSource.getRepository(Dimension_1.Dimension);
        const dimension = await dimensionRepo.findOne({
            where: { id: dimensionId },
            relations: ["programDimensions", "programDimensions.program"],
        });
        if (!dimension) {
            throw new Error("Dimension not found");
        }
        return dimension.programDimensions;
    }
    async updateDimension(id, data) {
        const dimensionRepo = data_source_1.AppDataSource.getRepository(Dimension_1.Dimension);
        const dimension = await dimensionRepo.findOneBy({ id });
        if (!dimension) {
            throw new Error("Dimension not found");
        }
        dimensionRepo.merge(dimension, data);
        return await dimensionRepo.save(dimension);
    }
    async deleteDimension(id) {
        const dimensionRepo = data_source_1.AppDataSource.getRepository(Dimension_1.Dimension);
        const result = await dimensionRepo.delete(id);
        if (!result.affected) {
            throw new Error("Dimension not found");
        }
        return { message: "Dimension deleted successfully" };
    }
}
exports.DimensionService = DimensionService;
