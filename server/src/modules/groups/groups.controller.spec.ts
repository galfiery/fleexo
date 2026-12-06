import { INestApplication, RequestMethod } from '@nestjs/common';
import {
  GUARDS_METADATA,
  METHOD_METADATA,
  PATH_METADATA,
} from '@nestjs/common/constants';
import request from 'supertest';
import { createControllerApp } from '../../testing/create-controller-app';
import { GroupsController } from './groups.controller';
import { GroupsService } from './groups.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

describe('GroupsController', () => {
  it('requires JWT authentication for every route, including leave', () => {
    const guards = Reflect.getMetadata(GUARDS_METADATA, GroupsController);
    expect(guards).toContain(JwtAuthGuard);
  });

  describe('leaveGroup', () => {
    it("delegates to the service using only the authenticated user's own id", async () => {
      const groupsService: any = {
        leaveGroup: jest.fn().mockResolvedValue(true),
      };
      const controller = new GroupsController(groupsService);

      const currentUser: any = { id: 'member-1' };
      await controller.leaveGroup(currentUser, 'group-1');

      // No caller-supplied userId in the request body/params can reach the
      // service — only the id extracted from the verified JWT is used, so
      // the endpoint cannot be abused to remove another user's membership.
      expect(groupsService.leaveGroup).toHaveBeenCalledWith(
        'group-1',
        'member-1',
      );
      expect(groupsService.leaveGroup).toHaveBeenCalledTimes(1);
    });
  });

  describe('acceptInvite', () => {
    it('takes the token from the body, never from the URL', () => {
      const handler = GroupsController.prototype.acceptInvite;
      expect(Reflect.getMetadata(PATH_METADATA, handler)).toBe(
        'invites/accept',
      );
      expect(Reflect.getMetadata(METHOD_METADATA, handler)).toBe(
        RequestMethod.POST,
      );
    });

    it('passes the body token and the authenticated user id', async () => {
      const groupsService: any = {
        acceptInvite: jest.fn().mockResolvedValue({ id: 'group-1' }),
      };
      const controller = new GroupsController(groupsService);

      await controller.acceptInvite({ id: 'member-1' } as any, {
        token: 'token',
      });

      expect(groupsService.acceptInvite).toHaveBeenCalledWith(
        'token',
        'member-1',
      );
    });
  });
});

// Through HTTP: bodies are validated by the pipe on each route, which a
// direct call to the method would skip.
describe('GroupsController bodies', () => {
  let app: INestApplication;
  const service = {
    createGroup: jest.fn(),
    acceptInvite: jest.fn(),
    createExpenseGroup: jest.fn(),
    updateExpenseGroup: jest.fn(),
    updateGroup: jest.fn(),
  };
  const UUID = '3f1c2b9e-8a7d-4c6e-9b5a-1d2e3f4a5b6c';

  beforeAll(async () => {
    app = await createControllerApp(GroupsController, {
      service: { provide: GroupsService, mock: service },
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

  /** A copy of the body without the key the route is expected to drop. */
  const without = <T extends object>(body: T, key: keyof T) => {
    const copy = { ...body };
    delete copy[key];
    return copy;
  };

  const group = {
    name: 'Trip',
    description: 'Summer trip',
    icon: 'plane',
    color: '#fff',
    ownerId: 'attacker',
    currencyId: 'eur-id',
    usersIds: ['user-1'],
  };

  const expense = {
    amount: 12.5,
    categoryId: 'category-id',
    description: 'Dinner',
    date: '2026-12-06',
    ownerId: UUID,
    splitByUsersIds: [UUID],
    currencyId: 'eur-id',
  };

  it('POST /groups passes the group without ownerId', async () => {
    await http().post('/groups').send(group).expect(201);

    const expected = without(group, 'ownerId');
    expect(service.createGroup).toHaveBeenCalledWith(expected, 'user-1');
  });

  it('POST /groups rejects a group without a name', async () => {
    await http()
      .post('/groups')
      .send({ ...group, name: '' })
      .expect(400);
    expect(service.createGroup).not.toHaveBeenCalled();
  });

  it('POST /groups/invites/accept rejects a missing token', async () => {
    await http().post('/groups/invites/accept').send({}).expect(400);
    expect(service.acceptInvite).not.toHaveBeenCalled();
  });

  it('POST /groups/:id/expenses passes the expense without currencyId', async () => {
    await http().post('/groups/group-1/expenses').send(expense).expect(201);

    const expected = without(expense, 'currencyId');
    expect(service.createExpenseGroup).toHaveBeenCalledWith(
      'group-1',
      expected,
      'user-1',
    );
  });

  it.each([
    ['an amount as text', { amount: '12.5' }],
    ['a date with a time', { date: '2026-12-06T10:00:00Z' }],
    ['nobody to split with', { splitByUsersIds: [] }],
  ])('POST /groups/:id/expenses rejects %s', async (_case, patch) => {
    await http()
      .post('/groups/group-1/expenses')
      .send({ ...expense, ...patch })
      .expect(400);
    expect(service.createExpenseGroup).not.toHaveBeenCalled();
  });

  it('POST and PATCH /groups/:id/expenses split once per participant', async () => {
    const [first] = expense.splitByUsersIds;
    const body = { ...expense, splitByUsersIds: [first, 'user-2', first] };

    await http().post('/groups/group-1/expenses').send(body).expect(201);
    await http()
      .patch('/groups/group-1/expenses')
      .send({ ...body, id: 'expense-1' })
      .expect(200);

    expect(service.createExpenseGroup.mock.calls[0][1].splitByUsersIds).toEqual(
      [first, 'user-2'],
    );
    expect(service.updateExpenseGroup.mock.calls[0][1].splitByUsersIds).toEqual(
      [first, 'user-2'],
    );
  });

  it('PATCH /groups/:id/expenses requires the expense id', async () => {
    await http().patch('/groups/group-1/expenses').send(expense).expect(400);
    await http()
      .patch('/groups/group-1/expenses')
      .send({ ...expense, id: 'expense-1' })
      .expect(200);
    expect(service.updateExpenseGroup).toHaveBeenCalledTimes(1);
  });

  it('POST and PATCH /groups pass an empty description as null', async () => {
    await http()
      .post('/groups')
      .send({ ...group, description: '' })
      .expect(201);
    await http()
      .patch('/groups/group-1')
      .send({ ...group, description: '  ' })
      .expect(200);

    expect(service.createGroup.mock.calls[0][0].description).toBeNull();
    expect(service.updateGroup.mock.calls[0][2].description).toBeNull();
  });

  it('PATCH /groups/:id drops id, ownerId and createdAt', async () => {
    await http()
      .patch('/groups/group-1')
      .send({ ...group, id: 'other-group', createdAt: '2000-01-01' })
      .expect(200);

    const expected = without(group, 'ownerId');
    expect(service.updateGroup).toHaveBeenCalledWith(
      'group-1',
      'user-1',
      expected,
    );
  });

  it('PATCH /groups/:id rejects a non-string name', async () => {
    await http()
      .patch('/groups/group-1')
      .send({ currencyId: 'eur-id', name: { $ne: '' } })
      .expect(400);
    expect(service.updateGroup).not.toHaveBeenCalled();
  });
});
