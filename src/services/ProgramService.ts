import { EntityManager } from "typeorm";
import { AppDataSource } from "../data-source";
import { Program } from "../entity/Program";
import { Dimension } from "../entity/Dimension";
import { ProgramDimension } from "../entity/ProgramDimension";
import { Criterion } from "../entity/Criterion";
import { ProgramDimensionCriterion } from "../entity/ProgramDimensionCriterion";
import { Question } from "../entity/Question";


/** Repositories bound to a transaction manager: create/update are all-or-nothing. */
const reposFor = (manager: EntityManager) => ({
    programRepo: manager.getRepository(Program),
    dimensionRepo: manager.getRepository(Dimension),
    programDimensionRepo: manager.getRepository(ProgramDimension),
    criterionRepo: manager.getRepository(Criterion),
    programDimensionCriterionRepo: manager.getRepository(ProgramDimensionCriterion),
});

const criterionIdOf = (criterionData: any) =>
    Number(criterionData?.criterionId ?? criterionData?.id ?? criterionData?.criterion?.id);

/**
 * criteriaWeight is the weight of a criterion inside its dimension for a program.
 * It is copied into the MAIN_TEST program snapshot and used for evaluation, so it must be a number > 0.
 */
function readCriteriaWeight(criterionData: any, dimensionId: number): number {
    const raw = criterionData?.criteriaWeight;
    const value = Number(raw);
    if (raw === undefined || raw === null || raw === "" || !Number.isFinite(value) || value <= 0) {
        throw new Error(
            `criteriaWeight is required and must be greater than 0 ` +
                `(dimension ${dimensionId}, criterion ${criterionIdOf(criterionData)}, received ${JSON.stringify(raw)})`
        );
    }
    return value;
}

export class ProgramService {


    async createProgram(payload: any) {
        // One transaction: if anything fails (unknown dimension/criterion, invalid weight, duplicate name...),
        // nothing is saved - no half-created program.
        return AppDataSource.transaction(async (manager) => {
            const { programRepo, dimensionRepo, programDimensionRepo, criterionRepo, programDimensionCriterionRepo } =
                reposFor(manager);
            const { programDimensions, ...programData } = payload;

            // Validate all criteria weights before writing, so an invalid payload never leaves a half-created program.
            if (Array.isArray(programDimensions)) {
                for (const item of programDimensions) {
                    const dimensionId = Number(item.dimensionId ?? item.dimension?.id);
                    if (!dimensionId) continue;
                    for (const criterionData of Array.isArray(item.criteria) ? item.criteria : []) {
                        if (criterionIdOf(criterionData)) readCriteriaWeight(criterionData, dimensionId);
                    }
                }
            }

            const program = programRepo.create({
                ...programData,
            } as Partial<Program>);

            const savedProgram = await programRepo.save(program as Program);

            if (Array.isArray(programDimensions)) {
                for (const item of programDimensions) {
                    const dimensionId = Number(item.dimensionId ?? item.dimension?.id);

                    if (!dimensionId) {
                        continue;
                    }

                    const dimension = await dimensionRepo.findOneBy({ id: dimensionId });
                    if (!dimension) {
                        throw new Error(`Dimension not found for id: ${dimensionId}`);
                    }

                    const programDimension = programDimensionRepo.create({
                        program: savedProgram,
                        dimension,
                        programId: savedProgram.id,
                        dimensionId: dimension.id,
                        dimensionWeight: Number(item.dimensionWeight ?? 0),
                    } as Partial<ProgramDimension>);

                    const savedProgramDimension = await programDimensionRepo.save(programDimension as ProgramDimension);

                    const criteriaList = Array.isArray(item.criteria) ? item.criteria : [];

                    for (const criterionData of criteriaList) {
                        const criterionId = Number(
                            criterionData.criterionId ?? criterionData.id ?? criterionData.criterion?.id
                        );

                        if (!criterionId) {
                            continue;
                        }

                        const existingCriterion = await criterionRepo.findOneBy({ id: criterionId });
                        if (!existingCriterion) {
                            throw new Error(`Criterion with id ${criterionId} not found`);
                        }

                        const programDimensionCriterion = programDimensionCriterionRepo.create({
                            programId: savedProgramDimension.programId,
                            dimensionId: savedProgramDimension.dimensionId,
                            criterionId: existingCriterion.id,
                            programDimension: savedProgramDimension,
                            criterion: existingCriterion,
                            criteriaWeight: readCriteriaWeight(criterionData, savedProgramDimension.dimensionId),
                            order: Number(criterionData.order ?? 0),
                            isActive: criterionData.isActive ?? true,
                        });

                        await programDimensionCriterionRepo.save(programDimensionCriterion as ProgramDimensionCriterion);
                    }
                }
            }

            return await programRepo.findOne({
                where: { id: savedProgram.id },
                relations: [
                    "programDimensions",
                    "programDimensions.dimension",
                    "programDimensions.criteria",
                    "programDimensions.criteria.criterion",
                ],
            });
        });
    }

