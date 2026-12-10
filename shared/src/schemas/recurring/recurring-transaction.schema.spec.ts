import {
  createRecurringTransactionSchema,
  updateRecurringTransactionSchema,
} from './recurring-transaction.schema';

/** What the app's TransactionForm sends for a new recurring expense. */
const appCreate = {
  description: 'Rent',
  amount: 800,
  categoryId: 'category-id',
  currencyId: 'eur-id',
  ownerId: 'user-1',
  walletId: 'wallet-id',
  date: '2026-12-01',
  budgetId: null,
  frequency: 'monthly',
};

describe('createRecurringTransactionSchema', () => {
  it('accepts what the app sends, dropping ownerId', () => {
    const parsed = createRecurringTransactionSchema.parse(appCreate);
    expect(parsed).not.toHaveProperty('ownerId');
    expect(parsed).toMatchObject({ frequency: 'monthly', budgetId: null });
  });

  it('accepts a recurring income without budget', () => {
    expect(
      createRecurringTransactionSchema.safeParse({
        ...appCreate,
        isIncome: true,
        budgetId: undefined,
      }).success,
    ).toBe(true);
  });

  it.each([
    ['no currency', { currencyId: undefined }],
    ['an empty currency', { currencyId: '' }],
    ['an unknown frequency', { frequency: 'yearly' }],
    ['a date with a time', { date: '2026-12-01T00:00:00Z' }],
    ['a zero amount', { amount: 0 }],
  ])('rejects %s', (_case, patch) => {
    expect(
      createRecurringTransactionSchema.safeParse({ ...appCreate, ...patch })
        .success,
    ).toBe(false);
  });
});

describe('updateRecurringTransactionSchema', () => {
  it('accepts what the edit form sends', () => {
    const edit = {
      description: 'Rent',
      amount: 850,
      categoryId: 'category-id',
      date: '2027-01-01',
    };
    expect(updateRecurringTransactionSchema.parse(edit)).toEqual(edit);
  });

  it('drops isActive, groupId, isIncome and ownerId', () => {
    expect(
      updateRecurringTransactionSchema.parse({
        amount: 1,
        isActive: false,
        groupId: 'g',
        isIncome: true,
        ownerId: 'attacker',
      }),
    ).toEqual({ amount: 1 });
  });

  it('turns an empty currency into null, which keeps the current one', () => {
    expect(
      updateRecurringTransactionSchema.parse({ currencyId: '' }).currencyId,
    ).toBeNull();
  });
});
