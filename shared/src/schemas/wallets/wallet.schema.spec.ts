import { walletSchema } from './wallet.schema';

describe('walletSchema', () => {
  it('trims the title and drops anything else', () => {
    expect(
      walletSchema.parse({ title: ' Savings ', isDefault: true, ownerId: 'x' }),
    ).toEqual({ title: 'Savings' });
  });

  it.each([{}, { title: '  ' }, { title: 42 }, { title: 'x'.repeat(256) }])(
    'rejects %p',
    (body) => {
      expect(walletSchema.safeParse(body).success).toBe(false);
    },
  );
});
