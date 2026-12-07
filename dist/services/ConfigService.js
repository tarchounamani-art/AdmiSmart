"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.configService = exports.ConfigService = void 0;
const Config_1 = require("../entity/Config");
const Language_1 = require("../enums/Language");
const userService_1 = require("./userService");
const data_source_1 = require("../data-source");
class ConfigService {
    constructor(dataSource) {
        this.dataSource = dataSource;
        this.repo = this.dataSource.getRepository(Config_1.Config);
    }
    // ✅ Convert string to enum safely
    parse(lang) {
        if (!(lang in Language_1.Language))
            throw new Error(`Invalid language: ${lang}`);
        return Language_1.Language[lang];
    }
    // Create a new config
    async createConfig(createdBy, configData) {
        const user = await userService_1.UserService.getUserByID(createdBy.userId);
        if (!user)
            throw new Error("User not found");
        console.log("payload : ", configData);
        if (!configData.language)
            throw new Error("Language is required");
        const Enum = this.parse(configData.language);
        if (!configData.questionsPerLevel)
            throw new Error("questionsPerLevel is required");
        if (!configData.levelWeights)
            throw new Error("levelWeights is required");
        if (!configData.levelPercentageThresholds)
            throw new Error("levelPercentageThresholds is required");
        if (!configData.duration || configData.duration <= 0)
            throw new Error("Duration must be greater than 0");
        return this.dataSource.transaction(async (manager) => {
            const repo = manager.getRepository(Config_1.Config);
            const configsForLanguage = await repo.find({
                where: { language: Enum },
                order: { id: "ASC" },
                lock: { mode: "pessimistic_write" },
            });
            await repo.update({ language: Enum }, { isActive: false });
            const config = repo.create({
                ...configData,
                language: Enum,
                version: configsForLanguage.reduce((maxVersion, config) => Math.max(maxVersion, config.version), 0) + 1,
                createdBy: user,
                isActive: true,
            });
            return repo.save(config);
        });
    }
    // Fetch all configs
    async getAllConfigs() {
        return this.repo.find({ relations: ["createdBy"], order: { isActive: "DESC", id: "DESC" } });
    }
    // Fetch active config by  string
    async getActiveConfig(lang) {
        const Enum = this.parse(lang);
        return this.repo.findOne({
            where: { language: Enum, isActive: true },
            relations: ["createdBy"],
        });
    }
    // Activate / deactivate a config
    async setActive(configId, isActive) {
        return this.dataSource.transaction(async (manager) => {
            const repo = manager.getRepository(Config_1.Config);
            const config = await repo.findOneBy({ id: configId });
            if (!config)
                return "not-found";
            const configsForLanguage = await repo.find({
                where: { language: config.language },
                order: { id: "ASC" },
                lock: { mode: "pessimistic_write" },
            });
            const currentConfig = configsForLanguage.find(({ id }) => id === configId);
            if (!currentConfig)
                return "not-found";
            if (isActive) {
                await repo.update({ language: config.language }, { isActive: false });
                await repo.update({ id: configId }, { isActive: true });
                return "updated";
            }
            const activeCount = configsForLanguage.filter(({ isActive: active }) => active).length;
            if (currentConfig.isActive && activeCount <= 1)
                return "last-active";
            await repo.update({ id: configId }, { isActive: false });
            return "updated";
        });
    }
}
exports.ConfigService = ConfigService;
exports.configService = new ConfigService(data_source_1.AppDataSource);
