import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module.js';
import { AuthorsModule } from './authors/authors.module.js';
import { BooksModule } from './books/books.module.js';
import { CartModule } from './cart/cart.module.js';
import { databaseOptions } from './database/database-options.js';
import { DashboardModule } from './dashboard/dashboard.module.js';
import { HealthController } from './health/health.controller.js';
import { WishlistModule } from './wishlist/wishlist.module.js';
import { GenresModule } from './genres/genres.module.js';
import { OrdersModule } from './orders/orders.module.js';
import { ReviewsModule } from './reviews/reviews.module.js';
import { StockModule } from './stock/stock.module.js';
import { UsersModule } from './users/users.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      // ConfigModule has loaded .env into process.env by the time this runs
      useFactory: () => ({
        ...databaseOptions(),
        autoLoadEntities: true,
        // Applies any new migrations when the app starts
        migrationsRun: true,
      }),
    }),
    UsersModule,
    AuthModule,
    AuthorsModule,
    GenresModule,
    BooksModule,
    StockModule,
    CartModule,
    OrdersModule,
    ReviewsModule,
    DashboardModule,
    WishlistModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
