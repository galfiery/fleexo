import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';
import { ZodValidationPipe } from './zod-validation.pipe';

describe('ZodValidationPipe', () => {
  const pipe = new ZodValidationPipe(
    z.object({
      name: z.string().min(1),
      amount: z.number().positive(),
      tags: z.array(z.string()).optional(),
    }),
  );

  const errorsOf = (value: unknown) => {
    try {
      pipe.transform(value);
    } catch (error) {
      expect(error).toBeInstanceOf(BadRequestException);
      return (error as BadRequestException).getResponse();
    }
    throw new Error('expected the pipe to reject the value');
  };

  it('returns a valid body as parsed', () => {
    expect(
      pipe.transform({ name: 'Rent', amount: 10, tags: ['home'] }),
    ).toEqual({ name: 'Rent', amount: 10, tags: ['home'] });
  });

  it('drops keys the schema does not declare', () => {
    expect(
      pipe.transform({ name: 'Rent', amount: 10, ownerId: 'u2', id: 'x' }),
    ).toEqual({ name: 'Rent', amount: 10 });
  });

  it('answers 400 with one entry per invalid field', () => {
    expect(errorsOf({ name: '', amount: '10' })).toEqual({
      statusCode: 400,
      message: 'Validation failed',
      errors: [
        expect.objectContaining({ path: 'name', code: 'too_small' }),
        expect.objectContaining({ path: 'amount', code: 'invalid_type' }),
      ],
    });
  });

  it.each([
    ['an object instead of a string', { name: { $ne: '' }, amount: 1 }, 'name'],
    ['an array instead of a string', { name: ['a'], amount: 1 }, 'name'],
    ['a missing field', { name: 'Rent' }, 'amount'],
  ])('rejects %s', (_case, value, path) => {
    expect(errorsOf(value)).toMatchObject({
      errors: [expect.objectContaining({ path, code: 'invalid_type' })],
    });
  });

  it('joins nested paths with dots', () => {
    expect(
      errorsOf({ name: 'Rent', amount: 1, tags: ['ok', 3] }),
    ).toMatchObject({ errors: [expect.objectContaining({ path: 'tags.1' })] });
  });

  it('describes each error like checkForm: kind, min and max', () => {
    const bounded = new ZodValidationPipe(
      z.object({
        title: z.string().max(3),
        code: z.string().min(4),
        amount: z.number().min(1).max(9),
        email: z.email(),
        tags: z.array(z.string().min(2)),
      }),
    );
    let response: unknown;
    try {
      bounded.transform({
        title: 'Too long',
        code: '',
        amount: 10,
        email: 'not-an-email',
        tags: ['ok', 'x'],
      });
    } catch (error) {
      response = (error as BadRequestException).getResponse();
    }

    expect(response).toMatchObject({
      errors: [
        { path: 'title', kind: 'tooLong', max: 3 },
        // Empty, so required, whatever bound it broke.
        { path: 'code', kind: 'required' },
        { path: 'amount', kind: 'outOfRange', max: 9 },
        { path: 'email', kind: 'invalid' },
        { path: 'tags.1', kind: 'tooShort', min: 2 },
      ],
    });
  });

  it.each([undefined, null, 'text', [{ name: 'Rent', amount: 1 }]])(
    'rejects %p as body, with an empty path',
    (value) => {
      expect(errorsOf(value)).toMatchObject({
        errors: [expect.objectContaining({ path: '', code: 'invalid_type' })],
      });
    },
  );
});