    async getAllPrograms() {
        const programRepo = AppDataSource.getRepository(Program);

        return programRepo.find({
            relations: [
                "programDimensions",
                "programDimensions.dimension",
                "programDimensions.criteria",
                "programDimensions.criteria.criterion",
            ],
        });
    }

    async deleteProgram(id: number) {
        const [program, hasQuestions] = await Promise.all([
            AppDataSource.getRepository(Program).findOneBy({ id }),
            AppDataSource.getRepository(Question).exist({ where: { program: { id } } }),
        ]);

        if (!program) {
            throw new Error("Program not found");
        }
        if (hasQuestions) {
            throw new Error("This program is used by questions and cannot be deleted");
        }

        await AppDataSource.getRepository(Program).delete(id);
        return { message: "Program deleted successfully" };
    }

    async getProgramById(id: number) {
        const programRepo = AppDataSource.getRepository(Program);

        const program = await programRepo.findOne({
            where: { id },
            relations: [
                "programDimensions",
                "programDimensions.dimension",
                "programDimensions.criteria",
                "programDimensions.criteria.criterion",
            ],
        });

        if (!program) {
            throw new Error("Program not found");
        }

        return program;
    }

    async getProgramByName(name: string) {
        const programRepo = AppDataSource.getRepository(Program);

        const program = await programRepo.findOne({
            where: { name },
            relations: [
                "programDimensions",
                "programDimensions.dimension",
                "programDimensions.criteria",
                "programDimensions.criteria.criterion",
            ],
        });

        if (!program) {
            throw new Error("Program not found");
        }

        return program;
    }

    async getAllDimensionsForProgram(programId: number) {
        const programDimensionRepo = AppDataSource.getRepository(ProgramDimension);

        const dimensions = await programDimensionRepo.find({
            where: { program: { id: programId } },
            relations: [
                "dimension",
                "criteria",
                "criteria.criterion",
            ],
            order: {
                dimension: {
                    name: "ASC",
                },
            },
        });

        if (!dimensions || dimensions.length === 0) {
            throw new Error("No dimensions found for this program");
        }

        return dimensions;
    }

