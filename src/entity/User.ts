import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,ManyToOne,JoinColumn,BeforeInsert } from "typeorm";
import { Role } from "./Role";
import * as bcrypt from "bcrypt";

@Entity()
export class User {

    @PrimaryGeneratedColumn()
    userId: number;

    @Column()
    first_name: string;

    @Column()
    last_name: string;

    @Column()
    password: string;

    @Column({ unique: true })
    email: string;

    @Column({ nullable: true })
    phone: string;

    @CreateDateColumn({ type: "timestamp" })
    date_creation: Date;

    @BeforeInsert()
    async hashPassword() {
        this.password = await bcrypt.hash(this.password, 10);
    }

    @ManyToOne(() => Role, (role) => role.users , { eager: true })
    @JoinColumn({ name: "roleId" })
    role!: Role;
}