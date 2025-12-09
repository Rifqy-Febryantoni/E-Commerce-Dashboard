import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { join } from 'path';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ProductsModule } from './products/products.module';
import { CartModule } from './cart/cart.module';
import { MailerModule } from '@nestjs-modules/mailer';
import { OrdersModule } from './orders/orders.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { ScheduleModule } from '@nestjs/schedule';
import { TasksModule } from './tasks/tasks.module';

@Module({
  imports: [
    // Load environment variables globally (from .env file)
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    // Configure TypeORM dynamically
    TypeOrmModule.forRoot({
      type: 'sqlite',
      database: join(__dirname, '..', 'database.sqlite'),
      entities: [join(__dirname, '**', '*.entity.{ts,js}')],
      synchronize: true,
    }),

    // Feature modules
    AuthModule, // Authentication (JWT, login, roles)
    UsersModule, // User management
    ProductsModule, // Products & product images
    CartModule, // Cart & cart items
    OrdersModule, // Orders & checkout
    DashboardModule, // Seller dashboard analytics
    TasksModule, // Scheduled tasks like weekly reports

    // Scheduler module for cron jobs
    ScheduleModule.forRoot(),

    // Mailer configuration (dynamic via env)
    MailerModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        transport: {
          host: 'smtp.gmail.com', // Gmail SMTP
          secure: true, // Use SSL
          auth: {
            user: configService.get<string>('MAIL_USER'), // Env variable
            pass: configService.get<string>('MAIL_PASS'), // Env variable
          },
        },
        defaults: {
          from: '"No Reply" <noreply@example.com>', // Default sender
        },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
