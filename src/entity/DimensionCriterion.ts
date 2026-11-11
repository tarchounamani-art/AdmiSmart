import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToOne,
    JoinColumn,
} from "typeorm";

import { ProgramDimension } from "./ProgramDimension";

@Entity()
export class DimensionCriterion {
    @PrimaryGeneratedColumn("increment")
    id: number;

    @ManyToOne(() => ProgramDimension, { nullable: true, eager: true })
    @JoinColumn({ name: "programDimensionId" })
    programDimension?: ProgramDimension;

    @Column()
    name: string;

    @Column({ type: "float", default: 0 })
    weight: number;

    @Column({ type: "text", nullable: true })
    description?: string;

    @Column({ default: true })
    isActive: boolean;

    @Column({ default: 0 })
    order: number;

    @CreateDateColumn({ type: "timestamp with time zone" })
    createdAt: Date;

    @UpdateDateColumn({ type: "timestamp with time zone" })
    updatedAt: Date;
}
