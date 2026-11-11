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
    // ✅ Auto-increment version per language + testCategory
    async getNextVersion(language) {
        const latest = await this.repo.findOne({
            where: { language },
            order: { version: "DESC" },
        });
        return latest ? latest.version + 1 : 1;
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
        const nextVersion = await this.getNextVersion(Enum);
        if (!configData.questionsPerLevel)
            throw new Error("questionsPerLevel is required");
        if (!configData.levelWeights)
            throw new Error("levelWeights is required");
        if (!configData.levelPercentageThresholds)
            throw new Error("levelPercentageThresholds is required");
        if (!configData.duration || configData.duration <= 0)
            throw new Error("Duration must be greater than 0");
        const config = this.repo.create({
            ...configData,
            language: Enum,
            version: nextVersion,
            createdBy: user
        });
        return this.repo.save(config);
    }
    // Fetch all configs
    async getAllConfigs() {
        return this.repo.find({ relations: ["createdBy"] });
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
        await this.repo.update({ id: configId }, { isActive });
    }
}
exports.ConfigService = ConfigService;
exports.configService = new ConfigService(data_source_1.AppDataSource);
