import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Wallet } from './entities/wallet.entity';
import {
  DataSource,
  EntityManager,
  FindOptionsWhere,
  In,
  IsNull,
  Repository,
} from 'typeorm';
import { WalletBase } from './dto/wallet.dto';
import { UsersService } from '../users/users.service';
import { UserMapper } from '../users/mappers/user.mapper';
import { User } from '../users/entities/users.entity';
import { UpdateWalletRequestDto } from './dto/update-wallet.dto';
import { ExpenseBase } from '../expenses/dto/expense.dto';
import { ExpensesService } from '../expenses/expenses.service';
import { Expense } from '../expenses/entities/expense.entity';
import { ExpenseHasUsers } from '../expense-has-users/entities/expense-has-users.entity';
import { Budget } from '../budgets/entities/budget.entity';
import { RecurringTransaction } from '../recurring-transactions/entities/recurring-transaction.entity';
import { ExpenseCategory } from '../expense-categories/entities/expense-category.entity';

export interface CreateWalletParams {
  title: string;
  ownerId: string;
  isDefault?: boolean;
}

@Injectable()
export class WalletsService {
  constructor(
    @InjectRepository(Wallet)
    private readonly walletRepository: Repository<Wallet>,
    private readonly usersService: UsersService,
    private readonly expensesService: ExpensesService,
    private readonly dataSource: DataSource,
  ) {}

  async getWalletsByOwner(ownerId: string): Promise<WalletBase[]> {
    const owner = await this.usersService.findById(ownerId);
    if (!owner) throw new NotFoundException('Owner not found');
    const wallets = await this.walletRepository.find({
      where: { ownerId },
      relations: ['owner'],
      order: { isDefault: 'DESC', createdAt: 'ASC' },
    });

    return wallets.map((w) => ({
      ...w,
      owner: UserMapper.toUserBase(w.owner),
    }));
  }

