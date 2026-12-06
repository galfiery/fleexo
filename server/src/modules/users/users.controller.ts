import { Body, Controller, Patch, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { User } from './entities/users.entity';
import { appVersionSchema } from '@fleexo/shared';
// Types in decorated signatures must be type-only imports.
import type { AppVersionInput } from '@fleexo/shared';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  /** Called once per app open (see AppVersionSync on the client) so
   * `users.app_version` always reflects the version the user is
   * currently running. */
  @Patch('app-version')
  async updateAppVersion(
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(appVersionSchema)) body: AppVersionInput,
  ): Promise<boolean> {
    return this.usersService.updateAppVersion(user.id, body.appVersion);
  }
}
