// src/entity/QuestionOption.ts
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn
} from "typeorm";
import { Question } from "./Question";

@Entity()
export class QuestionOption {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  text: string;

  @Column({ default: false, select: false })
  isCorrect: boolean;

  @ManyToOne(() => Question, question => question.options, { onDelete: "CASCADE" })
  question: Question;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}