import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './user.entity';
@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    // Injects TypeORM repository for User entity to perform DB operations
  ) {}

  // Find a user by their unique ID
  async findOneById(id: string): Promise<User | null> {
    // Returns a User object if found, otherwise null
    // Useful for authentication, authorization, or fetching profile info
    return this.usersRepository.findOne({ where: { id } });
  }

  // Find a user by their unique email
  async findOneByEmail(email: string): Promise<User | null> {
    // Returns a User object if found, otherwise null
    // Often used during login or checking for duplicate email during registration
    return this.usersRepository.findOne({ where: { email } });
  }

  // Create a new user record
  async create(userData: Partial<User>): Promise<User> {
    // Partial<User> allows passing only some fields (like email, password, name)
    const newUser = this.usersRepository.create(userData);
    // Prepares a new entity instance without saving yet
    return this.usersRepository.save(newUser);
    // Persists the new user to the database and returns the saved entity
  }

  async update(id: string, attrs: Partial<User>) {
    // Find the existing user by ID
    const user = await this.findOneById(id);

    // If no user is found, throw an error (can be replaced with HttpException if needed)
    if (!user) {
      throw new Error('User not found');
    }

    // Merge the provided attributes into the existing user entity
    // Object.assign helps update only the specified fields without overwriting the entire object
    Object.assign(user, attrs);

    // Save the updated user entity back to the database
    return this.usersRepository.save(user);
  }
}
