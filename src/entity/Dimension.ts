import {
    Column,
    CreateDateColumn,
    Entity,
    OneToMany,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from "typeorm";
import { ProgramDimension } from "./ProgramDimension";

@Entity()
export class Dimension {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ unique: true })
    name: string;

    @Column({ type: "text", nullable: true })
    description?: string;

    @Column({ default: true })
    isActive: boolean;

    @OneToMany(() => ProgramDimension, (programDimension) => programDimension.dimension)
    programDimensions: ProgramDimension[];

    @CreateDateColumn({ type: "timestamp with time zone" })
    createdAt: Date;

    @UpdateDateColumn({ type: "timestamp with time zone" })
    updatedAt: Date;
}
