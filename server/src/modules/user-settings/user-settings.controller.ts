import { Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { User } from 'src/modules/users/entities/users.entity';
import { UserSettingsService } from './user-settings.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserSettings } from './dto/user-settings.dto';
import { updateUserSettingsSchema } from '@fleexo/shared';
import type { UpdateUserSettingsInput } from '@fleexo/shared';
import { ZodBody } from '../../common/zod-body.decorator';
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
    @ZodBody(updateUserSettingsSchema) payload: UpdateUserSettingsInput,
  ): Promise<UserDetail> {
    return this.userSettingsService.updateUserSettingsByUserId(
      user.id,
      payload,
    );
  }
}
