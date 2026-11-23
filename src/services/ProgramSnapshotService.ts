import { EntityManager } from "typeorm";
import { AppDataSource } from "../data-source";
import { Program } from "../entity/Program";
import { SessionProgramSnapshot } from "../entity/Session";
import { HttpError } from "../utils/HttpError";

const toIso = (value: Date | string | null | undefined): string | null =>
    value ? new Date(value).toISOString() : null;

/**
 * Builds the program snapshot (Program -> ProgramDimension -> Dimension, ProgramDimensionCriterion -> Criterion)
 * from the current database state. The result is sent to the AI service AND stored on the session.
 */
export class ProgramSnapshotService {
    async buildProgramSnapshot(
        programId: number,
        manager: EntityManager = AppDataSource.manager
    ): Promise<SessionProgramSnapshot> {
        const program = await manager.getRepository(Program).findOne({
            where: { id: programId },
            relations: {
                programDimensions: {
                    dimension: true,
                    criteria: { criterion: true },
                },
            },
        });
        if (!program) {
            throw new HttpError(404, `Program ${programId} not found`);
        }

        const programDimensions = [...(program.programDimensions ?? [])]
            .sort((a, b) => a.dimensionId - b.dimensionId)
            .map((pd) => ({
                programId: pd.programId,
                dimensionId: pd.dimensionId,
                dimensionWeight: Number(pd.dimensionWeight),
                dimensionName: pd.dimension.name,
                dimensionDescription: pd.dimension.description ?? null,
                dimension: {
                    id: pd.dimension.id,
                    name: pd.dimension.name,
                    description: pd.dimension.description ?? null,
                    isActive: pd.dimension.isActive,
                    createdAt: toIso(pd.dimension.createdAt),
                    updatedAt: toIso(pd.dimension.updatedAt),
                },
                criteria: [...(pd.criteria ?? [])]
                    .sort((a, b) => a.order - b.order || a.criterionId - b.criterionId)
                    .map((pdc) => ({
                        programId: pdc.programId,
                        dimensionId: pdc.dimensionId,
                        criterionId: pdc.criterionId,
                        criteriaWeight: Number(pdc.criteriaWeight),
                        order: pdc.order,
                        isActive: pdc.isActive,
                        criterion: {
                            id: pdc.criterion.id,
                            name: pdc.criterion.name,
                            description: pdc.criterion.description ?? null,
                            isActive: pdc.criterion.isActive,
                        },
                    })),
            }));

        return {
            id: program.id,
            name: program.name,
            description: program.description ?? null,
            createdAt: toIso(program.createdAt),
            updatedAt: toIso(program.updatedAt),
            programDimensions,
        };
    }

    /**
     * A snapshot is reused for evaluation, so it must be complete before generating a test:
     * at least one dimension, each with a weight > 0 and at least one criterion with a weight > 0.
     * (Same rule as the Python AI service, checked here to fail fast without calling it.)
     */
    assertUsableForGeneration(snapshot: SessionProgramSnapshot): void {
        const issues: string[] = [];
        if (snapshot.programDimensions.length === 0) {
            issues.push("the program has no dimension");
        }
        for (const pd of snapshot.programDimensions) {
            const label = `dimension '${pd.dimensionName}'`;
            if (!(pd.dimensionWeight > 0)) issues.push(`${label}: dimensionWeight must be greater than 0`);
            if (pd.criteria.length === 0) issues.push(`${label}: at least one criterion is required`);
            for (const c of pd.criteria) {
                if (!(c.criteriaWeight > 0)) {
                    issues.push(`${label}, criterion '${c.criterion.name}': criteriaWeight must be greater than 0`);
                }
            }
        }
        if (issues.length > 0) {
            throw new HttpError(422, `Program ${snapshot.id} is not ready for a MAIN_TEST: ${issues.join("; ")}`);
        }
    }
}

export const programSnapshotService = new ProgramSnapshotService();
