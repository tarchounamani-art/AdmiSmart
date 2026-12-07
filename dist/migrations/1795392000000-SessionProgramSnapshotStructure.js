"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SessionProgramSnapshotStructure1795392000000 = void 0;
/**
 * session.programSnapshot (existing JSONB column, reused) now stores the full program structure:
 *   { id, name, description, createdAt, updatedAt, programDimensions: [ { programId, dimensionId, dimensionWeight,
 *     dimensionName, dimensionDescription, dimension: {...}, criteria: [ { programId, dimensionId, criterionId,
 *     criteriaWeight, order, isActive, criterion: {...} } ] } ] }
 *
 * No schema change. Data only: snapshots saved by the previous code in the "dimensions" format are converted,
 * keeping their original values (weights, names, descriptions). Values that the old format never stored
 * (dimension/criterion isActive and timestamps) are set to null. Sessions without a snapshot (CECRL) stay null.
 * Idempotent: only rows still in the old format are touched.
 */
class SessionProgramSnapshotStructure1795392000000 {
    constructor() {
        this.name = "SessionProgramSnapshotStructure1795392000000";
    }
    async up(queryRunner) {
        const rows = await queryRunner.query(`SELECT id, "programSnapshot" FROM "session"
             WHERE "programSnapshot" IS NOT NULL
               AND "programSnapshot" ? 'dimensions'
               AND NOT ("programSnapshot" ? 'programDimensions')`);
        for (const { id, programSnapshot: old } of rows) {
            const { dimensions, ...program } = old;
            const converted = {
                id: program.id,
                name: program.name,
                description: program.description ?? null,
                createdAt: program.createdAt ?? null,
                updatedAt: program.updatedAt ?? null,
                programDimensions: (dimensions ?? []).map((d) => ({
                    programId: program.id,
                    dimensionId: d.id,
                    dimensionWeight: Number(d.weight ?? 0),
                    dimensionName: d.name,
                    dimensionDescription: d.description ?? null,
                    dimension: {
                        id: d.id,
                        name: d.name,
                        description: d.description ?? null,
                        isActive: null,
                        createdAt: null,
                        updatedAt: null,
                    },
                    criteria: (d.criteria ?? []).map((c) => ({
                        programId: program.id,
                        dimensionId: d.id,
                        criterionId: c.id,
                        criteriaWeight: Number(c.weight ?? 0),
                        order: Number(c.order ?? 0),
                        isActive: c.isActive ?? true,
                        criterion: { id: c.id, name: c.name, description: c.description ?? null, isActive: null },
                    })),
                })),
            };
            await queryRunner.query(`UPDATE "session" SET "programSnapshot" = $1::jsonb WHERE id = $2`, [
                JSON.stringify(converted),
                id,
            ]);
        }
    }
    async down(queryRunner) {
        const rows = await queryRunner.query(`SELECT id, "programSnapshot" FROM "session"
             WHERE "programSnapshot" IS NOT NULL AND "programSnapshot" ? 'programDimensions'`);
        for (const { id, programSnapshot: snap } of rows) {
            const previous = {
                id: snap.id,
                name: snap.name,
                description: snap.description ?? null,
                createdAt: snap.createdAt ?? null,
                updatedAt: snap.updatedAt ?? null,
                dimensions: (snap.programDimensions ?? []).map((pd) => ({
                    id: pd.dimensionId,
                    name: pd.dimensionName ?? pd.dimension?.name,
                    weight: Number(pd.dimensionWeight ?? 0),
                    description: pd.dimensionDescription ?? pd.dimension?.description ?? null,
                    criteria: (pd.criteria ?? []).map((c) => ({
                        id: c.criterionId,
                        name: c.criterion?.name,
                        description: c.criterion?.description ?? null,
                        weight: Number(c.criteriaWeight ?? 0),
                        order: Number(c.order ?? 0),
                        isActive: c.isActive ?? true,
                    })),
                })),
            };
            await queryRunner.query(`UPDATE "session" SET "programSnapshot" = $1::jsonb WHERE id = $2`, [
                JSON.stringify(previous),
                id,
            ]);
        }
    }
}
exports.SessionProgramSnapshotStructure1795392000000 = SessionProgramSnapshotStructure1795392000000;
