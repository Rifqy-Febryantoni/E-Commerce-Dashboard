import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  ForbiddenException, // Thrown when refresh token is invalid or unauthorized
} from '@nestjs/common';
import { UsersService } from 'src/users/users.service';
import { User } from 'src/users/user.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService, // Handles all DB operations for User
    private jwtService: JwtService, // Used to generate access & refresh tokens
    private configService: ConfigService, // Access app environment variables
  ) {}

  // --- REGISTER LOGIC ---
  async register(registerDto: RegisterDto): Promise<Partial<User>> {
    // Check if email is already registered
    const existingUser = await this.usersService.findOneByEmail(
      registerDto.email,
    );

    if (existingUser) {
      // Conflict: cannot register two accounts with the same email
      throw new ConflictException('Email already exists');
    }

    // Create new user with given email, password, and default or provided role
    const newUser = await this.usersService.create({
      email: registerDto.email,
      password: registerDto.password, // Password hashing should happen inside User entity or UsersService
      role: registerDto.role || 'customer',
    });

    // Exclude password from returned data for security
    const { password, ...result } = newUser;
    return result;
  }

  // --- LOGIN LOGIC ---
  async login(loginDto: LoginDto) {
    // Find user by email
    const user = await this.usersService.findOneByEmail(loginDto.email);

    // Validate email and password
    if (!user || !(await bcrypt.compare(loginDto.password, user.password))) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Generate access_token + refresh_token
    const tokens = await this.getTokens(user.id, user.email, user.role);

    // Store hashed refresh token in DB for session validation
    await this.updateRefreshToken(user.id, tokens.refresh_token);

    return tokens;
  }

  // --- LOGOUT LOGIC ---
  async logout(userId: string) {
    // Find user by ID
    const user = await this.usersService.findOneById(userId);
    if (!user) return;

    // Remove stored refresh token so it can no longer be used
    user.currentHashedRefreshToken = null;

    await this.usersService.update(userId, {
      currentHashedRefreshToken: null,
    });
  }

  // --- REFRESH TOKENS LOGIC ---
  async refreshTokens(userId: string, rt: string) {
    // Retrieve user including hashed refresh token
    const user = await this.usersService.findOneById(userId);

    // Ensure user exists and has previously stored refresh token
    if (!user || !user.currentHashedRefreshToken)
      throw new ForbiddenException('Access Denied');

    // Validate provided refresh token against stored hash
    const rtMatches = await bcrypt.compare(rt, user.currentHashedRefreshToken);
    if (!rtMatches) throw new ForbiddenException('Access Denied');

    // Create new tokens pair (access + refresh)
    const tokens = await this.getTokens(user.id, user.email, user.role);

    // Update refresh token in DB
    await this.updateRefreshToken(user.id, tokens.refresh_token);

    return tokens;
  }

  // --- STORE HASHED REFRESH TOKEN ---
  async updateRefreshToken(userId: string, rt: string) {
    // Hash refresh token before storing it
    const hash = await bcrypt.hash(rt, 10);

    // Save hashed refresh token to database
    await this.usersService.update(userId, {
      currentHashedRefreshToken: hash,
    });
  }

  // --- GENERATE ACCESS & REFRESH TOKENS ---
  async getTokens(userId: string, email: string, role: string) {
    // Generate both tokens simultaneously for efficiency
    const [at, rt] = await Promise.all([
      // Access token (short-lived)
      this.jwtService.signAsync(
        { sub: userId, email, role },
        {
          secret: this.configService.get<string>('JWT_SECRET'),
          expiresIn: '15m', // Typically short: 15 minutes
        },
      ),

      // Refresh token (long-lived)
      this.jwtService.signAsync(
        { sub: userId, email, role },
        {
          secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
          expiresIn: '7d', // Usually long: 7 days
        },
      ),
    ]);

    // Returned tokens follow standard naming conventions
    return {
      access_token: at,
      refresh_token: rt,
    };
  }
}