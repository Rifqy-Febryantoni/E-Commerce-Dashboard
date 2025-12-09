import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
  IsIn,
} from 'class-validator';

export class RegisterDto {
  // Email must be valid and cannot be empty
  @IsEmail()
  @IsNotEmpty()
  email: string;

  // Password must be a non-empty string and at least 8 characters long
  @IsString()
  @IsNotEmpty()
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  password: string;

  // Role is optional, must be a string, and must be either "customer" or "seller"
  @IsOptional()
  @IsString()
  @IsIn(['customer', 'seller'])
  role?: 'customer' | 'seller';
}
