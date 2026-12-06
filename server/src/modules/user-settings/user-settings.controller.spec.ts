import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createControllerApp } from '../../testing/create-controller-app';
import { UserSettingsController } from './user-settings.controller';
import { UserSettingsService } from './user-settings.service';

describe('UserSettingsController bodies', () => {
  let app: INestApplication;
  const service = { updateUserSettingsByUserId: jest.fn() };

  beforeAll(async () => {
    app = await createControllerApp(UserSettingsController, {
      service: { provide: UserSettingsService, mock: service },
    });
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    service.updateUserSettingsByUserId.mockReset().mockResolvedValue({});
  });

  const http = () => request(app.getHttpServer());

  it('passes the profile fields, trimmed, without anything else', async () => {
    await http()
      .patch('/user-settings')
      .send({
        firstName: ' Mario ',
        lastName: 'Rossi',
        alias: '',
        email: 'new@mail.it',
        weeklyBudget: 100,
      })
      .expect(200);
    expect(service.updateUserSettingsByUserId).toHaveBeenCalledWith('user-1', {
      firstName: 'Mario',
      lastName: 'Rossi',
      alias: '',
    });
  });

  it.each([{ firstName: '' }, { currencyId: '' }, { alias: 42 }])(
    'rejects %p',
    async (body) => {
      await http().patch('/user-settings').send(body).expect(400);
      expect(service.updateUserSettingsByUserId).not.toHaveBeenCalled();
    },
  );
});
