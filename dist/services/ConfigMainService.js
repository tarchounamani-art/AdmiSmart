"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.configMainService = exports.ConfigMainService = void 0;
const ConfigMain_1 = require("../entity/ConfigMain");
const userService_1 = require("./userService");
const data_source_1 = require("../data-source");
class ConfigMainService {
    constructor(dataSource) {
        this.dataSource = dataSource;
        this.repo = this.dataSource.getRepository(ConfigMain_1.ConfigMain);
    }
    async createMainConfig(createdBy, configData) {
        const user = await userService_1.UserService.getUserByID(createdBy.userId);
        if (!user)
            throw new Error("User not found");
        if (!configData.duration || configData.duration <= 0) {
            throw new Error("Duration must be greater than 0");
        }
        if (!configData.questionsPerType) {
            throw new Error("questionsPerType is required");
        }
        const configMain = this.repo.create({
            ...configData,
            createdBy: user,
            version: configData.version ?? 1,
            isActive: configData.isActive ?? false,
        });
        return this.repo.save(configMain);
    }
    async getAllMainConfigs() {
        return this.repo.find({ relations: ["createdBy"] });
    }
    async getActiveMainConfig() {
        return this.repo.findOne({
            where: { isActive: true },
            relations: ["createdBy"],
        });
    }
    async setMainConfigActive(configId, isActive) {
        await this.repo.update({ id: configId }, { isActive });
    }
}
exports.ConfigMainService = ConfigMainService;
exports.configMainService = new ConfigMainService(data_source_1.AppDataSource);
