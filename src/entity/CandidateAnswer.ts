import { Entity, PrimaryGeneratedColumn, ManyToOne, Column, CreateDateColumn, UpdateDateColumn } from "typeorm";
import { SessionQuestion } from "./SessionQuestion";

@Entity()
export class CandidateAnswer {
  @PrimaryGeneratedColumn("increment")
  id: number;

  // Link to the session question
  @ManyToOne(() => SessionQuestion, sq => sq.languageSessionAnswers, { onDelete: "CASCADE" })
  sessionQuestion: SessionQuestion;

  
  // ✅ Simply store selected option IDs — no relation needed
  // e.g. [3, 5, 7]
  @Column("int", { array: true, nullable: false, default: () => "'{}'" })
  selectedOptionIds: number[];

  // For QROC, WRITING, MEDIA, CONCEPTION
  @Column({ type: "text", nullable: true })
  textAnswer?: string;

  // Optional: store correctness if evaluated
  @Column({ type: "boolean", nullable: true })
  isCorrect?: boolean;

  @CreateDateColumn({ type: "timestamp with time zone" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamp with time zone" })
  updatedAt: Date;
}