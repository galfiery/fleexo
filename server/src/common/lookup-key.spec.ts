import { isLookupKey } from './lookup-key';

describe('isLookupKey', () => {
  it('accepts a non-blank string', () => {
    expect(isLookupKey('123456')).toBe(true);
  });

  it.each([[undefined], [null], [''], ['   '], [42], [{}], [['token']]])(
    'refuses %j',
    (value) => {
      expect(isLookupKey(value)).toBe(false);
    },
  );
});
