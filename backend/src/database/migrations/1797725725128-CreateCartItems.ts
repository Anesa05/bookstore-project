import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCartItems1797725725128 implements MigrationInterface {
  name = 'CreateCartItems1797725725128';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE \`cart_items\` (
                \`id\` int NOT NULL AUTO_INCREMENT,
                \`user_id\` int NOT NULL,
                \`book_id\` int NOT NULL,
                \`quantity\` int UNSIGNED NOT NULL,
                \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                UNIQUE INDEX \`IDX_3d7bd86224c67060112b1e5f5a\` (\`user_id\`, \`book_id\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
    await queryRunner.query(`
            ALTER TABLE \`cart_items\`
            ADD CONSTRAINT \`FK_b7213c20c1ecdc6597abc8f1212\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE \`cart_items\`
            ADD CONSTRAINT \`FK_a25523db6e07783ee3343102834\` FOREIGN KEY (\`book_id\`) REFERENCES \`books\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE \`cart_items\` DROP FOREIGN KEY \`FK_a25523db6e07783ee3343102834\`
        `);
    await queryRunner.query(`
            ALTER TABLE \`cart_items\` DROP FOREIGN KEY \`FK_b7213c20c1ecdc6597abc8f1212\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_3d7bd86224c67060112b1e5f5a\` ON \`cart_items\`
        `);
    await queryRunner.query(`
            DROP TABLE \`cart_items\`
        `);
  }
}
