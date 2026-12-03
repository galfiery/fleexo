import { GUARDS_METADATA } from '@nestjs/common/constants';
import { RecurringTransactionsController } from './recurring-transactions.controller';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PremiumGuard } from '../subscriptions/guards/premium.guard';

describe('RecurringTransactionsController', () => {
  it('requires JWT authentication for every route', () => {
    const guards = Reflect.getMetadata(
      GUARDS_METADATA,
      RecurringTransactionsController,
    );
    expect(guards).toContain(JwtAuthGuard);
  });

  it('requires Premium to start a new series, modify one, or resume one — but not to view, pause, or permanently delete one', () => {
    for (const method of ['create', 'update', 'resume'] as const) {
      const guards = Reflect.getMetadata(
        GUARDS_METADATA,
        RecurringTransactionsController.prototype[method],
      );
      expect(guards).toContain(PremiumGuard);
    }

    for (const method of ['pause', 'remove', 'getOne', 'getAll'] as const) {
      const guards = Reflect.getMetadata(
        GUARDS_METADATA,
        RecurringTransactionsController.prototype[method],
      );
      expect(guards ?? []).not.toContain(PremiumGuard);
    }
  });

  it('always derives the owner from the authenticated user, never from the request body', async () => {
    const service: any = {
      create: jest.fn().mockResolvedValue({ id: 'rt-1' }),
      update: jest.fn().mockResolvedValue({ id: 'rt-1' }),
      stop: jest.fn().mockResolvedValue(undefined),
      resume: jest.fn().mockResolvedValue(undefined),
      remove: jest.fn().mockResolvedValue(undefined),
      findOne: jest.fn().mockResolvedValue({ id: 'rt-1' }),
      findAllByOwner: jest.fn().mockResolvedValue([]),
    };
    const controller = new RecurringTransactionsController(service);
    const currentUser: any = { id: 'user-1' };

    await controller.create(currentUser, {
      categoryId: 'cat-1',
      amount: 10,
      currencyId: 'eur',
      date: '2026-09-01',
      frequency: 'daily',
    } as any);
    expect(service.create).toHaveBeenCalledWith('user-1', expect.any(Object));

    await controller.update(currentUser, 'rt-1', { amount: 20 });
    expect(service.update).toHaveBeenCalledWith('rt-1', 'user-1', {
      amount: 20,
    });

    await controller.pause(currentUser, 'rt-1');
    expect(service.stop).toHaveBeenCalledWith('rt-1', 'user-1');

    await controller.resume(currentUser, 'rt-1');
    expect(service.resume).toHaveBeenCalledWith('rt-1', 'user-1');

    await controller.remove(currentUser, 'rt-1');
    expect(service.remove).toHaveBeenCalledWith('rt-1', 'user-1');

    await controller.getOne(currentUser, 'rt-1');
    expect(service.findOne).toHaveBeenCalledWith('rt-1', 'user-1');
  });
});
