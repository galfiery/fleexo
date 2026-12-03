import { GoneException } from '@nestjs/common';
import { AuthController } from './auth.controller';

describe('AuthController.register', () => {
  it('no longer creates accounts without a verified email', () => {
    const authService = { register: jest.fn(), createUser: jest.fn() };
    const controller = new AuthController(authService as any);

    expect(() => controller.register()).toThrow(GoneException);
    expect(authService.register).not.toHaveBeenCalled();
  });
});
