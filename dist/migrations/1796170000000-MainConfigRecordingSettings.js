"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MainConfigRecordingSettings1796170000000 = void 0;
class MainConfigRecordingSettings1796170000000 {
    constructor() {
        this.name = "MainConfigRecordingSettings1796170000000";
    }
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "config_main" ADD COLUMN IF NOT EXISTS "mediaType" character varying NOT NULL DEFAULT 'VIDEO'`);
        await queryRunner.query(`ALTER TABLE "config_main" ADD COLUMN IF NOT EXISTS "minDurationSeconds" integer NOT NULL DEFAULT 10`);
        await queryRunner.query(`ALTER TABLE "config_main" ADD COLUMN IF NOT EXISTS "maxDurationSeconds" integer NOT NULL DEFAULT 120`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "config_main" DROP COLUMN IF EXISTS "maxDurationSeconds"`);
        await queryRunner.query(`ALTER TABLE "config_main" DROP COLUMN IF EXISTS "minDurationSeconds"`);
        await queryRunner.query(`ALTER TABLE "config_main" DROP COLUMN IF EXISTS "mediaType"`);
    }
}
exports.MainConfigRecordingSettings1796170000000 = MainConfigRecordingSettings1796170000000;
