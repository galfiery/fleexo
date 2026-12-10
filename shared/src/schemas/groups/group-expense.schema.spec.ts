import {
  createGroupExpenseSchema,
  updateGroupExpenseSchema,
} from './group-expense.schema';
import { MAX_GROUP_MEMBERS } from '../../constants/limits';

const UUID = '3f1c2b9e-8a7d-4c6e-9b5a-1d2e3f4a5b6c';

/** What the app's ExpenseGroupForm sends. */
const appExpense = {
  amount: 12.5,
  categoryId: 'category-id',
  description: '',
  date: '2026-12-06',
  ownerId: UUID,
  splitByUsersIds: [UUID],
  currencyId: 'eur-id',
};

const pathsOf = (input: unknown) =>
  createGroupExpenseSchema
    .safeParse(input)
    .error?.issues.map((issue) => issue.path);

describe('createGroupExpenseSchema', () => {
  it('accepts what the app sends, dropping currencyId', () => {
    const expected: Partial<typeof appExpense> = { ...appExpense };
    delete expected.currencyId;
    expect(createGroupExpenseSchema.parse(appExpense)).toEqual(expected);
  });

  it('turns an empty payer into undefined (the signed-in user)', () => {
    expect(
      createGroupExpenseSchema.parse({ ...appExpense, ownerId: '' }).ownerId,
    ).toBeUndefined();
  });

  it('accepts the largest amount the column holds', () => {
    expect(
      createGroupExpenseSchema.safeParse({
        ...appExpense,
        amount: 99_999_999.99,
      }).success,
    ).toBe(true);
  });

  it.each([
    ['zero', 0],
    ['a negative amount', -5],
    ['an amount over the column', 100_000_000],
    ['an amount as text', '12.5'],
  ])('rejects %s as amount', (_case, amount) => {
    expect(pathsOf({ ...appExpense, amount })).toEqual([['amount']]);
  });

  it.each(['06/12/2026', '2026-13-01', '2026-12-06T10:00:00Z', ''])(
    'rejects %p as date',
    (date) => {
      expect(pathsOf({ ...appExpense, date })).toEqual([['date']]);
    },
  );

  it('rejects an expense split among nobody', () => {
    expect(pathsOf({ ...appExpense, splitByUsersIds: [] })).toEqual([
      ['splitByUsersIds'],
    ]);
  });

  it('counts a participant listed twice only once', () => {
    const other = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';
    expect(
      createGroupExpenseSchema.parse({
        ...appExpense,
        splitByUsersIds: [UUID, other, UUID],
      }).splitByUsersIds,
    ).toEqual([UUID, other]);
  });

  it('bounds the participants as sent, repeated ids included', () => {
    expect(
      createGroupExpenseSchema.safeParse({
        ...appExpense,
        splitByUsersIds: Array(MAX_GROUP_MEMBERS).fill(UUID),
      }).success,
    ).toBe(true);
    expect(
      pathsOf({
        ...appExpense,
        splitByUsersIds: Array(MAX_GROUP_MEMBERS + 1).fill(UUID),
      }),
    ).toEqual([['splitByUsersIds']]);
  });

  it('rejects ids that are not rows inside the list', () => {
    expect(pathsOf({ ...appExpense, splitByUsersIds: [UUID, ''] })).toEqual([
      ['splitByUsersIds', 1],
    ]);
  });

  it('rejects a missing category', () => {
    expect(pathsOf({ ...appExpense, categoryId: '' })).toEqual([
      ['categoryId'],
    ]);
  });
});

describe('updateGroupExpenseSchema', () => {
  it('also requires the expense id', () => {
    expect(updateGroupExpenseSchema.safeParse(appExpense).success).toBe(false);
    expect(
      updateGroupExpenseSchema.parse({ ...appExpense, id: 'expense-1' }).id,
    ).toBe('expense-1');
  });
});
