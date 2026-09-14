import { DataSource, Repository } from "typeorm";
import { Config } from "../entity/Config";
import { Language } from "../enums/Language";
import { UserService } from "./userService";
import { AppDataSource } from "../data-source";
import { TestCategory } from "../enums/TestCategory";

export class ConfigService {
  private repo: Repository<Config>;

  constructor(private dataSource: DataSource) {
    this.repo = this.dataSource.getRepository(Config);
  }

  // ✅ Convert string to enum safely
  private parse(lang: string): Language {
    if (!(lang in Language)) throw new Error(`Invalid language: ${lang}`);
    return Language[lang as keyof typeof Language];
  }

  // ✅ Auto-increment version per language + testCategory
  private async getNextVersion(language: Language, testCategory: TestCategory): Promise<number> {
    const latest = await this.repo.findOne({
      where: { language, testCategory },
      order: { version: "DESC" },
    });

    return latest ? latest.version + 1 : 1;
  }

  // Create a new config
  async createConfig(
    createdBy: any,
    configData: Partial<Config>
  ): Promise<Config> {

    const user = await UserService.getUserByID(createdBy.userId);
    if (!user) throw new Error("User not found");

    console.log("payload : ", configData);

    if (!configData.language) throw new Error("Language is required");
    const Enum = this.parse(configData.language as unknown as string);

    if (!configData.testCategory) throw new Error("testCategory is required");

    const nextVersion = await this.getNextVersion(Enum, configData.testCategory as TestCategory);

    if (configData.testCategory == TestCategory.CECRL) {
      if (!configData.questionsPerLevel) throw new Error("questionsPerLevel is required");
      if (!configData.levelWeights) throw new Error("levelWeights is required");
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

    } else {
      if (!configData.level) throw new Error("level is required");
      if (!configData.questionsPerDifficulty) throw new Error("questionsPerDifficulty is required");
      if (!configData.difficultyWeights) throw new Error("difficultyWeights is required");
      if (!configData.duration || configData.duration <= 0)
        throw new Error("Duration must be greater than 0");
      if (!configData.program) throw new Error("Program is required");

      const config = this.repo.create({
        ...configData,
        language: Enum,
        version: nextVersion,
        createdBy: user
      });

      return this.repo.save(config);
    }

  }

  // Fetch all configs
  async getAllConfigs(): Promise<Config[]> {
    return this.repo.find({ relations: ["createdBy"] });
  }

  // Fetch active config by  string
  async getActiveConfig(lang: string, testCategory: TestCategory): Promise<Config | null> {
    const Enum = this.parse(lang);
    return this.repo.findOne({
      where: { language: Enum, testCategory, isActive: true },
      relations: ["createdBy"],
    });
  }

  // Activate / deactivate a config
  async setActive(configId: number, isActive: boolean): Promise<void> {
    await this.repo.update({ id: configId }, { isActive });
  }
}

export const configService = new ConfigService(AppDataSource);