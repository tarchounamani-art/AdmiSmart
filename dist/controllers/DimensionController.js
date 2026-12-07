"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DimensionController = void 0;
const DimensionService_1 = require("../services/DimensionService");
const service = new DimensionService_1.DimensionService();
class DimensionController {
    async createDimension(req, res) {
        try {
            const dimension = await service.createDimension(req.body);
            res.status(201).json(dimension);
        }
        catch (err) {
            res.status(400).json({ error: err.message });
        }
    }
    async getAllDimensions(_req, res) {
        try {
            const dimensions = await service.getAllDimensions();
            res.json(dimensions);
        }
        catch (err) {
            res.status(400).json({ error: err.message });
        }
    }
    async getDimensionById(req, res) {
        try {
            const dimension = await service.getDimensionById(Number(req.params.id));
            res.json(dimension);
        }
        catch (err) {
            const status = err.message === "Dimension not found" ? 404 : 400;
            res.status(status).json({ error: err.message });
        }
    }
    async getDimensionByName(req, res) {
        try {
            const { name } = req.query;
            if (!name || typeof name !== "string") {
                return res.status(400).json({ error: "Name query parameter is required" });
            }
            const dimension = await service.getDimensionByName(name);
            res.json(dimension);
        }
        catch (err) {
            const status = err.message === "Dimension not found" ? 404 : 400;
            res.status(status).json({ error: err.message });
        }
    }
    async getProgramsForDimension(req, res) {
        try {
            const programs = await service.getProgramsForDimension(Number(req.params.id));
            res.json(programs);
        }
        catch (err) {
            const status = err.message === "Dimension not found" ? 404 : 400;
            res.status(status).json({ error: err.message });
        }
    }
    async updateDimension(req, res) {
        try {
            const dimension = await service.updateDimension(Number(req.params.id), req.body);
            res.json(dimension);
        }
        catch (err) {
            const status = err.message === "Dimension not found" ? 404 : 400;
            res.status(status).json({ error: err.message });
        }
    }
    async deleteDimension(req, res) {
        try {
            const result = await service.deleteDimension(Number(req.params.id));
            res.json(result);
        }
        catch (err) {
            const status = err.message === "Dimension not found" ? 404 : 400;
            res.status(status).json({ error: err.message });
        }
    }
}
exports.DimensionController = DimensionController;
