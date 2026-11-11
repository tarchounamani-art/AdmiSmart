import {
    Column,
    Entity,
    JoinColumn,
    ManyToOne,
    PrimaryColumn,
} from "typeorm";
import { ProgramDimension } from "./ProgramDimension";
import { Criterion } from "./Criterion";

@Entity()
export class ProgramDimensionCriterion {
    @PrimaryColumn()
    programId: number;

    @PrimaryColumn()
    dimensionId: number;

    @PrimaryColumn()
    criterionId: number;

    @ManyToOne(() => ProgramDimension, (programDimension) => programDimension.criteria, {
        onDelete: "CASCADE",
    })
    @JoinColumn([
        { name: "programId", referencedColumnName: "programId" },
        { name: "dimensionId", referencedColumnName: "dimensionId" },
    ])
    programDimension: ProgramDimension;

    @ManyToOne(() => Criterion, (criterion) => criterion.programDimensionCriteria, {
        onDelete: "CASCADE",
    })
    @JoinColumn({ name: "criterionId" })
    criterion: Criterion;

    @Column({ type: "float", default: 0 })
    criteriaWeight: number;

    @Column({ default: 0 })
    order: number;

    @Column({ default: true })
    isActive: boolean;
}
