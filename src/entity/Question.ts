// src/entity/BankQuestion.ts
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn
} from "typeorm";

import { Level } from "../enums/Level";
import { QuestionType } from "../enums/QuestionType";

import { QuestionOption } from "./QuestionOption";
import { Language } from "../enums/Language";
import { TestCategory } from "../enums/TestCategory";

@Entity()
export class Question {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  text: string;

  @Column({ type: "enum", enum: Language, enumName: "language_enum" })
  language: Language;

  @Column({ type: "enum", enum: Level, enumName: "level_enum" })
  languageLevel: Level;

  @Column({ type: "enum", enum: QuestionType, enumName: "question_type_enum" })
  questionType: QuestionType;

  @Column({ type: "enum", enum: TestCategory, enumName: "question_category_enum" })
  questionCategory: TestCategory;

  @Column({ nullable: true })
  program?: string;

  @OneToMany(() => QuestionOption, option => option.question, { cascade: true })
  options: QuestionOption[];

  @Column()
  difficulty: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}