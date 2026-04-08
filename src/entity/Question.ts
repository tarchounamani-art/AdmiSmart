// src/entity/BankQuestion.ts
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn
} from "typeorm";
import { Language } from "../enums/Language";
import { Level } from "../enums/Level";
import { QuestionType } from "../enums/QuestionType";
import { QuestionCategory } from "../enums/QuestionCategory";
import { QuestionOption } from "./QuestionOption";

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

  @Column({ type: "enum", enum: QuestionCategory, enumName: "question_category_enum" })
  questionCategory: QuestionCategory;

  @Column({ nullable: true })
  program?: string;

  @OneToMany(() => QuestionOption, option => option.question, { cascade: true })
  options: QuestionOption[];


  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}