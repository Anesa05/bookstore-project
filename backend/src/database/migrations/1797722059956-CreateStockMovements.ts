import type { MigrationInterface, QueryRunner } from "typeorm";

export class CreateStockMovements1797722059956 implements MigrationInterface {
    name = 'CreateStockMovements1797722059956'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE \`stock_movements\` (
                \`id\` int NOT NULL AUTO_INCREMENT,
                \`book_id\` int NOT NULL,
                \`change\` int NOT NULL,
                \`stock_after\` int UNSIGNED NOT NULL,
                \`reason\` enum ('DELIVERY', 'SALE', 'CORRECTION', 'RETURN') NOT NULL,
                \`note\` varchar(255) NULL,
                \`user_id\` int NULL,
                \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                INDEX \`IDX_26471dcc68aa729ad0ceee9ff4\` (\`book_id\`, \`created_at\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
        await queryRunner.query(`
            ALTER TABLE \`stock_movements\`
            ADD CONSTRAINT \`FK_d07ba723fc8aa81b60bffd1078d\` FOREIGN KEY (\`book_id\`) REFERENCES \`books\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE \`stock_movements\`
            ADD CONSTRAINT \`FK_d7fedfd6ee0f4a06648c48631c6\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
        // Books that already exist get one opening row, so each book's
        // history adds up to its current stock from day one.
        await queryRunner.query(`
            INSERT INTO \`stock_movements\` (\`book_id\`, \`change\`, \`stock_after\`, \`reason\`, \`note\`)
            SELECT \`id\`, \`stock\`, \`stock\`, 'CORRECTION', 'Opening balance'
            FROM \`books\`
            WHERE \`stock\` > 0
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE \`stock_movements\` DROP FOREIGN KEY \`FK_d7fedfd6ee0f4a06648c48631c6\`
        `);
        await queryRunner.query(`
            ALTER TABLE \`stock_movements\` DROP FOREIGN KEY \`FK_d07ba723fc8aa81b60bffd1078d\`
        `);
        await queryRunner.query(`
            DROP INDEX \`IDX_26471dcc68aa729ad0ceee9ff4\` ON \`stock_movements\`
        `);
        await queryRunner.query(`
            DROP TABLE \`stock_movements\`
        `);
    }

}
