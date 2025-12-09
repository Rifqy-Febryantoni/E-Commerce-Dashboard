import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './user.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([User]),
    // Registers the User entity repository so it can be injected into services
  ],
  providers: [UsersService],
  // UsersService is the main service handling user-related operations
  exports: [UsersService],
  // Export UsersService so other modules (like AuthModule or OrdersModule) can use it
})
export class UsersModule {}
