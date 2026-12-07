"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProgramController = void 0;
const ProgramService_1 = require("../services/ProgramService");
const service = new ProgramService_1.ProgramService();
class ProgramController {
    async createProgram(req, res) {
        try {
            const program = await service.createProgram(req.body);
            res.status(201).json(program);
        }
        catch (err) {
            res.status(400).json({ error: err.message });
        }
    }
    async getAllPrograms(_req, res) {
        try {
            const programs = await service.getAllPrograms();
            res.json(programs);
        }
        catch (err) {
            res.status(400).json({ error: err.message });
        }
    }
    async getProgramById(req, res) {
        try {
            const program = await service.getProgramById(Number(req.params.id));
            res.json(program);
        }
        catch (err) {
            const status = err.message === "Program not found" ? 404 : 400;
            res.status(status).json({ error: err.message });
        }
    }
    async getProgramByName(req, res) {
        try {
            const { name } = req.query;
            if (!name || typeof name !== "string") {
                return res.status(400).json({ error: "Name query parameter is required" });
            }
            const program = await service.getProgramByName(name);
            res.json(program);
        }
        catch (err) {
            const status = err.message === "Program not found" ? 404 : 400;
            res.status(status).json({ error: err.message });
        }
    }
    async getAllDimensionsForProgram(req, res) {
        try {
            const programId = Number(req.params.id);
            const dimensions = await service.getAllDimensionsForProgram(programId);
            res.json(dimensions);
        }
        catch (err) {
            const status = err.message === "No dimensions found for this program" ? 404 : 400;
            res.status(status).json({ error: err.message });
        }
    }
    async updateProgram(req, res) {
        try {
            const program = await service.updateProgram(Number(req.params.id), req.body);
            res.json(program);
        }
        catch (err) {
            const status = err.message === "Program not found" ? 404 : 400;
            res.status(status).json({ error: err.message });
        }
    }
    async deleteProgram(req, res) {
        try {
            const result = await service.deleteProgram(Number(req.params.id));
            res.json(result);
        }
        catch (err) {
            const status = err.message === "Program not found" ? 404 : 409;
            res.status(status).json({ error: err.message });
        }
    }
}
exports.ProgramController = ProgramController;
