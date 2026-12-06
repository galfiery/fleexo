import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { GroupsService } from './groups.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/entities/users.entity';
import {
  acceptGroupInviteSchema,
  createGroupExpenseSchema,
  createGroupSchema,
  updateGroupExpenseSchema,
  updateGroupSchema,
} from '@fleexo/shared';
// Types in decorated signatures must be type-only imports.
import type {
  AcceptGroupInviteInput,
  CreateGroupExpenseInput,
  CreateGroupInput,
  UpdateGroupExpenseInput,
  UpdateGroupInput,
} from '@fleexo/shared';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { GroupOverview } from './dto/group-overview.dto';

@Controller('groups')
@UseGuards(JwtAuthGuard)
export class GroupsController {
  constructor(private readonly groupsService: GroupsService) {}

  @Post()
  create(
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(createGroupSchema)) dto: CreateGroupInput,
  ) {
    return this.groupsService.createGroup(dto, user.id);
  }

  @Post('invites/accept')
  acceptInvite(
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(acceptGroupInviteSchema))
    dto: AcceptGroupInviteInput,
  ) {
    return this.groupsService.acceptInvite(dto.token, user.id);
  }

  @Get('overview')
  getOverview(@CurrentUser() user: User) {
    return this.groupsService.getGroupsOverview(user.id);
  }

  @Get('overview/:groupId')
  getOverviewById(
    @CurrentUser() user: User,
    @Param('groupId') groupId: string,
  ): Promise<GroupOverview> {
    return this.groupsService.getGroupOverview(user.id, groupId);
  }

  @Get(':groupId')
  getGroupDetail(@CurrentUser() user: User, @Param('groupId') groupId: string) {
    return this.groupsService.getGroupDetail(groupId, user.id);
  }

  @Get(':groupId/users')
  getUsers(
    @CurrentUser() user: User,
    @Param('groupId') id: string,
    @Query('includeOwner') includeOwner?: string,
  ) {
    const includeOwnerBool = includeOwner === 'true';
    return this.groupsService.getGroupUsers(id, user.id, includeOwnerBool);
  }

  @Get(':groupId/expenses')
  async getExpenses(
    @CurrentUser() user: User,
    @Param('groupId') groupId: string,
  ) {
    return this.groupsService.getExpensesGroup(groupId, user.id);
  }

  @Get(':groupId/expenses/:expenseId')
  async getExpenseDetail(
    @CurrentUser() user: User,
    @Param('groupId') groupId: string,
    @Param('expenseId') expenseId: string,
  ) {
    return this.groupsService.getGroupExpenseDetail(
      user.id,
      groupId,
      expenseId,
    );
  }

  @Post(':groupId/expenses')
  createExpense(
    @CurrentUser() user: User,
    @Param('groupId') groupId: string,
    @Body(new ZodValidationPipe(createGroupExpenseSchema))
    dto: CreateGroupExpenseInput,
  ) {
    return this.groupsService.createExpenseGroup(groupId, dto, user.id);
  }

  @Post(':groupId/invites')
  createInvite(@CurrentUser() user: User, @Param('groupId') groupId: string) {
    return this.groupsService.createInvite(groupId, user.id);
  }

  @Delete(':groupId/invites')
  revokeInvites(@CurrentUser() user: User, @Param('groupId') groupId: string) {
    return this.groupsService.revokeInvites(groupId, user.id);
  }

  @Post(':groupId/leave')
  async leaveGroup(
    @CurrentUser() user: User,
    @Param('groupId') groupId: string,
  ) {
    return this.groupsService.leaveGroup(groupId, user.id);
  }

  @Patch(':groupId/expenses')
  async updateExpense(
    @CurrentUser() user: User,
    @Param('groupId') groupId: string,
    @Body(new ZodValidationPipe(updateGroupExpenseSchema))
    dto: UpdateGroupExpenseInput,
  ) {
    return this.groupsService.updateExpenseGroup(user.id, dto);
  }

  @Delete(':groupId/expenses/:expenseId')
  async deleteExpense(
    @CurrentUser() user: User,
    @Param('groupId') groupId: string,
    @Param('expenseId') expenseId: string,
  ) {
    return this.groupsService.deleteExpenseGroup(user.id, groupId, expenseId);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateGroupSchema)) dto: UpdateGroupInput,
  ) {
    return this.groupsService.updateGroup(id, user.id, dto);
  }

  @Delete(':id')
  delete(@CurrentUser() user: User, @Param('id') id: string) {
    return this.groupsService.deleteGroup(id, user.id);
  }
}
