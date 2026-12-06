import {
  Controller,
  Post,
  Body,
  Delete,
  UseGuards,
  Put,
  BadRequestException,
  GoneException,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { LoginResponseDto } from './dto/auth.dto';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyRegistrationSchema,
} from '@fleexo/shared';
// Types in decorated signatures must be type-only imports.
import type {
  ChangePasswordInput,
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  VerifyRegistrationInput,
} from '@fleexo/shared';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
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
  async sendVerification(
    @Body(new ZodValidationPipe(registerSchema)) body: RegisterInput,
  ) {
    return this.authService.sendVerificationEmail(body);
  }

  @Post('register/verify')
  @Throttle({ ip: { limit: 30, ttl: minutes(15) } })
  async verifyAndRegister(
    @Body(new ZodValidationPipe(verifyRegistrationSchema))
    body: VerifyRegistrationInput,
  ) {
    const { token, ...form } = body;
    return this.authService.verifyEmailAndRegister(token, form);
  }

  @Post('login')
  @Throttle({ ip: { limit: 50, ttl: minutes(15) } })
  async login(
    @Body(new ZodValidationPipe(loginSchema)) body: LoginInput,
  ): Promise<LoginResponseDto> {
    return this.authService.login(body.email, body.password);
  }

  @Post('google')
  async googleLogin(@Body('idToken') idToken: string) {
    if (!idToken) throw new BadRequestException('idToken is required.');
    return this.authService.googleLogin(idToken);
  }

  @Post('apple')
  async appleLogin(
    @Body('identityToken') identityToken: string,
    @Body('firstName') firstName?: string,
    @Body('lastName') lastName?: string,
  ) {
    if (!identityToken)
      throw new BadRequestException('identityToken is required.');
    return this.authService.appleLogin(identityToken, firstName, lastName);
  }

  @Post('forgot-password')
  @Throttle({
    ip: { limit: 20, ttl: hours(1) },
    account: { limit: 5, ttl: hours(1), getTracker: byEmail },
  })
  async forgotPassword(
    @Body(new ZodValidationPipe(forgotPasswordSchema))
    body: ForgotPasswordInput,
  ): Promise<boolean> {
    return this.authService.forgotPassword(body.email);
  }

  @Post('reset-password')
  @Throttle({ ip: { limit: 20, ttl: minutes(15) } })
  async resetPassword(
    @Body(new ZodValidationPipe(resetPasswordSchema)) body: ResetPasswordInput,
  ): Promise<boolean> {
    return this.authService.resetPassword(body);
  }

  @Put('change-password')
  @Throttle({ ip: { limit: 20, ttl: minutes(15) } })
  @UseGuards(JwtAuthGuard)
  async changePassword(
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(changePasswordSchema))
    body: ChangePasswordInput,
  ): Promise<boolean> {
    return await this.authService.changePassword(user, body);
  }

  @Delete('delete-account')
  @UseGuards(JwtAuthGuard)
  async deleteAccount(@CurrentUser() user: User): Promise<void> {
    await this.authService.deleteAccount(user.id);
  }
}
