import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';

@Injectable()
export class RefreshTokenStrategy extends PassportStrategy(
  Strategy,
  'jwt-refresh', // Custom name for this Passport strategy
) {
  constructor(configService: ConfigService) {
    super({
      // Extract the JWT from the Authorization header as a Bearer token
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),

      // Secret used to verify the refresh token's signature
      secretOrKey: configService.get<string>('JWT_REFRESH_SECRET')!,

      // Allows access to the incoming request object in the validate() method
      passReqToCallback: true,
    });
  }

  // Called automatically after the refresh token is successfully verified
  validate(req: Request, payload: any) {
    // Extract raw refresh token string from 'Authorization: Bearer <token>'
    const refreshToken = req.get('Authorization')?.replace('Bearer', '').trim();

    // Return both user payload and the raw refreshToken to the AuthGuard context
    // This lets the AuthService access the token when issuing new tokens
    return { ...payload, refreshToken };
  }
}
