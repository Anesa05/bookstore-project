import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateWishlistItems1797736501091 implements MigrationInterface {
  name = 'CreateWishlistItems1797736501091';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE \`wishlist_items\` (
                \`id\` int NOT NULL AUTO_INCREMENT,
                \`user_id\` int NOT NULL,
                \`book_id\` int NOT NULL,
                \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                UNIQUE INDEX \`IDX_93cdafee12851fb53e2b9863f6\` (\`user_id\`, \`book_id\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
    await queryRunner.query(`
            ALTER TABLE \`wishlist_items\`
            ADD CONSTRAINT \`FK_549f44d8b756e2690deb099f83b\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE \`wishlist_items\`
            ADD CONSTRAINT \`FK_ad1b4393d8e5b58099df9dc8cc2\` FOREIGN KEY (\`book_id\`) REFERENCES \`books\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE \`wishlist_items\` DROP FOREIGN KEY \`FK_ad1b4393d8e5b58099df9dc8cc2\`
        `);
    await queryRunner.query(`
            ALTER TABLE \`wishlist_items\` DROP FOREIGN KEY \`FK_549f44d8b756e2690deb099f83b\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_93cdafee12851fb53e2b9863f6\` ON \`wishlist_items\`
        `);
    await queryRunner.query(`
            DROP TABLE \`wishlist_items\`
        `);
  }
}
