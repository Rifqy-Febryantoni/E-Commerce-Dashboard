import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { Cart } from './cart.entity';
import { Product } from '../products/product.entity';

@Entity('cart_items')
export class CartItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('int')
  quantity: number;

  // A CartItem belongs to one Cart
  @ManyToOne(() => Cart, (cart) => cart.items, {
    onDelete: 'CASCADE', // Delete item if cart is deleted
  })
  cart: Cart;

  // A CartItem references one Product
  @ManyToOne(() => Product, {
    eager: true,
    onDelete: 'SET NULL', // Automatically load the product info
  })
  product: Product;
}
