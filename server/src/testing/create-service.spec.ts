import { BudgetsService } from '../modules/budgets/budgets.service';
import { Budget } from '../modules/budgets/entities/budget.entity';
import { ExpensesService } from '../modules/expenses/expenses.service';
import { Wallet } from '../modules/wallets/entities/wallet.entity';
import { createService } from './create-service';

describe('createService', () => {
  it('passes each dependency by entity, class or forwardRef class', () => {
    const budgetRepository = {};
    const expensesService = {};

    const service: any = createService(BudgetsService, [
      [Budget, budgetRepository],
      [ExpensesService, expensesService],
    ]);

    expect(service.budgetRepository).toBe(budgetRepository);
    expect(service.expensesService).toBe(expensesService);
  });

  it('auto-mocks every dependency not given', async () => {
    const service: any = createService(BudgetsService);

    expect(jest.isMockFunction(service.usersService.findById)).toBe(true);
    expect(service.usersService.findById()).toBeUndefined();
    // Not thenable: awaiting it must not hang.
    await expect(Promise.resolve(service.usersService)).resolves.toBe(
      service.usersService,
    );
  });

  it('rejects a dependency the service does not inject', () => {
    expect(() => createService(BudgetsService, [[Wallet, {}]])).toThrow(
      'BudgetsService does not inject Wallet',
    );
  });
});
