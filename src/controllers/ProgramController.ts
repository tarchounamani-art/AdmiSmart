import { Request, Response } from "express";
import { ProgramService } from "../services/ProgramService";

const service = new ProgramService();

export class ProgramController {
    async createProgram(req: Request, res: Response) {
        try {
            const program = await service.createProgram(req.body);
            res.status(201).json(program);
        } catch (err: any) {
            res.status(400).json({ error: err.message });
        }
    }

    async getAllPrograms(_req: Request, res: Response) {
        try {
            const programs = await service.getAllPrograms();
            res.json(programs);
        } catch (err: any) {
            res.status(400).json({ error: err.message });
        }
    }

    async getProgramById(req: Request, res: Response) {
        try {
            const program = await service.getProgramById(Number(req.params.id));
            res.json(program);
        } catch (err: any) {
            const status = err.message === "Program not found" ? 404 : 400;
            res.status(status).json({ error: err.message });
        }
    }

    async getProgramByName(req: Request, res: Response) {
        try {
            const { name } = req.query;

            if (!name || typeof name !== "string") {
                return res.status(400).json({ error: "Name query parameter is required" });
            }

            const program = await service.getProgramByName(name);
            res.json(program);
        } catch (err: any) {
            const status = err.message === "Program not found" ? 404 : 400;
            res.status(status).json({ error: err.message });
        }
    }

    async getAllDimensionsForProgram(req: Request, res: Response) {
        try {
            const programId = Number(req.params.id);
            const dimensions = await service.getAllDimensionsForProgram(programId);
            res.json(dimensions);
        } catch (err: any) {
            const status = err.message === "No dimensions found for this program" ? 404 : 400;
            res.status(status).json({ error: err.message });
        }
    }

    async updateProgram(req: Request, res: Response) {
        try {
            const program = await service.updateProgram(Number(req.params.id), req.body);
            res.json(program);
        } catch (err: any) {
            const status = err.message === "Program not found" ? 404 : 400;
            res.status(status).json({ error: err.message });
        }
    }

    async deleteProgram(req: Request, res: Response) {
        try {
            const result = await service.deleteProgram(Number(req.params.id));
            res.json(result);
        } catch (err: any) {
            const status = err.message === "Program not found" ? 404 : 409;
            res.status(status).json({ error: err.message });
        }
    }
}
