import { ExpenseMapper } from './expense.mapper';
import { Expense } from '../entities/expense.entity';

function buildExpense(overrides: Partial<Expense> = {}): Expense {
  return {
    id: 'exp-1',
    ownerId: 'user-1',
    categoryId: 'cat-1',
    category: {
      id: 'cat-1',
      code: 'food',
      description: 'Food',
      icon: '🍔',
      color: '#000',
    } as any,
    amount: 20,
    isIncome: false,
    currencyId: 'eur',
    currency: undefined,
    date: '2026-09-01',
    isRecurrent: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    owner: {} as any,
    ...overrides,
  } as Expense;
}

describe('ExpenseMapper — recurringStatus', () => {
  it('is undefined for a plain, non-recurring expense', () => {
    const base = ExpenseMapper.toExpenseBase(buildExpense());
    expect(base.recurringStatus).toBeUndefined();
  });

  it('is "active" when linked to a recurring template that is currently active', () => {
    const base = ExpenseMapper.toExpenseBase(
      buildExpense({
        recurringTransactionId: 'rt-1',
        recurringTransaction: { isActive: true, frequency: 'daily' } as any,
      }),
    );
    expect(base.recurringStatus).toBe('active');
  });

  it('is "paused" — not hidden — when linked to a recurring template that has been paused', () => {
    const base = ExpenseMapper.toExpenseBase(
      buildExpense({
        recurringTransactionId: 'rt-1',
        recurringTransaction: { isActive: false, frequency: 'daily' } as any,
      }),
    );
    expect(base.recurringStatus).toBe('paused');
  });

  it('is undefined (not a guess) when the recurringTransaction relation was not loaded by the query', () => {
    const base = ExpenseMapper.toExpenseBase(
      buildExpense({
        recurringTransactionId: 'rt-1',
        recurringTransaction: undefined,
      }),
    );
    expect(base.recurringStatus).toBeUndefined();
  });

  it('behaves the same way for toExpenseDetail', () => {
    const detail = ExpenseMapper.toExpenseDetail(
      buildExpense({
        recurringTransactionId: 'rt-1',
        recurringTransaction: { isActive: false, frequency: 'weekly' } as any,
      }),
    );
    expect(detail.recurringStatus).toBe('paused');
  });
});

describe('ExpenseMapper — recurringFrequency / recurringTransactionId', () => {
  it('reports the frequency and template id for an active series', () => {
    const base = ExpenseMapper.toExpenseBase(
      buildExpense({
        recurringTransactionId: 'rt-1',
        recurringTransaction: { isActive: true, frequency: 'monthly' } as any,
      }),
    );
    expect(base.recurringFrequency).toBe('monthly');
    expect(base.recurringTransactionId).toBe('rt-1');
  });

  it('still reports the frequency and template id — not hidden — for a paused series', () => {
    const base = ExpenseMapper.toExpenseBase(
      buildExpense({
        recurringTransactionId: 'rt-1',
        recurringTransaction: { isActive: false, frequency: 'monthly' } as any,
      }),
    );
    expect(base.recurringFrequency).toBe('monthly');
    expect(base.recurringTransactionId).toBe('rt-1');
  });

  it('is undefined for both when the recurringTransaction relation was not loaded', () => {
    const base = ExpenseMapper.toExpenseBase(
      buildExpense({
        recurringTransactionId: 'rt-1',
        recurringTransaction: undefined,
      }),
    );
    expect(base.recurringFrequency).toBeUndefined();
    expect(base.recurringTransactionId).toBeUndefined();
  });
});
