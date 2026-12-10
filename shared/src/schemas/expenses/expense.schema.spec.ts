import { createExpenseSchema, updateExpenseSchema } from './expense.schema';

/** What the app's TransactionForm sends for a new expense. */
const appExpense = {
  description: 'Groceries',
  amount: 42.3,
  categoryId: 'category-id',
  currencyId: 'eur-id',
  ownerId: 'user-1',
  walletId: 'wallet-id',
  date: '2026-12-06',
  budgetId: null,
};

const pathsOf = (input: unknown) =>
  createExpenseSchema.safeParse(input).error?.issues.map((issue) => issue.path);

describe('createExpenseSchema', () => {
  it('accepts what the app sends, dropping ownerId', () => {
    expect(createExpenseSchema.parse(appExpense)).toEqual({
      description: 'Groceries',
      amount: 42.3,
      categoryId: 'category-id',
      currencyId: 'eur-id',
      walletId: 'wallet-id',
      date: '2026-12-06',
      budgetId: null,
    });
  });

  it('drops the id some app versions send', () => {
    expect(
      createExpenseSchema.parse({ ...appExpense, id: 'client-id' }),
    ).not.toHaveProperty('id');
  });

  it('accepts an income without budget', () => {
    const income = { ...appExpense, isIncome: true, budgetId: undefined };
    expect(createExpenseSchema.parse(income)).toMatchObject({
      isIncome: true,
    });
  });

  it.each([
    ['absent', undefined, undefined],
    ['null', null, null],
    ['empty', '', null],
  ])('accepts a currency that is %s', (_case, currencyId, expected) => {
    expect(
      createExpenseSchema.parse({ ...appExpense, currencyId }).currencyId,
    ).toBe(expected);
  });

  it('turns an empty wallet or budget into null', () => {
    expect(
      createExpenseSchema.parse({ ...appExpense, walletId: '', budgetId: '' }),
    ).toMatchObject({ walletId: null, budgetId: null });
  });

  it.each([
    ['zero', { amount: 0 }, 'amount'],
    ['an amount as text', { amount: '42,30' }, 'amount'],
    ['a missing category', { categoryId: undefined }, 'categoryId'],
    ['a date in another format', { date: '06/12/2026' }, 'date'],
    ['isIncome as text', { isIncome: 'true' }, 'isIncome'],
    ['an object as wallet', { walletId: { id: 'w' } }, 'walletId'],
    ['a description too long', { description: 'x'.repeat(256) }, 'description'],
  ])('rejects %s', (_case, patch, field) => {
    expect(pathsOf({ ...appExpense, ...patch })).toEqual([[field]]);
  });
});

describe('updateExpenseSchema', () => {
  it('accepts what the app sends, which has no ownerId', () => {
    const { ownerId, ...update } = appExpense;
    expect(ownerId).toBe('user-1');
    expect(updateExpenseSchema.parse(update)).toEqual(update);
  });

  it('accepts an empty body: nothing changes', () => {
    expect(updateExpenseSchema.parse({})).toEqual({});
  });

  it('drops id and ownerId', () => {
    expect(
      updateExpenseSchema.parse({ id: 'x', ownerId: 'attacker', amount: 1 }),
    ).toEqual({ amount: 1 });
  });

  it('lets description be cleared and links be detached', () => {
    expect(
      updateExpenseSchema.parse({
        description: null,
        walletId: '',
        budgetId: null,
      }),
    ).toEqual({ description: null, walletId: null, budgetId: null });
  });

  it.each([
    ['a negative amount', { amount: -1 }],
    ['an empty category', { categoryId: '' }],
    ['a date with a time', { date: '2026-12-06T00:00:00Z' }],
  ])('rejects %s', (_case, body) => {
    expect(updateExpenseSchema.safeParse(body).success).toBe(false);
  });
});
