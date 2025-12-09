import { Module } from '@nestjs/common';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Order } from './order.entity';
import { OrderItem } from './order-item.entity';
import { AuthModule } from 'src/auth/auth.module';
import { UsersModule } from 'src/users/users.module';
import { ProductsModule } from 'src/products/products.module';
import { CartModule } from 'src/cart/cart.module';
import { Product } from 'src/products/product.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Order, OrderItem, Product]),
    // Registers the entities so the service can query orders, order items, and products

    AuthModule, // Needed for JWT + Roles guards
    UsersModule, // To access user data when creating orders
    ProductsModule, // To check product stock and details
    CartModule, // To pull items from the user's cart during checkout
  ],
  controllers: [OrdersController], // Handles HTTP routes for orders
  providers: [OrdersService], // Contains business logic for order handling
})
export class OrdersModule {}
