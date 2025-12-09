import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { Order } from './order.entity';
import { Product } from '../products/product.entity';

@Entity('order_items') // Map this class to the 'order_items' table
export class OrderItem {
  @PrimaryGeneratedColumn('uuid') // Primary key with UUID type
  id: string;

  @Column('int') // Quantity of this product in the order
  quantity: number;

  @Column('decimal')
  // Price of the product at the time of purchase
  // Useful because product price may change later
  price: number;

  @ManyToOne(() => Order, (order) => order.items, { onDelete: 'CASCADE' })
  // Many order items belong to one order
  // If the order is deleted, all its items are also deleted
  order: Order;

  @ManyToOne(() => Product, { onDelete: 'SET NULL' })
  // Many order items can refer to one product
  // If the product is deleted, set this field to NULL instead of deleting the order item
  product: Product;
}
