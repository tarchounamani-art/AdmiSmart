import { Request, Response } from "express";
import { CriterionService } from "../services/CriterionService";

const service = new CriterionService();

export class CriterionController {
    async createCriterion(req: Request, res: Response) {
        try {
            const criterion = await service.createCriterion(req.body);
            res.status(201).json(criterion);
        } catch (err: any) {
            res.status(400).json({ error: err.message });
        }
    }

    async getAllCriteria(_req: Request, res: Response) {
        try {
            const criteria = await service.getAllCriteria();
            res.json(criteria);
        } catch (err: any) {
            res.status(400).json({ error: err.message });
        }
    }

    async getCriterionById(req: Request, res: Response) {
        try {
            const criterion = await service.getCriterionById(Number(req.params.id));
            res.json(criterion);
        } catch (err: any) {
            const status = err.message === "Criterion not found" ? 404 : 400;
            res.status(status).json({ error: err.message });
        }
    }

    async getCriterionByName(req: Request, res: Response) {
        try {
            const { name } = req.query;

            if (!name || typeof name !== "string") {
                return res.status(400).json({ error: "Name query parameter is required" });
            }

            const criterion = await service.getCriterionByName(name);
            res.json(criterion);
        } catch (err: any) {
            const status = err.message === "Criterion not found" ? 404 : 400;
            res.status(status).json({ error: err.message });
        }
    }

    async getProgramDimensionsForCriterion(req: Request, res: Response) {
        try {
            const programDimensions = await service.getProgramDimensionsForCriterion(Number(req.params.id));
            res.json(programDimensions);
        } catch (err: any) {
            const status = err.message === "Criterion not found" ? 404 : 400;
            res.status(status).json({ error: err.message });
        }
    }

    async updateCriterion(req: Request, res: Response) {
        try {
            const criterion = await service.updateCriterion(Number(req.params.id), req.body);
            res.json(criterion);
        } catch (err: any) {
            const status = err.message === "Criterion not found" ? 404 : 400;
            res.status(status).json({ error: err.message });
        }
    }

    async deleteCriterion(req: Request, res: Response) {
        try {
            const result = await service.deleteCriterion(Number(req.params.id));
            res.json(result);
        } catch (err: any) {
            const status = err.message === "Criterion not found" ? 404 : 400;
            res.status(status).json({ error: err.message });
        }
    }
}
