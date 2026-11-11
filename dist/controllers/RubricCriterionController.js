"use strict";
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.RubricCriterionController = void 0;
const data_source_1 = require("../data-source");
const DimensionCriterion_1 = require("../entity/DimensionCriterion");
const dimensionCriterionRepo = data_source_1.AppDataSource.getRepository(DimensionCriterion_1.DimensionCriterion);
class RubricCriterionController {
}
exports.RubricCriterionController = RubricCriterionController;
_a = RubricCriterionController;
RubricCriterionController.createRubricCriterion = async (req, res) => {
    try {
        const criterion = dimensionCriterionRepo.create(req.body);
        const result = await dimensionCriterionRepo.save(criterion);
        res.json(result);
    }
    catch (err) {
        res.status(500).json(err);
    }
};
RubricCriterionController.getAllRubricCriteria = async (_req, res) => {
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
    }
    catch (err) {
        res.status(500).json(err);
    }
};
RubricCriterionController.getRubricCriterionById = async (req, res) => {
    try {
        const criterion = await dimensionCriterionRepo.findOneBy({ id: Number(req.params.id) });
        if (!criterion)
            return res.status(404).json({ message: "Rubric criterion not found" });
        res.json(criterion);
    }
    catch (err) {
        res.status(500).json(err);
    }
};
RubricCriterionController.getRubricCriterionByName = async (req, res) => {
    try {
        const { name } = req.query;
        if (!name || typeof name !== "string") {
            return res.status(400).json({ message: "Name query parameter is required" });
        }
        const criterion = await dimensionCriterionRepo.findOne({
            where: { name },
        });
        if (!criterion)
            return res.status(404).json({ message: "Rubric criterion not found" });
        res.json(criterion);
    }
    catch (err) {
        res.status(500).json(err);
    }
};
RubricCriterionController.updateRubricCriterion = async (req, res) => {
    try {
        const criterion = await dimensionCriterionRepo.findOneBy({ id: Number(req.params.id) });
        if (!criterion)
            return res.status(404).json({ message: "Rubric criterion not found" });
        dimensionCriterionRepo.merge(criterion, req.body);
        const result = await dimensionCriterionRepo.save(criterion);
        res.json(result);
    }
    catch (err) {
        res.status(500).json(err);
    }
};
RubricCriterionController.deleteRubricCriterion = async (req, res) => {
    try {
        const criterion = await dimensionCriterionRepo.findOneBy({ id: Number(req.params.id) });
        if (!criterion)
            return res.status(404).json({ message: "Rubric criterion not found" });
        await dimensionCriterionRepo.remove(criterion);
        res.json({ message: "Rubric criterion deleted" });
    }
    catch (err) {
        res.status(500).json(err);
    }
};
