// src/entity/User.ts
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  BeforeInsert,
  OneToOne
} from "typeorm";
import { Role } from "./Role";
import * as bcrypt from "bcrypt";
import { Candidat } from "./Candidat";

@Entity()
export class User {

  @PrimaryGeneratedColumn()
  userId: number;

  @Column()
  first_name: string;

  @Column()
  last_name: string;

  @Column({ nullable: true, select: false })
  password: string;

  @Column({ unique: true })
  email: string;

  @Column({ nullable: true })
  phone: string;

  @CreateDateColumn({ type: "timestamp" })
  date_creation: Date;

  @BeforeInsert()
  async hashPassword() {
    if (this.password) {
      this.password = await bcrypt.hash(this.password, 10);
    }
  }

  @ManyToOne(() => Role, (role) => role.users, { eager: true })
  @JoinColumn({ name: "roleId" })
  role!: Role;

  @Column({ nullable: true, unique: true })
  googleId: string;

  // ✅ New relation to Candidat
  @OneToOne(() => Candidat, (candidat: Candidat) => candidat.user)
  candidat?: Candidat;
}