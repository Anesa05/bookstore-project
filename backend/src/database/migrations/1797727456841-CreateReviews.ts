import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateReviews1797727456841 implements MigrationInterface {
  name = 'CreateReviews1797727456841';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE \`reviews\` (
                \`id\` int NOT NULL AUTO_INCREMENT,
                \`user_id\` int NOT NULL,
                \`book_id\` int NOT NULL,
                \`rating\` tinyint UNSIGNED NOT NULL,
                \`comment\` text NULL,
                \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                INDEX \`IDX_7da063410c8d3aa198bccebba9\` (\`book_id\`, \`created_at\`),
                UNIQUE INDEX \`IDX_a6f5cc54754d7ef87af25accb7\` (\`user_id\`, \`book_id\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
    await queryRunner.query(`
            ALTER TABLE \`reviews\`
            ADD CONSTRAINT \`FK_728447781a30bc3fcfe5c2f1cdf\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE \`reviews\`
            ADD CONSTRAINT \`FK_1259866c6ef3e58270e2ff6abfd\` FOREIGN KEY (\`book_id\`) REFERENCES \`books\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE \`reviews\` DROP FOREIGN KEY \`FK_1259866c6ef3e58270e2ff6abfd\`
        `);
    await queryRunner.query(`
            ALTER TABLE \`reviews\` DROP FOREIGN KEY \`FK_728447781a30bc3fcfe5c2f1cdf\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_a6f5cc54754d7ef87af25accb7\` ON \`reviews\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_7da063410c8d3aa198bccebba9\` ON \`reviews\`
        `);
    await queryRunner.query(`
            DROP TABLE \`reviews\`
        `);
  }
}
