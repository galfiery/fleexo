import { GoneException, INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerModule } from '@nestjs/throttler';
import request from 'supertest';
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
describe('POST /auth/login', () => {
  let app: INestApplication;
  const login = jest.fn();

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot(AUTH_THROTTLERS)],
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: { login } }],
    }).compile();
    app = module.createNestApplication({ logger: false });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    login.mockReset().mockResolvedValue({ accessToken: 't' });
  });

  const post = (body: unknown) =>
    request(app.getHttpServer())
      .post('/auth/login')
      .send(body as object);

  it('passes only email and password to the service', async () => {
    await post({ email: 'a@b.c', password: 'x', role: 'admin' }).expect(201, {
      accessToken: 't',
    });
    expect(login).toHaveBeenCalledWith('a@b.c', 'x');
  });

  it.each([
    ['an empty body', {}],
    ['an object as email', { email: { $ne: '' }, password: 'x' }],
    ['a number as password', { email: 'a@b.c', password: 123 }],
  ])('rejects %s without calling the service', async (_case, body) => {
    await post(body).expect(400);
    expect(login).not.toHaveBeenCalled();
  });

  it('lists the invalid fields in the 400 response', async () => {
    const res = await post({ password: 'x' }).expect(400);

    expect(res.body).toEqual({
      statusCode: 400,
      message: 'Validation failed',
      errors: [
        expect.objectContaining({ path: 'email', code: 'invalid_type' }),
      ],
    });
  });
});
