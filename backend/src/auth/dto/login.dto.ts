import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  // Email field must be a valid email and cannot be empty
  @IsEmail()
  @IsNotEmpty()
  email: string;

  // Password must be a string and cannot be empty
  @IsString()
  @IsNotEmpty()
  password: string;
}
