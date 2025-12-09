import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
  Req,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenGuard } from './guards/refreshToken.guard';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

@Controller('auth') // Base route: /auth
export class AuthController {
  constructor(private authService: AuthService) {}

  // --- REGISTER ENDPOINT ---
  @Post('register')
  @HttpCode(HttpStatus.CREATED) // Returns 201 CREATED on success
  async register(@Body() registerDto: RegisterDto) {
    // Delegates user creation and token generation to the service layer
    return this.authService.register(registerDto);
  }

  // --- LOGIN ENDPOINT ---
  @Post('login')
  @HttpCode(HttpStatus.OK) // Returns 200 OK on successful login
  async login(@Body() loginDto: LoginDto) {
    // Authenticates the user and returns access + refresh tokens
    return this.authService.login(loginDto);
  }

  // --- LOGOUT ENDPOINT ---
  @UseGuards(JwtAuthGuard) // Only authenticated users can log out
  @Post('logout')
  @HttpCode(HttpStatus.OK) // Returns 200 OK after logout
  logout(@Req() req: any) {
    // Extract authenticated user's ID from JWT payload
    const userId = req.user['userId'];

    // Clears refresh token stored in the database for this user
    return this.authService.logout(userId);
  }

  // --- REFRESH TOKENS ENDPOINT ---
  @UseGuards(RefreshTokenGuard) // Validates refresh token before proceeding
  @Post('refresh')
  @HttpCode(HttpStatus.OK) // Returns 200 OK with new tokens
  refreshTokens(@Req() req: any) {
    // Extract user ID and refresh token from request (provided by RefreshTokenStrategy)
    const userId = req.user['userId'];
    const refreshToken = req.user['refreshToken'];

    // Generates new access + refresh tokens and updates stored refresh token hash
    return this.authService.refreshTokens(userId, refreshToken);
  }
}
