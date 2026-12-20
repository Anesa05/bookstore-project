import type { MigrationInterface, QueryRunner } from "typeorm";

export class CreateOrders1797726125179 implements MigrationInterface {
    name = 'CreateOrders1797726125179'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE \`orders\` (
                \`id\` int NOT NULL AUTO_INCREMENT,
                \`user_id\` int NULL,
                \`channel\` enum ('ONLINE', 'IN_STORE') NOT NULL,
                \`fulfillment\` enum ('DELIVERY', 'PICKUP') NOT NULL,
                \`status\` enum (
                    'PENDING',
                    'SHIPPED',
                    'DELIVERED',
                    'READY_FOR_PICKUP',
                    'PICKED_UP',
                    'COMPLETED',
                    'CANCELLED'
                ) NOT NULL DEFAULT 'PENDING',
                \`total\` decimal(10, 2) NOT NULL,
                \`shipping_address\` text NULL,
                \`payment_brand\` varchar(20) NULL,
                \`payment_last4\` char(4) NULL,
                \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                INDEX \`IDX_fbfc1475fc6797244d160068cb\` (\`user_id\`, \`created_at\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
        await queryRunner.query(`
            CREATE TABLE \`order_items\` (
                \`id\` int NOT NULL AUTO_INCREMENT,
                \`order_id\` int NOT NULL,
                \`book_id\` int NOT NULL,
                \`title\` varchar(255) NOT NULL,
                \`quantity\` int UNSIGNED NOT NULL,
                \`unit_price\` decimal(10, 2) NOT NULL,
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
        await queryRunner.query(`
            ALTER TABLE \`orders\`
            ADD CONSTRAINT \`FK_a922b820eeef29ac1c6800e826a\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE \`order_items\`
            ADD CONSTRAINT \`FK_145532db85752b29c57d2b7b1f1\` FOREIGN KEY (\`order_id\`) REFERENCES \`orders\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE \`order_items\`
            ADD CONSTRAINT \`FK_baed643dd2210484ceac5ec81ea\` FOREIGN KEY (\`book_id\`) REFERENCES \`books\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE \`order_items\` DROP FOREIGN KEY \`FK_baed643dd2210484ceac5ec81ea\`
        `);
        await queryRunner.query(`
            ALTER TABLE \`order_items\` DROP FOREIGN KEY \`FK_145532db85752b29c57d2b7b1f1\`
        `);
        await queryRunner.query(`
            ALTER TABLE \`orders\` DROP FOREIGN KEY \`FK_a922b820eeef29ac1c6800e826a\`
        `);
        await queryRunner.query(`
            DROP TABLE \`order_items\`
        `);
        await queryRunner.query(`
            DROP INDEX \`IDX_fbfc1475fc6797244d160068cb\` ON \`orders\`
        `);
        await queryRunner.query(`
            DROP TABLE \`orders\`
        `);
    }

}
