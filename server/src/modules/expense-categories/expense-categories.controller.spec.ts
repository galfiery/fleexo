import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createControllerApp } from '../../testing/create-controller-app';
import { ExpenseCategoriesController } from './expense-categories.controller';
import { ExpenseCategoriesService } from './expense-categories.service';

describe('ExpenseCategoriesController bodies', () => {
  let app: INestApplication;
  const service = { syncCategories: jest.fn(), createCategory: jest.fn() };

  beforeAll(async () => {
    app = await createControllerApp(ExpenseCategoriesController, {
      service: { provide: ExpenseCategoriesService, mock: service },
    });
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    for (const method of Object.values(service))
      method.mockReset().mockResolvedValue(undefined);
  });

  const http = () => request(app.getHttpServer());

  /** Rows as the app's category settings screen sends them. */
  const existing = {
    id: 'cat-1',
    code: 'GYM',
    description: 'Gym',
    icon: 'barbell',
    color: 'red',
    deleted: false,
  };
  const removedBeforeSaving = {
    id: 'new_1733500000000',
    code: '',
    description: '',
    icon: '',
    color: 'rgba(245, 158, 11, 0.5)',
    isIncome: false,
    deleted: true,
    __isNew: true,
  };

  it('PUT /expense-categories/sync passes the rows without app-only fields', async () => {
    await http()
      .put('/expense-categories/sync')
      .send({ categories: [existing, removedBeforeSaving] })
      .expect(200);

    const [user, rows] = service.syncCategories.mock.calls[0];
    expect(user).toEqual({ id: 'user-1' });
    expect(rows).toHaveLength(2);
    expect(rows[1]).toEqual({
      id: 'new_1733500000000',
      description: '',
      icon: '',
      color: 'rgba(245, 158, 11, 0.5)',
      isIncome: false,
      deleted: true,
    });
  });

  it('PUT /expense-categories/sync rejects a row that stays without a name', async () => {
    const res = await http()
      .put('/expense-categories/sync')
      .send({ categories: [{ ...removedBeforeSaving, deleted: false }] })
      .expect(400);
    expect(res.body.errors[0].path).toBe('categories.0.description');
    expect(service.syncCategories).not.toHaveBeenCalled();
  });

  it('POST /expense-categories creates it for the signed-in user only', async () => {
    await http()
      .post('/expense-categories')
      .send({
        code: 'GYM',
        description: 'Gym',
        ownerId: 'attacker',
        walletId: '',
        icon: 'barbell',
        color: 'red',
      })
      .expect(201);
    expect(service.createCategory).toHaveBeenCalledWith('user-1', {
      code: 'GYM',
      description: 'Gym',
      walletId: null,
      icon: 'barbell',
      color: 'red',
    });
  });

  it('POST /expense-categories rejects a description over 45 characters', async () => {
    await http()
      .post('/expense-categories')
      .send({ code: 'X', description: 'x'.repeat(46), icon: 'i', color: 'c' })
      .expect(400);
    expect(service.createCategory).not.toHaveBeenCalled();
  });
});
