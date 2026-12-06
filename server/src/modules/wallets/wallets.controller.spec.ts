import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createControllerApp } from '../../testing/create-controller-app';
import { WalletsController } from './wallets.controller';
import { WalletsService } from './wallets.service';

describe('WalletsController bodies', () => {
  let app: INestApplication;
  const service = { createWallet: jest.fn(), updateWallet: jest.fn() };

  beforeAll(async () => {
    app = await createControllerApp(WalletsController, {
      service: { provide: WalletsService, mock: service },
    });
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    for (const method of Object.values(service))
      method.mockReset().mockResolvedValue({ id: 'wallet-1' });
  });

  const http = () => request(app.getHttpServer());

  it('POST /wallets creates it for the signed-in user only', async () => {
    await http()
      .post('/wallets')
      .send({ title: ' Savings ', ownerId: 'attacker', isDefault: true })
      .expect(201);
    expect(service.createWallet).toHaveBeenCalledWith({
      title: 'Savings',
      ownerId: 'user-1',
    });
  });

  it('PATCH /wallets/:id passes only the title', async () => {
    await http()
      .patch('/wallets/wallet-1')
      .send({ title: 'Cash', isDefault: true })
      .expect(200);
    expect(service.updateWallet).toHaveBeenCalledWith('user-1', 'wallet-1', {
      title: 'Cash',
    });
  });

  it.each([{}, { title: '  ' }, { title: ['Cash'] }])(
    'rejects %p without calling the service',
    async (body) => {
      await http().post('/wallets').send(body).expect(400);
      await http().patch('/wallets/wallet-1').send(body).expect(400);
      expect(service.createWallet).not.toHaveBeenCalled();
      expect(service.updateWallet).not.toHaveBeenCalled();
    },
  );
});
