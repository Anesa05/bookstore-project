import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAuthorsAndGenres1797721301265 implements MigrationInterface {
  name = 'CreateAuthorsAndGenres1797721301265';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE \`authors\` (
                \`id\` int NOT NULL AUTO_INCREMENT,
                \`name\` varchar(150) NOT NULL,
                \`bio\` text NULL,
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
    await queryRunner.query(`
            CREATE TABLE \`genres\` (
                \`id\` int NOT NULL AUTO_INCREMENT,
                \`name\` varchar(50) NOT NULL,
                UNIQUE INDEX \`IDX_f105f8230a83b86a346427de94\` (\`name\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            DROP INDEX \`IDX_f105f8230a83b86a346427de94\` ON \`genres\`
        `);
    await queryRunner.query(`
            DROP TABLE \`genres\`
        `);
    await queryRunner.query(`
            DROP TABLE \`authors\`
        `);
  }
}
