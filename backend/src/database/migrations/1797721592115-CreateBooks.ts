import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateBooks1797721592115 implements MigrationInterface {
  name = 'CreateBooks1797721592115';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE \`books\` (
                \`id\` int NOT NULL AUTO_INCREMENT,
                \`title\` varchar(255) NOT NULL,
                \`isbn\` varchar(13) NOT NULL,
                \`description\` text NULL,
                \`price\` decimal(10, 2) NOT NULL,
                \`stock\` int UNSIGNED NOT NULL DEFAULT '0',
                \`low_stock_threshold\` int UNSIGNED NOT NULL DEFAULT '5',
                \`shelf_location\` varchar(50) NULL,
                \`cover_url\` varchar(500) NULL,
                \`published_year\` smallint NULL,
                \`author_id\` int NOT NULL,
                \`genre_id\` int NOT NULL,
                \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                UNIQUE INDEX \`IDX_54337dc30d9bb2c3fadebc6909\` (\`isbn\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
    await queryRunner.query(`
            ALTER TABLE \`books\`
            ADD CONSTRAINT \`FK_1056dbee4616479f7d562c562df\` FOREIGN KEY (\`author_id\`) REFERENCES \`authors\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE \`books\`
            ADD CONSTRAINT \`FK_3b94b035d80d7564abd012014c8\` FOREIGN KEY (\`genre_id\`) REFERENCES \`genres\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE \`books\` DROP FOREIGN KEY \`FK_3b94b035d80d7564abd012014c8\`
        `);
    await queryRunner.query(`
            ALTER TABLE \`books\` DROP FOREIGN KEY \`FK_1056dbee4616479f7d562c562df\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_54337dc30d9bb2c3fadebc6909\` ON \`books\`
        `);
    await queryRunner.query(`
            DROP TABLE \`books\`
        `);
  }
}
