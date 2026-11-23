// src/entity/Candidat.ts
import {
  Entity,
  Column,
  OneToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  PrimaryColumn,
} from "typeorm";
import { User } from "./User";
import { Level } from "../enums/Level";
import { Session } from "./Session";

@Entity()
export class Candidat {
  @PrimaryColumn()
  userId: number;


  // ✅ Link to User (mandatory)
  @OneToOne(() => User, (user) => user.candidat, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "userId" })
  user: User;

  /* ---------- PROFILE INFO ---------- */
  // Candidate's area of interest (e.g. "Web development"), sent to the AI to contextualise MAIN_TEST questions.
  @Column({ type: "text", nullable: true })
  interest: string | null;

  @Column({ nullable: true })
  educationLevel: string;

  /* ---------- CECRL RESULTS ---------- */
  @Column({ type: "enum", enum: Level, nullable: true, enumName: "level_enum" })
  CECRL_EN_LEVEL: Level | null;

  @Column({ type: "float", nullable: true })
  CECRL_EN_SCORE: number;

  @Column({ type: "enum", enum: Level, nullable: true, enumName: "level_enum" })
  CECRL_FR_LEVEL: Level | null;

  @Column({ type: "float", nullable: true })
  CECRL_FR_SCORE: number;

  /* ---------- TEST SYSTEM ---------- */
  @Column({ type: "float", nullable: true })
  AI_SCORE: number;

  @Column({ type: "float", nullable: true })
  JURY_SCORE: number;

  @Column({ type: "float", nullable: true })
  FINAL_SCORE: number;

  /* ---------- FLAGS ---------- */
  @Column({ default: false })
  CECRL_EN_COMPLETED: boolean;

  @Column({ default: false })
  CECRL_FR_COMPLETED: boolean;

  @Column({ default: false })
  MAIN_TEST_COMPLETED: boolean;

  /* ---------- RELATIONS ---------- */
  @OneToMany(() => Session, s => s.candidat)
  sessions: Session[];

  /* ---------- TIMESTAMPS ---------- */
  @CreateDateColumn({ type: "timestamp with time zone" })
  CREATED_AT: Date;

  @UpdateDateColumn({ type: "timestamp with time zone" })
  UPDATED_AT: Date;
}