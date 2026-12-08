import {
  BadRequestException,
  GoneException,
  INestApplication,
} from '@nestjs/common';
import { AUTH_ERROR_CODES } from '@fleexo/shared';
import { ThrottlerModule } from '@nestjs/throttler';
import request from 'supertest';
import { createControllerApp } from '../../testing/create-controller-app';
import { AUTH_THROTTLERS } from './auth-throttling';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController.register', () => {
  it('no longer creates accounts without a verified email', () => {
    const authService = { register: jest.fn(), createUser: jest.fn() };
    const controller = new AuthController(authService as any);

    expect(() => controller.register()).toThrow(GoneException);
    expect(authService.register).not.toHaveBeenCalled();
  });
});

// Through HTTP: the body is validated by the pipe on the route, which a
// direct call to the method would skip.
describe('auth routes with a body schema', () => {
  let app: INestApplication;
  const service = {
    login: jest.fn(),
    sendVerificationEmail: jest.fn(),
    verifyEmailAndRegister: jest.fn(),
    forgotPassword: jest.fn(),
    resetPassword: jest.fn(),
    changePassword: jest.fn(),
    googleLogin: jest.fn(),
    appleLogin: jest.fn(),
  };
  const signedIn = { id: 'user-1' };

  beforeAll(async () => {
    app = await createControllerApp(AuthController, {
      service: { provide: AuthService, mock: service },
      user: signedIn,
      imports: [ThrottlerModule.forRoot(AUTH_THROTTLERS)],
    });
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    for (const method of Object.values(service))
      method.mockReset().mockResolvedValue(true);
  });

  const send = (method: 'post' | 'put', path: string, body: unknown) =>
    request(app.getHttpServer())
      [method](`/auth/${path}`)
      .send(body as object);

  const form = {
    firstName: ' Mario ',
    lastName: 'Rossi',
    email: ' Mario@Example.com ',
    password: 'password1',
  };
  const parsedForm = {
    ...form,
    firstName: 'Mario',
    email: 'mario@example.com',
  };

  describe('POST /auth/login', () => {
    it('passes only the normalized email and the password', async () => {
      await send('post', 'login', {
        email: ' A@B.C ',
        password: 'x',
        role: 'admin',
      }).expect(201);
      expect(service.login).toHaveBeenCalledWith('a@b.c', 'x');
    });

    it.each([
      ['an empty body', {}],
      ['an object as email', { email: { $ne: '' }, password: 'x' }],
      ['a number as password', { email: 'a@b.c', password: 123 }],
    ])('rejects %s without calling the service', async (_case, body) => {
      await send('post', 'login', body).expect(400);
      expect(service.login).not.toHaveBeenCalled();
    });

    it('lists the invalid fields in the 400 response', async () => {
      const res = await send('post', 'login', { password: 'x' }).expect(400);

      expect(res.body).toEqual({
        statusCode: 400,
        message: 'Validation failed',
        errors: [
          expect.objectContaining({ path: 'email', code: 'invalid_type' }),
        ],
      });
    });
  });

  describe('POST /auth/register/send-verification', () => {
    it('passes the normalized form, without social ids', async () => {
      await send('post', 'register/send-verification', {
        ...form,
        googleId: null,
        appleId: 'apple-1',
      }).expect(201);
      expect(service.sendVerificationEmail).toHaveBeenCalledWith(parsedForm);
    });

    it('rejects a short password before sending any email', async () => {
      const res = await send('post', 'register/send-verification', {
        ...form,
        password: 'short',
      }).expect(400);

      expect(res.body.errors).toEqual([
        expect.objectContaining({ path: 'password', code: 'too_small' }),
      ]);
      expect(service.sendVerificationEmail).not.toHaveBeenCalled();
    });
  });

  describe('POST /auth/register/verify', () => {
    it('passes the code and the form separately', async () => {
      await send('post', 'register/verify', {
        ...form,
        token: ' 123456 ',
      }).expect(201);
      expect(service.verifyEmailAndRegister).toHaveBeenCalledWith(
        '123456',
        parsedForm,
      );
    });

    it('rejects a missing code', async () => {
      await send('post', 'register/verify', form).expect(400);
      expect(service.verifyEmailAndRegister).not.toHaveBeenCalled();
    });
  });

  describe('POST /auth/google', () => {
    it('passes the token', async () => {
      await send('post', 'google', { idToken: 'google-token' }).expect(201);
      expect(service.googleLogin).toHaveBeenCalledWith('google-token');
    });

    it.each([{}, { idToken: '' }, { idToken: ['a', 'b'] }])(
      'rejects %p',
      async (body) => {
        await send('post', 'google', body).expect(400);
        expect(service.googleLogin).not.toHaveBeenCalled();
      },
    );
  });

  describe('POST /auth/apple', () => {
    it('passes the token and the names of a first sign-in', async () => {
      await send('post', 'apple', {
        identityToken: 'apple-token',
        firstName: ' Mario ',
        lastName: 'Rossi',
      }).expect(201);
      expect(service.appleLogin).toHaveBeenCalledWith(
        'apple-token',
        'Mario',
        'Rossi',
      );
    });

    it('passes no names on a later sign-in', async () => {
      await send('post', 'apple', {
        identityToken: 'apple-token',
        firstName: null,
      }).expect(201);
      expect(service.appleLogin).toHaveBeenCalledWith(
        'apple-token',
        undefined,
        undefined,
      );
    });

    it.each([{}, { identityToken: ' ' }, { identityToken: 'a', lastName: 7 }])(
      'rejects %p',
      async (body) => {
        await send('post', 'apple', body).expect(400);
        expect(service.appleLogin).not.toHaveBeenCalled();
      },
    );
  });

  describe('POST /auth/forgot-password', () => {
    it('passes the normalized email', async () => {
      await send('post', 'forgot-password', { email: ' A@B.C ' }).expect(201);
      expect(service.forgotPassword).toHaveBeenCalledWith('a@b.c');
    });

    it('rejects an object as email', async () => {
      await send('post', 'forgot-password', { email: { $ne: '' } }).expect(400);
      expect(service.forgotPassword).not.toHaveBeenCalled();
    });
  });

  describe('POST /auth/reset-password', () => {
    it('passes token and new password', async () => {
      await send('post', 'reset-password', {
        token: 't-1',
        newPassword: 'password1',
      }).expect(201);
      expect(service.resetPassword).toHaveBeenCalledWith({
        token: 't-1',
        newPassword: 'password1',
      });
    });

    it.each([
      ['a missing token', { newPassword: 'password1' }],
      ['a short password', { token: 't-1', newPassword: 'short' }],
    ])('rejects %s', async (_case, body) => {
      await send('post', 'reset-password', body).expect(400);
      expect(service.resetPassword).not.toHaveBeenCalled();
    });
  });

  describe('PUT /auth/change-password', () => {
    it('passes the signed-in user and both passwords', async () => {
      await send('put', 'change-password', {
        currentPassword: 'old',
        newPassword: 'password1',
      }).expect(200);
      expect(service.changePassword).toHaveBeenCalledWith(signedIn, {
        currentPassword: 'old',
        newPassword: 'password1',
      });
    });

    it('answers with the new token', async () => {
      service.changePassword.mockResolvedValueOnce({ accessToken: 'new-jwt' });

      const res = await send('put', 'change-password', {
        currentPassword: 'old',
        newPassword: 'password1',
      }).expect(200);

      expect(res.body).toEqual({ accessToken: 'new-jwt' });
    });

    it('answers a wrong current password with 400 and its code', async () => {
      service.changePassword.mockRejectedValueOnce(
        new BadRequestException({
          statusCode: 400,
          message: 'The current password is wrong.',
          code: AUTH_ERROR_CODES.wrongPassword,
        }),
      );

      const res = await send('put', 'change-password', {
        currentPassword: 'old',
        newPassword: 'password1',
      }).expect(400);

      expect(res.body.code).toBe(AUTH_ERROR_CODES.wrongPassword);
    });

    it('rejects a short new password', async () => {
      await send('put', 'change-password', {
        currentPassword: 'old',
        newPassword: 'short',
      }).expect(400);
      expect(service.changePassword).not.toHaveBeenCalled();
    });
  });
});
