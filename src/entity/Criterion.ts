import {
    Column,
    Entity,
    OneToMany,
    PrimaryGeneratedColumn,
} from "typeorm";
import { ProgramDimensionCriterion } from "./ProgramDimensionCriterion";

@Entity()
export class Criterion {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    name: string;

    @Column({ type: "text", nullable: true })
    description?: string;

    @OneToMany(() => ProgramDimensionCriterion, (programDimensionCriterion) => programDimensionCriterion.criterion)
    programDimensionCriteria: ProgramDimensionCriterion[];

    @Column({ default: true })
    isActive: boolean;
}
