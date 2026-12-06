import { feedbackSchema } from './feedback.schema';

describe('feedbackSchema', () => {
  it('trims the message and drops identity fields', () => {
    expect(
      feedbackSchema.parse({ message: ' Great app ', email: 'x@y.it' }),
    ).toEqual({ message: 'Great app' });
  });

  it('accepts 2000 characters after trimming', () => {
    expect(
      feedbackSchema.safeParse({ message: ` ${'x'.repeat(2000)} ` }).success,
    ).toBe(true);
  });

  it.each([{}, { message: '   ' }, { message: 'x'.repeat(2001) }])(
    'rejects %p',
    (body) => {
      expect(feedbackSchema.safeParse(body).success).toBe(false);
    },
  );
});
