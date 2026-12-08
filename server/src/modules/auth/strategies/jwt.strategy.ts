import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../../users/users.service';
import { getJwtSecret } from '../jwt-secret';
import { JwtPayload, tokenVersionOf } from '../jwt-payload';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    private readonly usersService: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: getJwtSecret(configService),
    });
  }

  async validate(payload: JwtPayload) {
    // A token outlives its account: reject it once that is gone or
    // deactivated, or once a password reset or change has incremented the
    // version it was signed with.
    const version = await this.usersService.getActiveTokenVersion(payload.sub);
    if (version === null || tokenVersionOf(payload) !== version)
      throw new UnauthorizedException();

    return { id: payload.sub, email: payload.email };
  }
}
