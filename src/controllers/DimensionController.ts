import { Request, Response } from "express";
import { DimensionService } from "../services/DimensionService";

const service = new DimensionService();

export class DimensionController {
    async createDimension(req: Request, res: Response) {
        try {
            const dimension = await service.createDimension(req.body);
            res.status(201).json(dimension);
        } catch (err: any) {
            res.status(400).json({ error: err.message });
        }
    }

    async getAllDimensions(_req: Request, res: Response) {
        try {
            const dimensions = await service.getAllDimensions();
            res.json(dimensions);
        } catch (err: any) {
            res.status(400).json({ error: err.message });
        }
    }

    async getDimensionById(req: Request, res: Response) {
        try {
            const dimension = await service.getDimensionById(Number(req.params.id));
            res.json(dimension);
        } catch (err: any) {
            const status = err.message === "Dimension not found" ? 404 : 400;
            res.status(status).json({ error: err.message });
        }
    }

    async getDimensionByName(req: Request, res: Response) {
        try {
            const { name } = req.query;

            if (!name || typeof name !== "string") {
                return res.status(400).json({ error: "Name query parameter is required" });
            }

            const dimension = await service.getDimensionByName(name);
            res.json(dimension);
        } catch (err: any) {
            const status = err.message === "Dimension not found" ? 404 : 400;
            res.status(status).json({ error: err.message });
        }
    }

    async getProgramsForDimension(req: Request, res: Response) {
        try {
            const programs = await service.getProgramsForDimension(Number(req.params.id));
            res.json(programs);
        } catch (err: any) {
            const status = err.message === "Dimension not found" ? 404 : 400;
            res.status(status).json({ error: err.message });
        }
    }

    async updateDimension(req: Request, res: Response) {
        try {
            const dimension = await service.updateDimension(Number(req.params.id), req.body);
            res.json(dimension);
        } catch (err: any) {
            const status = err.message === "Dimension not found" ? 404 : 400;
            res.status(status).json({ error: err.message });
        }
    }

    async deleteDimension(req: Request, res: Response) {
        try {
            const result = await service.deleteDimension(Number(req.params.id));
            res.json(result);
        } catch (err: any) {
            const status = err.message === "Dimension not found" ? 404 : 400;
            res.status(status).json({ error: err.message });
        }
    }
}
