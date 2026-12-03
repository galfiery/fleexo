import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { User } from 'src/modules/users/entities/users.entity';
import { UserSettingsService } from './user-settings.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UpdateUserSettingsDto, UserSettings } from './dto/user-settings.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UserDetail } from '../users/dto/user.dto';

@Controller('user-settings')
@UseGuards(JwtAuthGuard)
export class UserSettingsController {
    constructor(
        private readonly userSettingsService: UserSettingsService,
    ) {}

    @Get()
    async getAll(
        @CurrentUser() user: User,
    ): Promise<UserSettings> {
        return this.userSettingsService.getUserSettingsByUserId(user.id);
    }

    @Patch()
    async update(
        @CurrentUser() user: User,
        @Body() payload: UpdateUserSettingsDto,
    ): Promise<UserDetail> {
        return this.userSettingsService.updateUserSettingsByUserId(
            user.id,
            payload,
        );
    }

}
