import { Entity, PrimaryGeneratedColumn, ManyToOne, Column, CreateDateColumn, UpdateDateColumn } from "typeorm";
import { SessionQuestion } from "./SessionQuestion";
import { MediaType } from "../enums/MediaType";
import { TranscriptionStatus } from "../enums/TranscriptionStatus";

@Entity()
export class CandidateAnswer {
  @PrimaryGeneratedColumn("increment")
  id: number;

  // Link to the session question
  @ManyToOne(() => SessionQuestion, sq => sq.SessionAnswers, { onDelete: "CASCADE" })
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

  @Column({ type: "text", nullable: true })
  mediaUrl: string | null;

  @Column({
    type: "enum",
    enum: MediaType,
    enumName: "candidate_answer_media_type_enum",
    nullable: true,
  })
  mediaType: MediaType | null;

  @Column({ type: "text", nullable: true })
  mimeType: string | null;

  @Column({ type: "float", nullable: true })
  mediaDuration: number | null;

  @Column({ type: "text", nullable: true })
  transcription: string | null;

  @Column({ type: "float", nullable: true })
  transcriptionPrecision: number | null;

  @Column({ type: "jsonb", nullable: true })
  aiEvaluation: { score: number; feedback: string } | null;

  @Column({
    type: "enum",
    enum: TranscriptionStatus,
    enumName: "candidate_answer_transcription_status_enum",
    nullable: true,
  })
  transcriptionStatus: TranscriptionStatus | null;

  @CreateDateColumn({ type: "timestamp with time zone" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamp with time zone" })
  updatedAt: Date;
}