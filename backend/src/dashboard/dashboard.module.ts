import { Module } from '@nestjs/common';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { AuthModule } from 'src/auth/auth.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Order } from 'src/orders/order.entity';
import { OrderItem } from 'src/orders/order-item.entity';
import { Product } from 'src/products/product.entity';

@Module({
  imports: [
    AuthModule, // Import AuthModule so the dashboard can use JWT + Roles guards
    TypeOrmModule.forFeature([Order, OrderItem, Product]),
    // Register the entities needed for dashboard analytics:
    // - Order: to read purchase data
    // - OrderItem: to check item quantities and pricing
    // - Product: to get product info related to sales
  ],
  controllers: [DashboardController], // The controller handling /dashboard routes
  providers: [DashboardService], // The service that performs data calculations
  exports: [DashboardService], // Export service so other modules can reuse it if needed
})
export class DashboardModule {}
