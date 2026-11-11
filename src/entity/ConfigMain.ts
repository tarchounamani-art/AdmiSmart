import {
    Column,
    CreateDateColumn,
    Entity,
    ManyToOne,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from "typeorm";
import { User } from "./User";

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
