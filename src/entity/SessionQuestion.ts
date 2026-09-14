import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  Column,
  OneToMany,
  JoinColumn,
} from "typeorm";
import { Session } from "./Session";
import { Question } from "./Question";
import { CandidateAnswer } from "./CandidateAnswer";

@Entity()
export class SessionQuestion {
  @PrimaryGeneratedColumn()
  id: number;


  @Column()
  sessionId: number;

  @ManyToOne(() => Session, session => session.sessionQuestions, { onDelete: "CASCADE" })
  @JoinColumn({ name: "sessionId" })
  session: Session;

  @ManyToOne(() => Question , { onDelete: "CASCADE" })
  question: Question;

  @OneToMany(() => CandidateAnswer, answer => answer.sessionQuestion, { cascade: true })
  SessionAnswers: CandidateAnswer[];

 @Column({ type: "int" })
  order: number;
}