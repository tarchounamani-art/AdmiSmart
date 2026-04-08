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
import { TestLanguageConfig } from "./TestLanguageConfig";
import { SessionQuestion } from "./SessionQuestion";

@Entity()
export class Session {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Candidat, (c) => c.testLanguageSessions, {
    nullable: false,
    onDelete: "CASCADE",
  })
  candidat: Candidat;

  @OneToMany(() => SessionQuestion, sq => sq.languageSession, { cascade: true })
  languageSessionQuestions: SessionQuestion[];

  // ✅ Add enumName for consistency
  @Column({ type: "enum", enum: Language, enumName: "language_enum", nullable: true })
  language: Language;

  @ManyToOne(() => TestLanguageConfig, { nullable: false })
  config: TestLanguageConfig;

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