import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
  Unique
} from "typeorm";
import { User } from "./User";
import { Language } from "../enums/Language";
import { Level } from "../enums/Level";
import { TestCategory } from "../enums/TestCategory";
import { Program } from "../enums/Program";


@Entity()
@Unique(["testCategory", "language", "version"])
export class Config {
  @PrimaryGeneratedColumn("increment")
  id: number;

  @ManyToOne(() => User)
  createdBy: User;

  @Column({ type: "text", nullable: true })
  description: string;

  @Column({ type: "enum", enum: Language, enumName: "language_enum" })
  language: Language;

  @Column({ type: "enum", enum: Level, enumName: "level_enum", nullable: true })
  level: Level;

  @Column({ type: "enum", enum: Program, enumName: "program_enum", nullable: true })
  program: Program;

  // e.g. { "A1": 5, "A2": 5, "B1": 5, "B2": 5, "C1": 3, "C2": 2 }
  @Column({ type: "jsonb", nullable: true })
  questionsPerLevel: Record<Level, number>;

  @Column({ type: "jsonb", nullable: true })
  questionsPerDifficulty: Record<string, number>;

  @Column({ type: "jsonb", nullable: true })
  difficultyWeights: Record<string, number>;

  // ✅ Computed — not stored in DB
  get numberOfQuestions(): number {
    return Object.values(this.questionsPerLevel ?? {})
      .reduce((sum, n) => sum + n, 0);
  }

  // e.g. { "A1": 1, "A2": 2, "B1": 3, "B2": 4, "C1": 5, "C2": 6 }
  @Column({ type: "jsonb", nullable: true })
  levelWeights: Record<Level, number>;

  // e.g. { "A1": 20, "A2": 35, "B1": 50, "B2": 65, "C1": 80, "C2": 95 }
  @Column({ type: "jsonb", nullable: true })
  levelPercentageThresholds: Record<Level, number>;

  @Column()
  duration: number;

  @Column()
  version: number;

  @Column({ type: "enum", enum: TestCategory, enumName: "test_category_enum" })
  testCategory: TestCategory;

  // ✅ Default false — admin activates manually
  @Column({ default: false })
  isActive: boolean;

  @CreateDateColumn({ type: "timestamp with time zone" })
  createdAt: Date;

  // ✅ Add missing UpdateDateColumn
  @UpdateDateColumn({ type: "timestamp with time zone" })
  updatedAt: Date;
}