import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateUsers1766140000000 implements MigrationInterface {
  name = 'CreateUsers1766140000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Baseline: databases made before migrations (with synchronize: true)
    // already have this table. Adopt it instead of failing.
    if (await queryRunner.hasTable('users')) return;

    await queryRunner.query(`
            CREATE TABLE \`users\` (
                \`id\` int NOT NULL AUTO_INCREMENT,
                \`name\` varchar(100) NOT NULL,
                \`email\` varchar(255) NOT NULL,
                \`username\` varchar(50) NULL,
                \`password_hash\` varchar(255) NOT NULL,
                \`role\` enum ('ADMIN', 'CUSTOMER') NOT NULL DEFAULT 'CUSTOMER',
                \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                UNIQUE INDEX \`IDX_97672ac88f789774dd47f7c8be\` (\`email\`),
                UNIQUE INDEX \`IDX_fe0bb3f6520ee0469504521e71\` (\`username\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            DROP INDEX \`IDX_fe0bb3f6520ee0469504521e71\` ON \`users\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_97672ac88f789774dd47f7c8be\` ON \`users\`
        `);
    await queryRunner.query(`
            DROP TABLE \`users\`
        `);
  }
}
