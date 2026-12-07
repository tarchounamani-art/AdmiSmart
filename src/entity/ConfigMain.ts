import {
    Column,
    CreateDateColumn,
    Entity,
    JoinColumn,
    ManyToOne,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from "typeorm";
import { User } from "./User";
import { MediaType } from "../enums/MediaType";
import { Language } from "../enums/Language";
import { Program } from "./Program";

@Entity()
export class ConfigMain {
    @PrimaryGeneratedColumn("increment")
    id: number;

    @Column({ type: "text", nullable: true })
    description?: string;


    // Example: { "QCM": 3, "TEXT": 2, "WRITING": 1 }
    @Column({ type: "jsonb", nullable: true })
    questionsPerType: Record<string, number>;

    @Column({ type: "text", nullable: true })
    questionsPrompt?: string;

    @Column({ type: "text", nullable: true })
    mediaQuestionPrompt?: string;

    @Column({ type: "enum", enum: Language, enumName: "language_enum", nullable: true })
    language?: Language;

    @ManyToOne(() => Program, { nullable: true, eager: true })
    @JoinColumn({ name: "programId" })
    program?: Program;

    @Column({ type: "varchar", default: MediaType.VIDEO })
    mediaType: MediaType;

    @Column({ type: "int", default: 10 })
    minDurationSeconds: number;

    @Column({ type: "int", default: 120 })
    maxDurationSeconds: number;

    @ManyToOne(() => User, { nullable: true, eager: true })
    createdBy?: User;

    @CreateDateColumn({ type: "timestamp with time zone" })
    createdAt: Date;

    @UpdateDateColumn({ type: "timestamp with time zone" })
    updatedAt: Date;

    @Column()
    duration: number;

    @Column({ default: 1 })
    version: number;

    @Column({ default: false })
    isActive: boolean;
}
