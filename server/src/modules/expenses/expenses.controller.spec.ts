import { ExecutionContext, INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ExpensesController } from './expenses.controller';
import { ExpensesService } from './expenses.service';

// Through HTTP: bodies are validated by the pipe on each route, which a
// direct call to the method would skip.
describe('ExpensesController bodies', () => {
  let app: INestApplication;
  const service = { createExpense: jest.fn(), updateExpense: jest.fn() };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [ExpensesController],
      providers: [{ provide: ExpensesService, useValue: service }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (context: ExecutionContext) => {
          context.switchToHttp().getRequest().user = { id: 'user-1' };
          return true;
        },
      })
      .compile();
    app = module.createNestApplication({ logger: false });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    for (const method of Object.values(service))
      method.mockReset().mockResolvedValue({ id: 'expense-1' });
  });

  const http = () => request(app.getHttpServer());

  /** What the app's TransactionForm sends for a new expense. */
  const expense = {
    description: 'Groceries',
    amount: 42.3,
    categoryId: 'category-id',
    ownerId: 'user-1',
    walletId: 'wallet-id',
    date: '2026-12-06',
    budgetId: null,
  };

  it('POST /expenses drops id and ownerId', async () => {
    await http()
      .post('/expenses')
      .send({ ...expense, id: 'client-id', ownerId: 'attacker' })
      .expect(201);

    expect(service.createExpense).toHaveBeenCalledWith(
      {
        description: 'Groceries',
        amount: 42.3,
        categoryId: 'category-id',
        walletId: 'wallet-id',
        date: '2026-12-06',
        budgetId: null,
      },
      'user-1',
    );
  });

  it('POST /expenses turns an empty currency into null (owner currency)', async () => {
    await http()
      .post('/expenses')
      .send({ ...expense, currencyId: '' })
      .expect(201);

    expect(service.createExpense).toHaveBeenCalledWith(
      expect.objectContaining({ currencyId: null }),
      'user-1',
    );
  });

  it.each([
    ['an amount as text', { amount: '42,30' }],
    ['a zero amount', { amount: 0 }],
    ['a missing date', { date: undefined }],
  ])('POST /expenses rejects %s', async (_case, patch) => {
    await http()
      .post('/expenses')
      .send({ ...expense, ...patch })
      .expect(400);
    expect(service.createExpense).not.toHaveBeenCalled();
  });

  it('PATCH /expenses/:id passes only the sent fields', async () => {
    await http()
      .patch('/expenses/expense-1')
      .send({ amount: 10, ownerId: 'attacker', walletId: '' })
      .expect(200);

    expect(service.updateExpense).toHaveBeenCalledWith(
      'expense-1',
      { amount: 10, walletId: null },
      'user-1',
    );
  });

  it('PATCH /expenses/:id rejects a malformed date', async () => {
    await http()
      .patch('/expenses/expense-1')
      .send({ date: '6 dicembre' })
      .expect(400);
    expect(service.updateExpense).not.toHaveBeenCalled();
  });
});
