import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { User } from 'src/modules/users/entities/users.entity';
import { UserSettingsService } from './user-settings.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserSettings } from './dto/user-settings.dto';
import { updateUserSettingsSchema } from '@fleexo/shared';
// Types in decorated signatures must be type-only imports.
import type { UpdateUserSettingsInput } from '@fleexo/shared';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UserDetail } from '../users/dto/user.dto';

@Controller('user-settings')
@UseGuards(JwtAuthGuard)
export class UserSettingsController {
  constructor(private readonly userSettingsService: UserSettingsService) {}

  @Get()
  async getAll(@CurrentUser() user: User): Promise<UserSettings> {
    return this.userSettingsService.getUserSettingsByUserId(user.id);
  }

  @Patch()
  async update(
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(updateUserSettingsSchema))
    payload: UpdateUserSettingsInput,
  ): Promise<UserDetail> {
    return this.userSettingsService.updateUserSettingsByUserId(
      user.id,
      payload,
    );
  }
}
