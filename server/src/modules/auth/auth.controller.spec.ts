import { BadRequestException, GoneException } from '@nestjs/common';
import { AuthController } from './auth.controller';

describe('AuthController.register', () => {
  it('no longer creates accounts without a verified email', () => {
    const authService = { register: jest.fn(), createUser: jest.fn() };
    const controller = new AuthController(authService as any);

    expect(() => controller.register()).toThrow(GoneException);
    expect(authService.register).not.toHaveBeenCalled();
  });
});

describe('AuthController.login', () => {
  const setup = () => {
    const authService = { login: jest.fn().mockResolvedValue('session') };
    const controller = new AuthController(authService as any);
    return { authService, controller };
  };

  it('passes only email and password to the service', async () => {
    const { authService, controller } = setup();

    await expect(
      controller.login({ email: 'a@b.c', password: 'x', role: 'admin' }),
    ).resolves.toBe('session');
    expect(authService.login).toHaveBeenCalledWith('a@b.c', 'x');
  });

  it.each([
    ['an empty body', {}],
    ['an object as email', { email: { $ne: '' }, password: 'x' }],
    ['a number as password', { email: 'a@b.c', password: 123 }],
  ])('rejects %s without calling the service', async (_case, body) => {
    const { authService, controller } = setup();

    await expect(controller.login(body)).rejects.toThrow(BadRequestException);
    expect(authService.login).not.toHaveBeenCalled();
  });

  it('lists the invalid fields in the 400 response', async () => {
    const { controller } = setup();

    const error: BadRequestException = await controller
      .login({ password: 'x' })
      .catch((e: BadRequestException) => e);

    expect(error.getResponse()).toEqual({
      statusCode: 400,
      message: 'Validation failed',
      errors: [
        expect.objectContaining({ path: 'email', code: 'invalid_type' }),
      ],
    });
  });
});
