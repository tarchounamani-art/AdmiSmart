import { AppDataSource } from "../data-source";
import { Criterion } from "../entity/Criterion";

export class CriterionService {
    async createCriterion(payload: Partial<Criterion>) {
        const criterionRepo = AppDataSource.getRepository(Criterion);

        const criterion = criterionRepo.create(payload);
        return await criterionRepo.save(criterion);
    }

    async getAllCriteria() {
        const criterionRepo = AppDataSource.getRepository(Criterion);

        return await criterionRepo.find({
            order: { name: "ASC" },
        });
    }

    async getCriterionById(id: number) {
        const criterionRepo = AppDataSource.getRepository(Criterion);

        const criterion = await criterionRepo.findOne({
            where: { id },
            relations: ["programDimensionCriteria", "programDimensionCriteria.programDimension", "programDimensionCriteria.programDimension.program"],
        });

        if (!criterion) {
            throw new Error("Criterion not found");
        }

        return criterion;
    }

    async getCriterionByName(name: string) {
        const criterionRepo = AppDataSource.getRepository(Criterion);

        const criterion = await criterionRepo.findOne({
            where: { name },
            relations: ["programDimensionCriteria", "programDimensionCriteria.programDimension", "programDimensionCriteria.programDimension.program"],
        });

        if (!criterion) {
            throw new Error("Criterion not found");
        }

        return criterion;
    }

    async getProgramDimensionsForCriterion(criterionId: number) {
        const criterionRepo = AppDataSource.getRepository(Criterion);

        const criterion = await criterionRepo.findOne({
            where: { id: criterionId },
            relations: ["programDimensionCriteria", "programDimensionCriteria.programDimension", "programDimensionCriteria.programDimension.program"],
        });

        if (!criterion) {
            throw new Error("Criterion not found");
        }

        return criterion.programDimensionCriteria;
    }

    async updateCriterion(id: number, data: Partial<Criterion>) {
        const criterionRepo = AppDataSource.getRepository(Criterion);

        const criterion = await criterionRepo.findOneBy({ id });
        if (!criterion) {
            throw new Error("Criterion not found");
        }

        criterionRepo.merge(criterion, data);
        return await criterionRepo.save(criterion);
    }

    async deleteCriterion(id: number) {
        const criterionRepo = AppDataSource.getRepository(Criterion);
        const result = await criterionRepo.delete(id);
        if (!result.affected) {
            throw new Error("Criterion not found");
        }
        return { message: "Criterion deleted successfully" };
    }
}
