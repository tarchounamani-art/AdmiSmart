import { DataSource, Repository } from "typeorm";
import { ConfigMain } from "../entity/ConfigMain";
import { UserService } from "./userService";
import { AppDataSource } from "../data-source";

export class ConfigMainService {
    private repo: Repository<ConfigMain>;

    constructor(private dataSource: DataSource) {
        this.repo = this.dataSource.getRepository(ConfigMain);
    }

    async createMainConfig(
        createdBy: any,
        configData: Partial<ConfigMain>
    ): Promise<ConfigMain> {
        const user = await UserService.getUserByID(createdBy.userId);
        if (!user) throw new Error("User not found");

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

    async getAllMainConfigs(): Promise<ConfigMain[]> {
        return this.repo.find({ relations: ["createdBy"] });
    }

    async getActiveMainConfig(): Promise<ConfigMain | null> {
        return this.repo.findOne({
            where: { isActive: true },
            relations: ["createdBy"],
        });
    }

    async setMainConfigActive(configId: number, isActive: boolean): Promise<void> {
        await this.repo.update({ id: configId }, { isActive });
    }
}

export const configMainService = new ConfigMainService(AppDataSource);
