import { Entity, Column, PrimaryGeneratedColumn, BeforeInsert } from 'typeorm';
import * as bcrypt from 'bcrypt'; // Library to securely hash passwords

@Entity('users') // Maps this class to a table named 'users'
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string; // Unique identifier for each user, automatically generated as UUID

  @Column({ unique: true })
  email: string;
  // User's email, must be unique
  // Used for login, notifications, and identifying users

  @Column()
  password: string;
  // Stores hashed password
  // Never store raw passwords for security reasons

  @Column({ default: 'customer' })
  role: string;
  // Role determines access permissions (customer vs seller)
  // Default is 'customer'; can be elevated to 'seller' if needed

  @Column('text', { nullable: true })
  //store the refresh token in the database so we can verify it later.
  //For security, we store a hash of the token, not the token itself
  currentHashedRefreshToken: string | null;

  @BeforeInsert()
  async hashPassword() {
    // Automatically runs before saving a new user
    // Hashes the password using bcrypt with 10 salt rounds
    // Ensures passwords are stored securely in the DB
    this.password = await bcrypt.hash(this.password, 10);
  }
}
