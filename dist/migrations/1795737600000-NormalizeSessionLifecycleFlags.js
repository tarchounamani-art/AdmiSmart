"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NormalizeSessionLifecycleFlags1795737600000 = void 0;
class NormalizeSessionLifecycleFlags1795737600000 {
    constructor() {
        this.name = "NormalizeSessionLifecycleFlags1795737600000";
    }
    async up(queryRunner) {
        await queryRunner.query(`
      UPDATE "session"
      SET "completed" = false
      WHERE "status" IN ('ABANDONED', 'EXPIRED')
        AND "completed" = true
    `);
        await queryRunner.query(`
      UPDATE "session"
      SET "completed" = true
      WHERE "status" = 'COMPLETED'
        AND "completed" = false
    `);
    }
    async down(_queryRunner) {
        // Lifecycle status remains authoritative; no safe inverse for flag values.
    }
}
exports.NormalizeSessionLifecycleFlags1795737600000 = NormalizeSessionLifecycleFlags1795737600000;
