import {
  Controller,
  Post,
  Delete,
  UseGuards,
  Put,
  GoneException,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ChangePasswordResponseDto, LoginResponseDto } from './dto/auth.dto';
import {
  appleLoginSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  googleLoginSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyRegistrationSchema,
} from '@fleexo/shared';
import type {
  AppleLoginInput,
  ChangePasswordInput,
  ForgotPasswordInput,
  GoogleLoginInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  VerifyRegistrationInput,
} from '@fleexo/shared';
import { ZodBody } from '../../common/zod-body.decorator';
import { User } from '../users/entities/users.entity';
import { Throttle, hours, minutes } from '@nestjs/throttler';
import { AuthThrottlerGuard, byEmail } from './auth-throttling';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

@Controller('auth')
@UseGuards(AuthThrottlerGuard)
export class AuthController {
  constructor(private authService: AuthService) {}

  /** Closed: it created accounts without verifying the email. Kept only to tell
   * old app versions why it fails; see register/send-verification and register/verify. */
  @Post('register')
  register(): never {
    throw new GoneException('Please update the app to create an account.');
  }

  @Post('register/send-verification')
  @Throttle({
    ip: { limit: 20, ttl: hours(1) },
    account: { limit: 5, ttl: hours(1), getTracker: byEmail },
  })
  async sendVerification(@ZodBody(registerSchema) body: RegisterInput) {
    return this.authService.sendVerificationEmail(body);
  }

  @Post('register/verify')
  @Throttle({ ip: { limit: 30, ttl: minutes(15) } })
  async verifyAndRegister(
    @ZodBody(verifyRegistrationSchema) body: VerifyRegistrationInput,
  ) {
    const { token, ...form } = body;
    return this.authService.verifyEmailAndRegister(token, form);
  }

  @Post('login')
  @Throttle({ ip: { limit: 50, ttl: minutes(15) } })
  async login(
    @ZodBody(loginSchema) body: LoginInput,
  ): Promise<LoginResponseDto> {
    return this.authService.login(body.email, body.password);
  }

  @Post('google')
  async googleLogin(@ZodBody(googleLoginSchema) body: GoogleLoginInput) {
    return this.authService.googleLogin(body.idToken);
  }

  @Post('apple')
  async appleLogin(@ZodBody(appleLoginSchema) body: AppleLoginInput) {
    return this.authService.appleLogin(
      body.identityToken,
      body.firstName,
      body.lastName,
    );
  }

  @Post('forgot-password')
  @Throttle({
    ip: { limit: 20, ttl: hours(1) },
    account: { limit: 5, ttl: hours(1), getTracker: byEmail },
  })
  async forgotPassword(
    @ZodBody(forgotPasswordSchema) body: ForgotPasswordInput,
  ): Promise<boolean> {
    return this.authService.forgotPassword(body.email);
  }

  @Post('reset-password')
  @Throttle({ ip: { limit: 20, ttl: minutes(15) } })
  async resetPassword(
    @ZodBody(resetPasswordSchema) body: ResetPasswordInput,
  ): Promise<boolean> {
    return this.authService.resetPassword(body);
  }

  @Put('change-password')
  @Throttle({ ip: { limit: 20, ttl: minutes(15) } })
  @UseGuards(JwtAuthGuard)
  async changePassword(
    @CurrentUser() user: User,
    @ZodBody(changePasswordSchema) body: ChangePasswordInput,
  ): Promise<ChangePasswordResponseDto | false> {
    return await this.authService.changePassword(user, body);
  }

  @Delete('delete-account')
  @UseGuards(JwtAuthGuard)
  async deleteAccount(@CurrentUser() user: User): Promise<void> {
    await this.authService.deleteAccount(user.id);
  }
}
