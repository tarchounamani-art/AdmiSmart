import { Request, Response } from "express";
import { AppDataSource } from "../data-source";
import { DimensionCriterion } from "../entity/DimensionCriterion";

const dimensionCriterionRepo = AppDataSource.getRepository(DimensionCriterion);

export class RubricCriterionController {

    static createRubricCriterion = async (req: Request, res: Response) => {
        try {
            const criterion = dimensionCriterionRepo.create(req.body);
            const result = await dimensionCriterionRepo.save(criterion);
            res.json(result);
        } catch (err) {
            res.status(500).json(err);
        }
    };

    static getAllRubricCriteria = async (_req: Request, res: Response) => {
        try {
            const criteria = await dimensionCriterionRepo.find({
                order: {
                    programDimension: {
                        dimension: {
                            name: "ASC",
                        },
                    },
                    order: "ASC",
                },
            });
            res.json(criteria);
        } catch (err) {
            res.status(500).json(err);
        }
    };

    static getRubricCriterionById = async (req: Request, res: Response) => {
        try {
            const criterion = await dimensionCriterionRepo.findOneBy({ id: Number(req.params.id) });
            if (!criterion) return res.status(404).json({ message: "Rubric criterion not found" });
            res.json(criterion);
        } catch (err) {
            res.status(500).json(err);
        }
    };

    static getRubricCriterionByName = async (req: Request, res: Response) => {
        try {
            const { name } = req.query;
            if (!name || typeof name !== "string") {
                return res.status(400).json({ message: "Name query parameter is required" });
            }

            const criterion = await dimensionCriterionRepo.findOne({
                where: { name },
            });

            if (!criterion) return res.status(404).json({ message: "Rubric criterion not found" });
            res.json(criterion);
        } catch (err) {
            res.status(500).json(err);
        }
    };

    static updateRubricCriterion = async (req: Request, res: Response) => {
        try {
            const criterion = await dimensionCriterionRepo.findOneBy({ id: Number(req.params.id) });
            if (!criterion) return res.status(404).json({ message: "Rubric criterion not found" });

            dimensionCriterionRepo.merge(criterion, req.body);
            const result = await dimensionCriterionRepo.save(criterion);
            res.json(result);
        } catch (err) {
            res.status(500).json(err);
        }
    };

    static deleteRubricCriterion = async (req: Request, res: Response) => {
        try {
            const criterion = await dimensionCriterionRepo.findOneBy({ id: Number(req.params.id) });
            if (!criterion) return res.status(404).json({ message: "Rubric criterion not found" });

            await dimensionCriterionRepo.remove(criterion);
            res.json({ message: "Rubric criterion deleted" });
        } catch (err) {
            res.status(500).json(err);
        }
    };
}
