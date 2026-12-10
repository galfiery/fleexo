import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createControllerApp } from '../../testing/create-controller-app';
import { BudgetsController } from './budgets.controller';
import { BudgetsService } from './budgets.service';

describe('BudgetsController bodies', () => {
  let app: INestApplication;
  const service = { create: jest.fn(), update: jest.fn() };

  beforeAll(async () => {
    app = await createControllerApp(BudgetsController, {
      service: { provide: BudgetsService, mock: service },
    });
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    for (const method of Object.values(service))
      method.mockReset().mockResolvedValue(true);
  });

  const http = () => request(app.getHttpServer());

  /** What the app's BudgetForm sends for a long budget. */
  const long = {
    title: 'Holidays',
    amount: 2000,
    categoryId: 'category-id',
    walletId: 'wallet-id',
    type: 'long',
    frequency: 'monthly',
    startDate: '2026-11-30T23:00:00.000Z',
    endDate: '2027-02-27T23:00:00.000Z',
  };

  it('POST /budgets passes the budget, dropping ownerId and id', async () => {
    await http()
      .post('/budgets')
      .send({ ...long, ownerId: 'attacker', id: 'other-budget' })
      .expect(201);
    expect(service.create).toHaveBeenCalledWith('user-1', long);
  });

  it.each([
    [
      'a long budget without dates',
      { startDate: undefined, endDate: undefined },
    ],
    ['a monthly day over 28', { type: 'standard', dayOfMonth: 31 }],
    ['an empty wallet', { walletId: '' }],
  ])('POST /budgets rejects %s', async (_case, patch) => {
    await http()
      .post('/budgets')
      .send({ ...long, ...patch })
      .expect(400);
    expect(service.create).not.toHaveBeenCalled();
  });

  it('PUT /budgets/:id keeps the wallet when it is empty', async () => {
    await http()
      .put('/budgets/budget-1')
      .send({ ...long, walletId: '' })
      .expect(200);
    expect(service.update).toHaveBeenCalledWith(
      'budget-1',
      'user-1',
      expect.not.objectContaining({ walletId: expect.anything() }),
    );
  });

  it('PUT /budgets/:id rejects a long budget ending before it starts', async () => {
    await http()
      .put('/budgets/budget-1')
      .send({ ...long, startDate: long.endDate, endDate: long.startDate })
      .expect(400);
    expect(service.update).not.toHaveBeenCalled();
  });
});
