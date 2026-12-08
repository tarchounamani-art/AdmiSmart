import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  BeforeInsert,
} from "typeorm";
import { Candidat } from "./Candidat";
import { Language } from "../enums/Language";
import { Level } from "../enums/Level";
import { Config } from "./Config";
import { ConfigMain } from "./ConfigMain";
import { SessionQuestion } from "./SessionQuestion";
import { TestCategory } from "../enums/TestCategory";
import { SessionStatus } from "../enums/SessionStatus";
import { MainTestEvaluationStatus } from "../enums/MainTestEvaluationStatus";
import { QuestionType } from "../enums/QuestionType";

export interface MainTestCriterionEvaluation {
  criterionId: number;
  criterionName: string;
  score: number | null;
  weight: number;
  status: string;
  feedback: string | null;
  evidence?: string[];
}

export interface MainTestQuestionEvaluation {
  sessionQuestionId: number;
  candidateAnswerId: number | null;
  questionType: QuestionType;
  score: number | null;
  questionWeight?: number | null;
  feedback: string | null;
  evidence: string[];
  criterionEvaluations: MainTestCriterionEvaluation[];
  strengths?: string[];
  improvements?: string[];
  evaluationStatus: MainTestEvaluationStatus;
}

export interface MainTestQuestionCriteriaMapping {
  sessionQuestionId: number;
  criterionIds: number[];
}

export interface MainTestDimensionEvaluation {
  dimensionId: number;
  dimensionName: string;
  score: number | null;
  weight: number;
  criterionScores: MainTestCriterionEvaluation[];
}

export interface MainTestEvaluation {
  evaluationStatus: MainTestEvaluationStatus;
  evaluatedAt: string | null;
  globalScore: number | null;
  questionCriteriaMappings: MainTestQuestionCriteriaMapping[];
  questionResults: MainTestQuestionEvaluation[];
  criterionScores: MainTestCriterionEvaluation[];
  dimensionScores: MainTestDimensionEvaluation[];
  strengths: string[];
  improvements: string[];
  juryStatus: string;
  juryComment: string | null;
  juryScore: number | null;
}

export function createInitialMainTestEvaluation(): MainTestEvaluation {
  return {
    evaluationStatus: MainTestEvaluationStatus.PENDING,
    evaluatedAt: null,
    globalScore: null,
    questionCriteriaMappings: [],
    questionResults: [],
    criterionScores: [],
    dimensionScores: [],
    strengths: [],
    improvements: [],
    juryStatus: "PENDING",
    juryComment: null,
    juryScore: null,
  };
}

/**
 * Frozen copy of the program configuration used to generate a MAIN_TEST session.
 * Sent to the AI service, stored on the session and used later for evaluation:
 * never rebuilt from the current program tables.
 */
export interface SnapshotCriterion {
  programId: number;
  dimensionId: number;
  criterionId: number;
  /** ProgramDimensionCriterion.criteriaWeight: weight of the criterion inside its dimension for this program */
  criteriaWeight: number;
  order: number;
  isActive: boolean;
  criterion: {
    id: number;
    name: string;
    description: string | null;
    isActive: boolean;
  };
}

export interface SnapshotProgramDimension {
  programId: number;
  dimensionId: number;
  /** ProgramDimension.dimensionWeight: weight of the dimension for this program */
  dimensionWeight: number;
  /** Copies of dimension.name / dimension.description at snapshot time */
  dimensionName: string;
  dimensionDescription: string | null;
  dimension: {
    id: number;
    name: string;
    description: string | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
  };
  criteria: SnapshotCriterion[];
}

export interface SessionProgramSnapshot {
  id: number;
  name: string;
  description: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  programDimensions: SnapshotProgramDimension[];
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

  @Column({ type: "jsonb", nullable: true })
  mainTestEvaluation: MainTestEvaluation | null;

  @Column({ type: "boolean", default: false })
  completed: boolean;

  @Column({
    type: "enum",
    enum: SessionStatus,
    enumName: "session_status_enum",
    default: SessionStatus.IN_PROGRESS,
  })
  status: SessionStatus;

  @Column({ type: "timestamp with time zone", nullable: true })
  startedAt: Date | null;

  @Column({ type: "timestamp with time zone", nullable: true })
  expiresAt: Date | null;

  @Column({ type: "timestamp with time zone", nullable: true })
  abandonedAt: Date | null;


  @Column({ type: "float", nullable: true })
  CECRL_Score: number | null;

  // ✅ Add enumName
  @Column({ type: "enum", enum: Level, enumName: "level_enum", nullable: true })
  CECRL_LEVEL: Level | null;


  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @BeforeInsert()
  initializeMainTestEvaluation(): void {
    if (this.testCategory === TestCategory.MAIN_TEST) {
      this.mainTestEvaluation ??= createInitialMainTestEvaluation();
      return;
    }

    this.mainTestEvaluation = null;
  }
}