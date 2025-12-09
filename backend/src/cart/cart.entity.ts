import {
  Entity,
  PrimaryGeneratedColumn,
  OneToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { User } from '../users/user.entity';
import { CartItem } from './cart-item.entity';

@Entity('carts')
export class Cart {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // A Cart is owned by one User
  @OneToOne(() => User)
  @JoinColumn()
  user: User;

  // A Cart has many CartItems
  @OneToMany(() => CartItem, (cartItem) => cartItem.cart, {
    cascade: true, // Auto-save cart items
  })
  items: CartItem[];
}
