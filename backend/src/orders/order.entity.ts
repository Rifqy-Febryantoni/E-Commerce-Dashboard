// src/orders/order.entity.ts
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { User } from '../users/user.entity';
import { OrderItem } from './order-item.entity';

@Entity('orders') // Map this class to the 'orders' table in the database
export class Order {
  @PrimaryGeneratedColumn('uuid') // Primary key with UUID type
  id: string;

  @Column() // Column to store shipping address as string
  shippingAddress: string;

  @Column('decimal') // Column to store total price (decimal type for money)
  totalPrice: number;

  @Column({ default: 'pending' })
  // Order status with default 'pending'
  // Possible values: pending, processing, shipped, delivered
  status: string;

  @Column({ type: 'datetime', default: () => 'CURRENT_TIMESTAMP' })
  // Timestamp when order was created
  createdAt: Date;

  @ManyToOne(() => User)
  // Many orders can belong to one user
  // Creates a foreign key relationship to the 'users' table
  user: User;

  @OneToMany(() => OrderItem, (item) => item.order, { cascade: true })
  // One order can have many order items
  // 'cascade: true' ensures that related order items are saved/updated/deleted automatically with the order
  items: OrderItem[];
}