  async createWallet(
    dto: CreateWalletParams,
    manager?: EntityManager,
  ): Promise<WalletBase> {
    const repo = manager
      ? manager.getRepository(Wallet)
      : this.walletRepository;
    const userRepo = manager ? manager.getRepository(User) : undefined;

    const wallet = repo.create({
      title: dto.title,
      ownerId: dto.ownerId,
      isDefault: dto.isDefault ?? false,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const savedWallet = await repo.save(wallet);

    const owner = userRepo
      ? await userRepo.findOne({ where: { id: dto.ownerId } })
      : await this.usersService.findById(dto.ownerId);
    if (!owner) throw new NotFoundException('Owner not found');

    return {
      id: savedWallet.id,
      title: savedWallet.title,
      isDefault: savedWallet.isDefault,
      owner: UserMapper.toUserBase(owner),
    };
  }

  // Guards every place a wallet id from a request body gets attached to
  // another row (expense, recurring transaction, budget). Someone else's
  // wallet is reported as not found, so the id can't be used to probe for
  // other users' wallets. A blank id is rejected before querying: a where
  // with `id: undefined` drops the condition and would match any wallet.
  async assertOwnedWallet(walletId: string, userId: string): Promise<void> {
    const exists =
      !!walletId &&
      (await this.walletRepository.exists({
        where: { id: walletId, ownerId: userId },
      }));
    if (!exists) throw new NotFoundException('Wallet not found');
  }

  async getWalletExpenses(
    walletId: string,
    userId: string,
  ): Promise<ExpenseBase[]> {
    const wallet = await this.walletRepository.findOne({
      where: { id: walletId },
      relations: ['owner'],
    });
    if (!wallet) throw new NotFoundException('Wallet not found');
    if (wallet.ownerId === userId)
      return this.expensesService.getExpenses(userId, walletId);
    return [];
  }

  async updateWallet(
    userId: string,
    walletId: string,
    dto: UpdateWalletRequestDto,
  ): Promise<WalletBase> {
    const wallet = await this.walletRepository.findOne({
      where: { id: walletId, ownerId: userId },
      relations: ['owner'],
    });

    if (!wallet) throw new NotFoundException('Wallet not found');

    wallet.title = dto.title;

    const updatedWallet = await this.walletRepository.save(wallet);

    return {
      id: updatedWallet.id,
      title: updatedWallet.title,
      isDefault: updatedWallet.isDefault,
      owner: UserMapper.toUserBase(updatedWallet.owner),
    };
  }

  async setDefaultWallet(
    userId: string,
    walletId: string,
  ): Promise<WalletBase> {
    return this.dataSource.transaction(async (manager) => {
      const walletRepo = manager.getRepository(Wallet);

      const wallet = await walletRepo.findOne({
        where: { id: walletId, ownerId: userId },
        relations: ['owner'],
      });

      if (!wallet) throw new NotFoundException('Wallet not found');

      if (!wallet.isDefault) {
        await walletRepo.update(
          { ownerId: userId, isDefault: true },
          { isDefault: false },
        );
        wallet.isDefault = true;
        await walletRepo.save(wallet);
      }

      return {
        id: wallet.id,
        title: wallet.title,
        isDefault: wallet.isDefault,
        owner: UserMapper.toUserBase(wallet.owner),
      };
    });
  }

  /**
   * Deletes a wallet and cascades to every record scoped to it: expenses
   * (and their group-split rows), budgets, recurring transaction
   * templates, and custom expense categories. Global categories
   * (`walletId IS NULL`) are never touched.
   *
   * None of the underlying foreign keys are declared `ON DELETE CASCADE`
   * at the DB level, so the deletion order below matters — each step
   * only removes rows once nothing left in the transaction still
   * references them:
   *   expense_has_users -> expenses -> recurring_transactions -> budgets -> expense_categories -> wallet
   *
   * Expenses are gathered by wallet id OR by pointing at one of this
   * wallet's budgets/recurring transactions/categories, not solely by
   * their own `walletId`, since that column is nullable and shouldn't be
   * trusted as the only link back to the wallet being deleted.
   */
  async deleteWallet(userId: string, walletId: string): Promise<void> {
    const wallet = await this.walletRepository.findOne({
      where: { id: walletId, ownerId: userId },
    });

    if (!wallet) throw new NotFoundException('Wallet not found');
    if (wallet.isDefault)
      throw new BadRequestException('The default wallet cannot be deleted.');

    await this.dataSource.transaction(async (manager) => {
      const walletRepo = manager.getRepository(Wallet);
      const expenseRepo = manager.getRepository(Expense);
      const expenseHasUsersRepo = manager.getRepository(ExpenseHasUsers);
      const recurringRepo = manager.getRepository(RecurringTransaction);
      const budgetRepo = manager.getRepository(Budget);
      const categoryRepo = manager.getRepository(ExpenseCategory);

      const [budgets, recurringTransactions, categories] = await Promise.all([
        budgetRepo.find({ where: { walletId }, select: ['id'] }),
        recurringRepo.find({ where: { walletId }, select: ['id'] }),
        categoryRepo.find({ where: { walletId }, select: ['id'] }),
      ]);

      const budgetIds = budgets.map((b) => b.id);
      const recurringIds = recurringTransactions.map((r) => r.id);
      const categoryIds = categories.map((c) => c.id);

      // groupId IS NULL on every clause: group expenses are shared with
      // other members and never belong to a single owner's wallet (see
      // ExpensesService.getExpenses), so they must survive even if they
      // happen to reuse a category/budget that lived in this wallet.
      const expenseWhere: FindOptionsWhere<Expense>[] = [
        { ownerId: userId, groupId: IsNull(), walletId },
      ];
      if (budgetIds.length) {
        expenseWhere.push({
          ownerId: userId,
          groupId: IsNull(),
          budgetId: In(budgetIds),
        });
      }
      if (recurringIds.length) {
        expenseWhere.push({
          ownerId: userId,
          groupId: IsNull(),
          recurringTransactionId: In(recurringIds),
        });
      }
      if (categoryIds.length) {
        expenseWhere.push({
          ownerId: userId,
          groupId: IsNull(),
          categoryId: In(categoryIds),
        });
      }

      const expensesToDelete = await expenseRepo.find({
        where: expenseWhere,
        select: ['id'],
      });
      const expenseIds = expensesToDelete.map((e) => e.id);

      if (expenseIds.length) {
        await expenseHasUsersRepo.delete({ expenseId: In(expenseIds) });
        await expenseRepo.delete({ id: In(expenseIds) });
      }

      if (recurringIds.length)
        await recurringRepo.delete({ id: In(recurringIds) });
      if (budgetIds.length) await budgetRepo.delete({ id: In(budgetIds) });
      if (categoryIds.length)
        await categoryRepo.delete({ id: In(categoryIds) });

      const deleteResult = await walletRepo.delete({
        id: walletId,
        ownerId: userId,
      });

      if (deleteResult.affected === 0)
        throw new NotFoundException('Failed to delete wallet');
    });
  }
}
