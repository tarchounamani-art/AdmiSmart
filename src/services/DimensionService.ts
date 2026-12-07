import { AppDataSource } from "../data-source";
import { Dimension } from "../entity/Dimension";

export class DimensionService {
    async createDimension(payload: Partial<Dimension>) {
        const dimensionRepo = AppDataSource.getRepository(Dimension);

        const dimension = dimensionRepo.create(payload);
        return await dimensionRepo.save(dimension);
    }

    async getAllDimensions() {
        const dimensionRepo = AppDataSource.getRepository(Dimension);

        return await dimensionRepo.find({
            order: { name: "ASC" },
        });
    }

    async getDimensionById(id: number) {
        const dimensionRepo = AppDataSource.getRepository(Dimension);

        const dimension = await dimensionRepo.findOne({
            where: { id },
            relations: ["programDimensions", "programDimensions.program"],
        });

        if (!dimension) {
            throw new Error("Dimension not found");
        }

        return dimension;
    }

    async getDimensionByName(name: string) {
        const dimensionRepo = AppDataSource.getRepository(Dimension);

        const dimension = await dimensionRepo.findOne({
            where: { name },
            relations: ["programDimensions", "programDimensions.program"],
        });

        if (!dimension) {
            throw new Error("Dimension not found");
        }

        return dimension;
    }

    async getProgramsForDimension(dimensionId: number) {
        const dimensionRepo = AppDataSource.getRepository(Dimension);

        const dimension = await dimensionRepo.findOne({
            where: { id: dimensionId },
            relations: ["programDimensions", "programDimensions.program"],
        });

        if (!dimension) {
            throw new Error("Dimension not found");
        }

        return dimension.programDimensions;
    }

    async updateDimension(id: number, data: Partial<Dimension>) {
        const dimensionRepo = AppDataSource.getRepository(Dimension);

        const dimension = await dimensionRepo.findOneBy({ id });
        if (!dimension) {
            throw new Error("Dimension not found");
        }

        dimensionRepo.merge(dimension, data);
        return await dimensionRepo.save(dimension);
    }

    async deleteDimension(id: number) {
        const dimensionRepo = AppDataSource.getRepository(Dimension);
        const result = await dimensionRepo.delete(id);
        if (!result.affected) {
            throw new Error("Dimension not found");
        }
        return { message: "Dimension deleted successfully" };
    }
}
