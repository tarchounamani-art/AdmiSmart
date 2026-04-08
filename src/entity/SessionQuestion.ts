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
  languageSessionId: number;

  @ManyToOne(() => Session, session => session.languageSessionQuestions, { onDelete: "CASCADE" })
  @JoinColumn({ name: "languageSessionId" })
  languageSession: Session;

  @ManyToOne(() => Question , { onDelete: "CASCADE" })
  question: Question;

  @OneToMany(() => CandidateAnswer, answer => answer.sessionQuestion, { cascade: true })
  languageSessionAnswers: CandidateAnswer[];

 @Column({ type: "int" })
  order: number;
}