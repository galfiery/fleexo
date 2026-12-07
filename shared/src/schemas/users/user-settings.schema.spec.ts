import {
  appVersionSchema,
  updateUserSettingsSchema,
} from './user-settings.schema';

describe('updateUserSettingsSchema', () => {
  it('accepts the profile screen body, trimmed', () => {
    expect(
      updateUserSettingsSchema.parse({
        firstName: ' Mario ',
        lastName: 'Rossi',
        alias: '',
      }),
    ).toEqual({ firstName: 'Mario', lastName: 'Rossi', alias: '' });
  });

  it('accepts the preferences screen body and drops the old budgets', () => {
    expect(
      updateUserSettingsSchema.parse({ currencyId: 'eur', weeklyBudget: 10 }),
    ).toEqual({ currencyId: 'eur' });
  });

  it.each([
    ['an empty first name', { firstName: ' ' }],
    ['an alias over 200 characters', { alias: 'x'.repeat(201) }],
    ['an empty currency', { currencyId: '' }],
    ['a numeric last name', { lastName: 42 }],
  ])('rejects %s', (_case, body) => {
    expect(updateUserSettingsSchema.safeParse(body).success).toBe(false);
  });
});

describe('appVersionSchema', () => {
  it('trims the version', () => {
    expect(appVersionSchema.parse({ appVersion: ' 1.4.2 ' })).toEqual({
      appVersion: '1.4.2',
    });
  });

  it.each([{}, { appVersion: ' ' }, { appVersion: 'x'.repeat(21) }])(
    'rejects %p',
    (body) => {
      expect(appVersionSchema.safeParse(body).success).toBe(false);
    },
  );
});
