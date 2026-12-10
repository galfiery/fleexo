import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerModule } from '@nestjs/throttler';
import request from 'supertest';
import { AUTH_THROTTLERS, getClientIp } from './auth-throttling';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('auth rate limits', () => {
  let app: INestApplication;

  beforeEach(async () => {
    process.env.RENDER = 'true';
    const ok = jest.fn().mockResolvedValue(true);
    const module = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot(AUTH_THROTTLERS)],
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: {
            login: ok,
            sendVerificationEmail: ok,
            verifyEmailAndRegister: ok,
            forgotPassword: ok,
          },
        },
      ],
    }).compile();
    app = module.createNestApplication({ logger: false });
    await app.init();
  });

  afterEach(async () => {
    delete process.env.RENDER;
    await app.close();
  });

  const post = async (path: string, ip: string, email?: string) =>
    (
      await request(app.getHttpServer())
        .post(`/auth/${path}`)
        .set('cf-connecting-ip', ip)
        // Must not matter: the client controls it.
        .set('x-forwarded-for', String(Math.random()))
        // A body every route accepts: each one drops the keys it does not use.
        .send({
          email,
          password: 'password1',
          firstName: 'Mario',
          lastName: 'Rossi',
          token: '123456',
        })
    ).status;

  it.each(['register/send-verification', 'forgot-password'])(
    '%s: 5 per email, from any address',
    async (path) => {
      for (let i = 0; i < 5; i++)
        expect(await post(path, `1.1.1.${i}`, 'a@b.c')).toBe(201);

      expect(await post(path, '1.1.1.9', ' A@B.C ')).toBe(429);
      expect(await post(path, '1.1.1.9', 'other@b.c')).toBe(201);
    },
  );

  it('login: 10 per email and address, without locking the owner out', async () => {
    for (let i = 0; i < 10; i++)
      expect(await post('login', '1.1.1.1', 'a@b.c')).toBe(201);

    expect(await post('login', '1.1.1.1', 'a@b.c')).toBe(429);
    expect(await post('login', '2.2.2.2', 'a@b.c')).toBe(201);
    expect(await post('login', '1.1.1.1', 'other@b.c')).toBe(201);
  });

  it('verify: 30 per address, whatever the email', async () => {
    for (let i = 0; i < 30; i++)
      expect(await post('register/verify', '1.1.1.1', `${i}@b.c`)).toBe(201);

    expect(await post('register/verify', '1.1.1.1', 'x@b.c')).toBe(429);
    expect(await post('register/verify', '2.2.2.2', 'x@b.c')).toBe(201);
  });

  it('only trusts the Cloudflare header on Render', () => {
    const req = { headers: { 'cf-connecting-ip': '9.9.9.9' }, ip: '1.1.1.1' };
    expect(getClientIp(req)).toBe('9.9.9.9');

    delete process.env.RENDER;
    expect(getClientIp(req)).toBe('1.1.1.1');
  });
});
