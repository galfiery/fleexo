import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { WalletsService } from './wallets.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { WalletBase } from './dto/wallet.dto';
import { User } from '../users/entities/users.entity';
import { walletSchema } from '@fleexo/shared';
// Types in decorated signatures must be type-only imports.
import type { WalletInput } from '@fleexo/shared';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { ExpenseBase } from '../expenses/dto/expense.dto';
import { RequirePremium } from '../subscriptions/decorators/require-premium.decorator';

@Controller('wallets')
@UseGuards(JwtAuthGuard)
export class WalletsController {
  constructor(private readonly walletsService: WalletsService) {}

  @Get()
  async getAll(@CurrentUser() user: User): Promise<WalletBase[]> {
    return this.walletsService.getWalletsByOwner(user.id);
  }

  @Get(':walletId/expenses')
  getExpenses(
    @CurrentUser() user: User,
    @Param('walletId') walletId: string,
  ): Promise<ExpenseBase[]> {
    return this.walletsService.getWalletExpenses(walletId, user.id);
  }

  @RequirePremium()
  @Post()
  async create(
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(walletSchema)) dto: WalletInput,
  ): Promise<WalletBase> {
    return this.walletsService.createWallet({
      title: dto.title,
      ownerId: user.id,
    });
  }

  @Patch(':id')
  async update(
    @Param('id') walletId: string,
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(walletSchema)) dto: WalletInput,
  ): Promise<WalletBase> {
    return this.walletsService.updateWallet(user.id, walletId, dto);
  }

  @RequirePremium()
  @Patch(':id/default')
  async setDefault(
    @Param('id') walletId: string,
    @CurrentUser() user: User,
  ): Promise<WalletBase> {
    return this.walletsService.setDefaultWallet(user.id, walletId);
  }

  @Delete(':id')
  async delete(
    @Param('id') walletId: string,
    @CurrentUser() user: User,
  ): Promise<void> {
    return this.walletsService.deleteWallet(user.id, walletId);
  }
}
