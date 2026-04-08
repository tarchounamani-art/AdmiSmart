import { DataSource, Repository } from "typeorm";
import { TestLanguageConfig } from "../entity/TestLanguageConfig";
import { Language } from "../enums/Language";
import { UserService } from "./userService";

export class TestConfigService {
  private repo: Repository<TestLanguageConfig>;

  constructor(private dataSource: DataSource) {
    this.repo = this.dataSource.getRepository(TestLanguageConfig);
  }

  // ✅ Convert string to Language enum safely
  private parseLanguage(lang: string): Language {
    if (!(lang in Language)) throw new Error(`Invalid language: ${lang}`);
    return Language[lang as keyof typeof Language];
  }

  // Create a new config
  async createConfig(
    createdBy: any,
    configData: Partial<TestLanguageConfig>
  ): Promise<TestLanguageConfig> {

    const user= await UserService.getUserByID(createdBy.userId);
    if (!user) throw new Error("User not found");

    // Validate and convert language
    if (!configData.language) throw new Error("Language is required");
    const languageEnum = this.parseLanguage(configData.language as unknown as string);

    if (!configData.questionsPerLevel) throw new Error("questionsPerLevel is required");
    if (!configData.levelWeights) throw new Error("levelWeights is required");
    if (!configData.levelPercentageThresholds)
      throw new Error("levelPercentageThresholds is required");
    if (!configData.duration || configData.duration <= 0)
      throw new Error("Duration must be greater than 0");
    if (!configData.version || configData.version <= 0)
      throw new Error("Version must be greater than 0");

    const config = this.repo.create({
      ...configData,
      language: languageEnum,
      createdBy:user// Only set userId for relation
    });

    return this.repo.save(config);
  }

  // Fetch all configs
  async getAllConfigs(): Promise<TestLanguageConfig[]> {
    return this.repo.find({ relations: ["createdBy"] });
  }

  // Fetch active config by language string
  async getActiveConfig(language: string): Promise<TestLanguageConfig | null> {
    const languageEnum = this.parseLanguage(language);
    return this.repo.findOne({
      where: { language: languageEnum, isActive: true },
      relations: ["createdBy"],
    });
  }

  // Activate / deactivate a config
  async setActive(configId: number, isActive: boolean): Promise<void> {
    await this.repo.update({ id: configId }, { isActive });
  }
}