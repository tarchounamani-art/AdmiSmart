import { DataSource, Repository } from "typeorm";
import { ConfigMain } from "../entity/ConfigMain";
import { UserService } from "./userService";
import { AppDataSource } from "../data-source";
import { MediaType } from "../enums/MediaType";
import { Language } from "../enums/Language";
import { Program } from "../entity/Program";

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

        const rawQuestionsPerType = configData.questionsPerType as Record<string, number | string | undefined>;
        const nestedMediaPrompt = typeof rawQuestionsPerType.mediaQuestionPrompt === "string"
            ? rawQuestionsPerType.mediaQuestionPrompt.trim()
            : "";
        const normalizedMediaPrompt = (
            typeof configData.mediaQuestionPrompt === "string"
                ? configData.mediaQuestionPrompt.trim()
                : nestedMediaPrompt
        );
        const normalizedQuestionsPerType = Object.fromEntries(
            Object.entries(rawQuestionsPerType)
                .filter(([type]) => type !== "mediaQuestionPrompt")
                .map(([type, count]) => [type, Number(count)])
        );
        configData.questionsPerType = normalizedQuestionsPerType;
        configData.mediaQuestionPrompt = normalizedMediaPrompt || undefined;

        if (!configData.language || (configData.language !== Language.EN && configData.language !== Language.FR)) {
            throw new Error("Language is required for a main configuration");
        }
        for (const [type, count] of Object.entries(configData.questionsPerType)) {
            if (!Number.isInteger(Number(count)) || Number(count) < 0) {
                throw new Error(`${type} question count must be a non-negative whole number`);
            }
        }
        if (Number(configData.questionsPerType.MEDIA ?? 0) < 1) {
            throw new Error("At least one recorded-response question is required");
        }

        const mediaType = configData.mediaType ?? MediaType.VIDEO;
        const minDurationSeconds = Number(configData.minDurationSeconds ?? 10);
        const maxDurationSeconds = Number(configData.maxDurationSeconds ?? 120);
        if (mediaType !== MediaType.AUDIO && mediaType !== MediaType.VIDEO) {
            throw new Error("Recorded-response type must be AUDIO or VIDEO");
        }
        if (
            !Number.isInteger(minDurationSeconds)
            || !Number.isInteger(maxDurationSeconds)
            || minDurationSeconds < 1
            || maxDurationSeconds < minDurationSeconds
            || maxDurationSeconds > 3600
        ) {
            throw new Error("Recorded-response duration must be between 1 and 3600 seconds, with minimum no greater than maximum");
        }

        const programId = Number((configData as any).programId);
        if (!Number.isInteger(programId) || programId < 1) {
            throw new Error("Program is required for a main configuration");
        }
        const program = await this.dataSource.getRepository(Program).findOneBy({ id: programId });
        if (!program) {
            throw new Error("Program not found");
        }

        return this.dataSource.transaction(async (manager) => {
            const configRepo = manager.getRepository(ConfigMain);
            await configRepo.createQueryBuilder()
                .update(ConfigMain)
                .set({ isActive: false })
                .where('"language" = :language', { language: configData.language })
                .andWhere('"programId" = :programId', { programId })
                .execute();

            const configMain = configRepo.create({
                ...configData,
                language: configData.language,
                program,
                mediaType,
                minDurationSeconds,
                maxDurationSeconds,
                createdBy: user,
                version: configData.version ?? 1,
                isActive: true,
            });

            return configRepo.save(configMain);
        });
    }

    async getAllMainConfigs(): Promise<ConfigMain[]> {
        return this.repo.find({ relations: ["createdBy"] });
    }

    async getActiveMainConfig(): Promise<ConfigMain | null> {
        return this.repo.findOne({
            where: { isActive: true },
            order: { id: "DESC" },
            relations: ["createdBy"],
        });
    }

    async setMainConfigActive(configId: number, isActive: boolean): Promise<void> {
        await this.dataSource.transaction(async (manager) => {
            const configRepo = manager.getRepository(ConfigMain);
            const config = await configRepo.findOne({
                where: { id: configId },
                relations: ["program"],
            });
            if (!config) throw new Error("Main config not found");

            if (isActive) {
                if (!config.language || !config.program) {
                    throw new Error("This main config must have a language and program before activation");
                }
                await configRepo.createQueryBuilder()
                    .update(ConfigMain)
                    .set({ isActive: false })
                    .where('"language" = :language', { language: config.language })
                    .andWhere('"programId" = :programId', { programId: config.program.id })
                    .execute();
            }
            await configRepo.update({ id: configId }, { isActive });
        });
    }
}

export const configMainService = new ConfigMainService(AppDataSource);
