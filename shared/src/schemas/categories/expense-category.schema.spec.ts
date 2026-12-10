import {
  createExpenseCategorySchema,
  syncExpenseCategoriesSchema,
} from './expense-category.schema';

describe('createExpenseCategorySchema', () => {
  /** What the app's useExpenseCategories hook sends. */
  const body = {
    code: 'GYM',
    description: 'Gym',
    isIncome: false,
    ownerId: 'user-1',
    walletId: 'wallet-1',
    icon: 'barbell',
    color: 'rgba(245, 158, 11, 0.5)',
  };

  it('accepts the app body and drops ownerId', () => {
    const parsed = createExpenseCategorySchema.parse(body);
    expect(parsed).not.toHaveProperty('ownerId');
    expect(parsed.walletId).toBe('wallet-1');
  });

  it('turns an empty wallet into none', () => {
    expect(
      createExpenseCategorySchema.parse({ ...body, walletId: '' }).walletId,
    ).toBeNull();
  });

  it.each([
    ['an empty description', { description: ' ' }],
    ['a description over 45 characters', { description: 'x'.repeat(46) }],
    ['a missing icon', { icon: undefined }],
    ['a color over 25 characters', { color: 'x'.repeat(26) }],
  ])('rejects %s', (_case, patch) => {
    expect(
      createExpenseCategorySchema.safeParse({ ...body, ...patch }).success,
    ).toBe(false);
  });
});

describe('syncExpenseCategoriesSchema', () => {
  /** An existing row as the settings screen keeps it. */
  const existing = {
    id: 'cat-1',
    code: 'GYM',
    description: 'Gym',
    icon: 'barbell',
    color: 'red',
    locked: false,
    deleted: false,
  };
  /** A row added with "+" and not filled in yet. */
  const added = {
    id: 'new_1733500000000',
    description: '',
    icon: '',
    color: 'rgba(245, 158, 11, 0.5)',
    isIncome: true,
    code: '',
    deleted: false,
    __isNew: true,
  };

  it('keeps the fields the server uses and drops the rest', () => {
    const { categories } = syncExpenseCategoriesSchema.parse({
      categories: [existing],
    });
    expect(categories).toEqual([
      {
        id: 'cat-1',
        description: 'Gym',
        icon: 'barbell',
        color: 'red',
        deleted: false,
      },
    ]);
  });

  it('accepts an empty new row that was deleted', () => {
    expect(
      syncExpenseCategoriesSchema.safeParse({
        categories: [existing, { ...added, deleted: true }],
      }).success,
    ).toBe(true);
  });

  it('accepts a deleted row with only its id', () => {
    expect(
      syncExpenseCategoriesSchema.safeParse({
        categories: [{ id: 'cat-1', deleted: true }],
      }).success,
    ).toBe(true);
  });

  it('rejects an empty row that stays, naming its fields', () => {
    const result = syncExpenseCategoriesSchema.safeParse({
      categories: [existing, added],
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path.join('.'))).toEqual([
      'categories.1.description',
      'categories.1.icon',
    ]);
  });

  it.each([{}, { categories: 'all' }, { categories: [{ description: 'x' }] }])(
    'rejects %p',
    (body) => {
      expect(syncExpenseCategoriesSchema.safeParse(body).success).toBe(false);
    },
  );
});
