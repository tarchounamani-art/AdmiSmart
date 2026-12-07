"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SessionLifecycle1795564800000 = void 0;
class SessionLifecycle1795564800000 {
    constructor() {
        this.name = "SessionLifecycle1795564800000";
    }
    async up(queryRunner) {
        await queryRunner.query(`DO $$ BEGIN
      CREATE TYPE "session_status_enum" AS ENUM ('IN_PROGRESS', 'COMPLETED', 'ABANDONED', 'EXPIRED');
    EXCEPTION
      WHEN duplicate_object THEN null;
    END $$`);
        await queryRunner.query(`ALTER TABLE "session" ADD COLUMN IF NOT EXISTS "status" "session_status_enum" NOT NULL DEFAULT 'IN_PROGRESS'`);
        await queryRunner.query(`ALTER TABLE "session" ADD COLUMN IF NOT EXISTS "startedAt" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "session" ADD COLUMN IF NOT EXISTS "expiresAt" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "session" ADD COLUMN IF NOT EXISTS "abandonedAt" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`UPDATE "session" SET "startedAt" = "createdAt" WHERE "startedAt" IS NULL`);
        await queryRunner.query(`UPDATE "session" SET "status" = 'COMPLETED' WHERE "completed" = true AND "status" = 'IN_PROGRESS'`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "session" DROP COLUMN IF EXISTS "abandonedAt"`);
        await queryRunner.query(`ALTER TABLE "session" DROP COLUMN IF EXISTS "expiresAt"`);
        await queryRunner.query(`ALTER TABLE "session" DROP COLUMN IF EXISTS "startedAt"`);
        await queryRunner.query(`ALTER TABLE "session" DROP COLUMN IF EXISTS "status"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "session_status_enum"`);
    }
}
exports.SessionLifecycle1795564800000 = SessionLifecycle1795564800000;
