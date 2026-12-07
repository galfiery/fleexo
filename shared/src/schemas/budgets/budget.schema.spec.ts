import { createBudgetSchema, updateBudgetSchema } from './budget.schema';

/** What the app's BudgetForm sends for a standard monthly budget. */
const standard = {
  title: 'Food',
  amount: 300,
  categoryId: 'category-id',
  walletId: 'wallet-id',
  type: 'standard',
  frequency: 'monthly',
  startDate: '2026-11-30T23:00:00.000Z',
  endDate: '2026-12-06T10:15:00.000Z',
  dayOfWeek: undefined,
  dayOfMonth: 1,
};

/** What it sends for a long budget. */
const long = {
  title: 'Holidays',
  amount: 2000,
  categoryId: 'category-id',
  walletId: 'wallet-id',
  type: 'long',
  frequency: 'monthly',
  startDate: '2026-11-30T23:00:00.000Z',
  endDate: '2027-02-27T23:00:00.000Z',
};

const pathsOf = (schema: typeof createBudgetSchema, input: unknown) =>
  schema.safeParse(input).error?.issues.map((issue) => issue.path);

describe('createBudgetSchema', () => {
  it('accepts a standard budget as the app sends it', () => {
    expect(createBudgetSchema.parse(standard)).toMatchObject({
      type: 'standard',
      dayOfMonth: 1,
    });
  });

  it('accepts a long budget as the app sends it', () => {
    expect(createBudgetSchema.parse(long)).toMatchObject({ type: 'long' });
  });

  it('accepts plain YYYY-MM-DD dates too', () => {
    expect(
      createBudgetSchema.safeParse({
        ...long,
        startDate: '2026-12-01',
        endDate: '2027-02-28',
      }).success,
    ).toBe(true);
  });

  it('does not need dates for a standard budget', () => {
    const { startDate, endDate, ...withoutDates } = standard;
    expect([startDate, endDate]).toHaveLength(2);
    expect(createBudgetSchema.safeParse(withoutDates).success).toBe(true);
  });

  it('requires both dates for a long budget', () => {
    expect(
      pathsOf(createBudgetSchema, {
        ...long,
        startDate: undefined,
        endDate: undefined,
      }),
    ).toEqual([['startDate'], ['endDate']]);
  });

  it('rejects a long budget that ends before it starts', () => {
    expect(
      pathsOf(createBudgetSchema, {
        ...long,
        startDate: long.endDate,
        endDate: long.startDate,
      }),
    ).toEqual([['endDate']]);
  });

  it.each([
    ['a day of month over 28', { dayOfMonth: 31 }, 'dayOfMonth'],
    ['a fractional day of month', { dayOfMonth: 1.5 }, 'dayOfMonth'],
    ['a day of week over 6', { dayOfWeek: 7 }, 'dayOfWeek'],
    ['an unknown frequency', { frequency: 'yearly' }, 'frequency'],
    ['an unknown type', { type: 'forever' }, 'type'],
    ['an empty wallet', { walletId: '' }, 'walletId'],
    ['a date that is not a date', { startDate: 'tomorrow' }, 'startDate'],
    ['a blank title', { title: ' ' }, 'title'],
  ])('rejects %s', (_case, patch, field) => {
    expect(pathsOf(createBudgetSchema, { ...standard, ...patch })).toEqual([
      [field],
    ]);
  });
});

describe('updateBudgetSchema', () => {
  it('accepts the whole form, as the app sends it', () => {
    expect(updateBudgetSchema.safeParse(standard).success).toBe(true);
    expect(updateBudgetSchema.safeParse(long).success).toBe(true);
  });

  it('treats an empty wallet as "keep the current one"', () => {
    expect(
      updateBudgetSchema.parse({ ...standard, walletId: '' }).walletId,
    ).toBeUndefined();
  });

  it('accepts a partial update', () => {
    expect(updateBudgetSchema.parse({ amount: 50 })).toEqual({ amount: 50 });
  });

  it('still requires ordered dates when switching to long', () => {
    expect(
      updateBudgetSchema.safeParse({ type: 'long', startDate: long.startDate })
        .success,
    ).toBe(false);
  });

  it('drops ownerId, id and isActive', () => {
    expect(
      updateBudgetSchema.parse({
        amount: 50,
        ownerId: 'attacker',
        id: 'x',
        isActive: false,
      }),
    ).toEqual({ amount: 50 });
  });
});
