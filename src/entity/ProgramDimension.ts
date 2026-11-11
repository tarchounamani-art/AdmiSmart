import {
    Column,
    Entity,
    JoinColumn,
    ManyToOne,
    OneToMany,
    PrimaryColumn,
} from "typeorm";
import { Program } from "./Program";
import { Dimension } from "./Dimension";
import { ProgramDimensionCriterion } from "./ProgramDimensionCriterion";

@Entity()
export class ProgramDimension {
    @PrimaryColumn()
    programId: number;

    @PrimaryColumn()
    dimensionId: number;

    @ManyToOne(() => Program, (program) => program.programDimensions, { onDelete: "CASCADE" })
    @JoinColumn({ name: "programId" })
    program: Program;

    @ManyToOne(() => Dimension, (dimension) => dimension.programDimensions, { onDelete: "CASCADE" })
    @JoinColumn({ name: "dimensionId" })
    dimension: Dimension;

    @Column({ type: "float", default: 0 })
    dimensionWeight: number;

    @OneToMany(() => ProgramDimensionCriterion, (programDimensionCriterion) => programDimensionCriterion.programDimension)
    criteria: ProgramDimensionCriterion[];
}
