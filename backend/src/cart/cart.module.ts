// src/cart/cart.module.ts

import { Module } from '@nestjs/common';
import { CartController } from './cart.controller';
import { CartService } from './cart.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Cart } from './cart.entity';
import { CartItem } from './cart-item.entity';
import { AuthModule } from 'src/auth/auth.module'; // For auth
import { ProductsModule } from 'src/products/products.module'; // For products
import { UsersModule } from 'src/users/users.module'; // For users

@Module({
  imports: [
    TypeOrmModule.forFeature([Cart, CartItem]),
    AuthModule, // Can use JwtAuthGuard
    ProductsModule, // Can find products
    UsersModule, // Can find users
  ],
  controllers: [CartController],
  providers: [CartService],
  exports: [CartService],
})
export class CartModule {}
