"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CriterionController = void 0;
const CriterionService_1 = require("../services/CriterionService");
const service = new CriterionService_1.CriterionService();
class CriterionController {
    async createCriterion(req, res) {
        try {
            const criterion = await service.createCriterion(req.body);
            res.status(201).json(criterion);
        }
        catch (err) {
            res.status(400).json({ error: err.message });
        }
    }
    async getAllCriteria(_req, res) {
        try {
            const criteria = await service.getAllCriteria();
            res.json(criteria);
        }
        catch (err) {
            res.status(400).json({ error: err.message });
        }
    }
    async getCriterionById(req, res) {
        try {
            const criterion = await service.getCriterionById(Number(req.params.id));
            res.json(criterion);
        }
        catch (err) {
            const status = err.message === "Criterion not found" ? 404 : 400;
            res.status(status).json({ error: err.message });
        }
    }
    async getCriterionByName(req, res) {
        try {
            const { name } = req.query;
            if (!name || typeof name !== "string") {
                return res.status(400).json({ error: "Name query parameter is required" });
            }
            const criterion = await service.getCriterionByName(name);
            res.json(criterion);
        }
        catch (err) {
            const status = err.message === "Criterion not found" ? 404 : 400;
            res.status(status).json({ error: err.message });
        }
    }
    async getProgramDimensionsForCriterion(req, res) {
        try {
            const programDimensions = await service.getProgramDimensionsForCriterion(Number(req.params.id));
            res.json(programDimensions);
        }
        catch (err) {
            const status = err.message === "Criterion not found" ? 404 : 400;
            res.status(status).json({ error: err.message });
        }
    }
    async updateCriterion(req, res) {
        try {
            const criterion = await service.updateCriterion(Number(req.params.id), req.body);
            res.json(criterion);
        }
        catch (err) {
            const status = err.message === "Criterion not found" ? 404 : 400;
            res.status(status).json({ error: err.message });
        }
    }
    async deleteCriterion(req, res) {
        try {
            const result = await service.deleteCriterion(Number(req.params.id));
            res.json(result);
        }
        catch (err) {
            const status = err.message === "Criterion not found" ? 404 : 400;
            res.status(status).json({ error: err.message });
        }
    }
}
exports.CriterionController = CriterionController;
