import { getResetPasswordLink } from './links';

describe('getResetPasswordLink', () => {
  afterEach(() => delete process.env.LINKS_BASE_URL);

  it.each([
    [
      undefined,
      'https://galfiery.github.io/fleexo/invite/reset-password?token=abc',
    ],
    ['', 'https://galfiery.github.io/fleexo/invite/reset-password?token=abc'],
    [
      'https://x.github.io/fleexo',
      'https://x.github.io/fleexo/invite/reset-password?token=abc',
    ],
    [
      'https://x.github.io/fleexo/',
      'https://x.github.io/fleexo/invite/reset-password?token=abc',
    ],
  ])('with LINKS_BASE_URL %j', (base, expected) => {
    if (base !== undefined) process.env.LINKS_BASE_URL = base;

    expect(getResetPasswordLink('abc')).toBe(expected);
  });
});