    async updateProgram(
        id: number,
        data: Partial<Program> & {
            programDimensions?: Array<{
                dimensionId?: number;
                dimension?: { id?: number };
                dimensionWeight?: number;
                criteria?: Array<{
                    criterionId?: number;
                    id?: number;
                    criterion?: { id?: number };
                    name?: string;
                    description?: string;
                    criteriaWeight?: number;
                    isActive?: boolean;
                    order?: number;
                }>;
            }>;
        }
    ) {
        // One transaction: if anything fails, the program is left exactly as it was.
        return AppDataSource.transaction(async (manager) => {
            const { programRepo, dimensionRepo, programDimensionRepo, criterionRepo, programDimensionCriterionRepo } =
                reposFor(manager);
            const program = await programRepo.findOne({
                where: { id },
                relations: [
                    "programDimensions",
                    "programDimensions.dimension",
                    "programDimensions.criteria",
                    "programDimensions.criteria.criterion",
                ],
            });

            if (!program) {
                throw new Error("Program not found");
            }

            const { programDimensions, ...programData } = data;

            // Validate before writing: a NEW criterion must send criteriaWeight; an existing one may omit it
            // (its current weight is kept) but any value sent must be valid.
            for (const item of Array.isArray(programDimensions) ? programDimensions : []) {
                const dimensionId = Number(item.dimensionId ?? item.dimension?.id);
                if (!dimensionId) continue;
                const existing = program.programDimensions?.find((pd) => pd.dimensionId === dimensionId);
                for (const criterionData of Array.isArray(item.criteria) ? item.criteria : []) {
                    const criterionId = criterionIdOf(criterionData);
                    if (!criterionId) continue;
                    const isNew = !existing?.criteria?.some((pc) => pc.criterionId === criterionId);
                    if (isNew || criterionData.criteriaWeight !== undefined) {
                        readCriteriaWeight(criterionData, dimensionId);
                    }
                }
            }

            programRepo.merge(program, programData);
            const updatedProgram = await programRepo.save(program);

            if (programDimensions === undefined) {
                return await programRepo.findOne({
                    where: { id: updatedProgram.id },
                    relations: [
                        "programDimensions",
                        "programDimensions.dimension",
                        "programDimensions.criteria",
                        "programDimensions.criteria.criterion",
                    ],
                });
            }

            if (Array.isArray(programDimensions) && programDimensions.length === 0) {
                for (const existingProgramDimension of program.programDimensions ?? []) {
                    await programDimensionCriterionRepo.delete({
                        programId: existingProgramDimension.programId,
                        dimensionId: existingProgramDimension.dimensionId,
                    } as any);
                    await programDimensionRepo.delete({
                        programId: existingProgramDimension.programId,
                        dimensionId: existingProgramDimension.dimensionId,
                    });
                }

                return await programRepo.findOne({
                    where: { id: updatedProgram.id },
                    relations: [
                        "programDimensions",
                        "programDimensions.dimension",
                        "programDimensions.criteria",
                        "programDimensions.criteria.criterion",
                    ],
                });
            }

            const incomingDimensionIds: number[] = [];

            for (const item of programDimensions) {
                const dimensionId = Number(item.dimensionId ?? item.dimension?.id);

                if (!dimensionId) {
                    continue;
                }

                incomingDimensionIds.push(dimensionId);

                const dimension = await dimensionRepo.findOneBy({ id: dimensionId });
                if (!dimension) {
                    throw new Error(`Dimension with id ${dimensionId} not found`);
                }

                let programDimension = program.programDimensions?.find(
                    (pd) => pd.programId === updatedProgram.id && pd.dimensionId === dimensionId
                );

                if (!programDimension) {
                    programDimension = programDimensionRepo.create({
                        program: updatedProgram,
                        dimension,
                        programId: updatedProgram.id,
                        dimensionId: dimension.id,
                        dimensionWeight: Number(item.dimensionWeight ?? 0),
                    });
                } else {
                    programDimension.dimension = dimension;
                    programDimension.dimensionWeight = Number(
                        item.dimensionWeight ?? programDimension.dimensionWeight
                    );
                }

                const savedProgramDimension = await programDimensionRepo.save(programDimension);

                const existingProgramDimensionCriteria = await programDimensionCriterionRepo.find({
                    where: {
                        programDimension: {
                            programId: savedProgramDimension.programId,
                            dimensionId: savedProgramDimension.dimensionId,
                        },
                    },
                    relations: ["criterion"],
                });

                const criteriaList = Array.isArray(item.criteria) ? item.criteria : [];
                const incomingCriterionIds: number[] = [];

                for (const criterionData of criteriaList) {
                    const criterionId = Number(
                        criterionData.criterionId ?? criterionData.id ?? criterionData.criterion?.id
                    );

                    if (!criterionId) {
                        continue;
                    }

                    incomingCriterionIds.push(criterionId);

                    const existingCriterion = await criterionRepo.findOneBy({ id: criterionId });
                    if (!existingCriterion) {
                        throw new Error(`Criterion with id ${criterionId} not found`);
                    }

                    let programDimensionCriterion = existingProgramDimensionCriteria.find(
                        (pc) => pc.criterionId === existingCriterion.id
                    );

                    if (!programDimensionCriterion) {
                        programDimensionCriterion = programDimensionCriterionRepo.create({
                            programId: savedProgramDimension.programId,
                            dimensionId: savedProgramDimension.dimensionId,
                            criterionId: existingCriterion.id,
                            programDimension: savedProgramDimension,
                            criterion: existingCriterion,
                            criteriaWeight: readCriteriaWeight(criterionData, savedProgramDimension.dimensionId),
                            order: Number(criterionData.order ?? 0),
                            isActive: criterionData.isActive ?? true,
                        });
                    } else {
                        programDimensionCriterion.criterion = existingCriterion;
                        if (criterionData.criteriaWeight !== undefined) {
                            programDimensionCriterion.criteriaWeight = readCriteriaWeight(
                                criterionData,
                                savedProgramDimension.dimensionId
                            );
                        }
                        programDimensionCriterion.order = Number(
                            criterionData.order ?? programDimensionCriterion.order
                        );
                        programDimensionCriterion.isActive =
                            criterionData.isActive ?? programDimensionCriterion.isActive;
                    }

                    await programDimensionCriterionRepo.save(programDimensionCriterion);
                }

                const criteriaToDelete = existingProgramDimensionCriteria.filter(
                    (pc) => !incomingCriterionIds.includes(pc.criterion?.id ?? -1)
                );

                for (const criterionLink of criteriaToDelete) {
                    await programDimensionCriterionRepo.delete({
                        programId: savedProgramDimension.programId,
                        dimensionId: savedProgramDimension.dimensionId,
                        criterionId: criterionLink.criterionId,
                    });
                }
            }

            for (const existingProgramDimension of program.programDimensions ?? []) {
                const existingDimensionId = existingProgramDimension.dimension?.id;

                if (!existingDimensionId || incomingDimensionIds.includes(existingDimensionId)) {
                    continue;
                }

                await programDimensionCriterionRepo.delete({
                    programId: existingProgramDimension.programId,
                    dimensionId: existingProgramDimension.dimensionId,
                } as any);
                await programDimensionRepo.delete({
                    programId: existingProgramDimension.programId,
                    dimensionId: existingProgramDimension.dimensionId,
                });
            }

            return await programRepo.findOne({
                where: { id: updatedProgram.id },
                relations: [
                    "programDimensions",
                    "programDimensions.dimension",
                    "programDimensions.criteria",
                    "programDimensions.criteria.criterion",
                ],
            });
        });
    }
}
