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
import {
  ChangePasswordDto,
  ForgotPasswordDto,
  LoginResponseDto,
  RegisterRequestDto,
  ResetPasswordDto,
} from './dto/auth.dto';
import { loginSchema } from '@fleexo/shared';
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
  async sendVerification(@Body() payload: RegisterRequestDto) {
    return this.authService.sendVerificationEmail(payload);
  }

  @Post('register/verify')
  @Throttle({ ip: { limit: 30, ttl: minutes(15) } })
  async verifyAndRegister(
    @Body('token') token: string,
    @Body() payload: RegisterRequestDto,
  ) {
    return this.authService.verifyEmailAndRegister(token, payload);
  }

  @Post('login')
  @Throttle({ ip: { limit: 50, ttl: minutes(15) } })
  async login(@Body() body: unknown): Promise<LoginResponseDto> {
    // Pilot of the shared input schemas: phase 3 moves this into a pipe.
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'Validation failed',
        errors: parsed.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          code: issue.code,
          message: issue.message,
        })),
      });
    }
    return this.authService.login(parsed.data.email, parsed.data.password);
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
  async forgotPassword(@Body() body: ForgotPasswordDto): Promise<boolean> {
    return this.authService.forgotPassword(body.email);
  }

  @Post('reset-password')
  @Throttle({ ip: { limit: 20, ttl: minutes(15) } })
  async resetPassword(@Body() body: ResetPasswordDto): Promise<boolean> {
    return this.authService.resetPassword(body);
  }

  @Put('change-password')
  @Throttle({ ip: { limit: 20, ttl: minutes(15) } })
  @UseGuards(JwtAuthGuard)
  async changePassword(
    @CurrentUser() user: User,
    @Body() body: ChangePasswordDto,
  ): Promise<boolean> {
    return await this.authService.changePassword(user, body);
  }

  @Delete('delete-account')
  @UseGuards(JwtAuthGuard)
  async deleteAccount(@CurrentUser() user: User): Promise<void> {
    await this.authService.deleteAccount(user.id);
  }
}
