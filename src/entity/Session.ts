import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany
} from "typeorm";
import { Candidat } from "./Candidat";
import { Language } from "../enums/Language";
import { Level } from "../enums/Level";
import { Config } from "./Config";
import { ConfigMain } from "./ConfigMain";
import { SessionQuestion } from "./SessionQuestion";
import { TestCategory } from "../enums/TestCategory";

export interface SessionProgramSnapshot {
  id: number;
  name: string;
  description?: string | null;
  createdAt?: Date | string | null;
  updatedAt?: Date | string | null;
  dimensions: {
    id: number;
    name: string;
    weight: number;
    description?: string | null;
    criteria: {
      id: number;
      name: string;
      description?: string | null;
      weight: number;
      order: number;
      isActive: boolean;
    }[];
  }[];
}

@Entity()
export class Session {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Candidat, (c) => c.sessions, {
    nullable: false,
    onDelete: "CASCADE",
  })
  candidat: Candidat;

  @OneToMany(() => SessionQuestion, sq => sq.session, { cascade: true })
  sessionQuestions: SessionQuestion[];

  // ✅ Add enumName for consistency
  @Column({ type: "enum", enum: Language, enumName: "language_enum", nullable: true })
  language: Language;

  @Column({ type: "enum", enum: TestCategory, enumName: "test_category_enum" })
  testCategory: TestCategory;

  @ManyToOne(() => Config, { nullable: true, onDelete: "SET NULL" })
  config?: Config;

  @ManyToOne(() => ConfigMain, { nullable: true, onDelete: "SET NULL" })
  configMain?: ConfigMain;

  @Column({ type: "jsonb", nullable: true })
  programSnapshot: SessionProgramSnapshot | null;

  @Column({ type: "boolean", default: false })
  completed: boolean;


  @Column({ type: "float", nullable: true })
  CECRL_Score: number | null;

  // ✅ Add enumName
  @Column({ type: "enum", enum: Level, enumName: "level_enum", nullable: true })
  CECRL_LEVEL: Level | null;


  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}