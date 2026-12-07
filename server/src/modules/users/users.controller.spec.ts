import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createControllerApp } from '../../testing/create-controller-app';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

describe('UsersController bodies', () => {
  let app: INestApplication;
  const service = { updateAppVersion: jest.fn() };

  beforeAll(async () => {
    app = await createControllerApp(UsersController, {
      service: { provide: UsersService, mock: service },
    });
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    service.updateAppVersion.mockReset().mockResolvedValue(true);
  });

  const http = () => request(app.getHttpServer());

  it('PATCH /users/app-version stores the trimmed version', async () => {
    await http()
      .patch('/users/app-version')
      .send({ appVersion: ' 1.4.2 ' })
      .expect(200);
    expect(service.updateAppVersion).toHaveBeenCalledWith('user-1', '1.4.2');
  });

  it.each([{}, { appVersion: '' }, { appVersion: 'x'.repeat(21) }])(
    'PATCH /users/app-version rejects %p',
    async (body) => {
      await http().patch('/users/app-version').send(body).expect(400);
      expect(service.updateAppVersion).not.toHaveBeenCalled();
    },
  );
});
