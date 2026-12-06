import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { ExpensesService } from '../expenses/expenses.service';
import { UsersService } from '../users/users.service';
import { FileExportService } from '../file-export/file-export.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { createService } from '../../testing/create-service';
import { ExpensesOverviewService } from './expenses-overview.service';

describe('ExpensesOverviewService.downloadStatistics', () => {
  function buildService() {
    const expensesService: any = {
      getExpenses: jest.fn().mockResolvedValue([]),
    };
    const usersService: any = {
      findById: jest
        .fn()
        .mockResolvedValue({ id: 'user-1', currency: { id: 'eur' } }),
    };
    const fileExportService: any = {
      exportToCsv: jest.fn().mockResolvedValue({
        buffer: Buffer.from('csv'),
        mimeType: 'text/csv',
        filename: 'report.csv',
      }),
      exportToPdf: jest.fn().mockResolvedValue({
        buffer: Buffer.from('pdf'),
        mimeType: 'application/pdf',
        filename: 'report.pdf',
      }),
    };
    const subscriptionsService: any = {
      getCurrentPlan: jest.fn().mockResolvedValue('PREMIUM'),
    };

    const service = createService(ExpensesOverviewService, [
      [ExpensesService, expensesService],
      [UsersService, usersService],
      [FileExportService, fileExportService],
      [SubscriptionsService, subscriptionsService],
    ]);

    return {
      service,
      expensesService,
      usersService,
      fileExportService,
      subscriptionsService,
    };
  }

  const baseDto = (overrides: Partial<any> = {}) => ({
    start: null,
    end: null,
    walletId: 'wallet-1',
    format: 'month' as const,
    fileType: 'csv' as const,
    ...overrides,
  });

  it('allows a monthly CSV report for a non-Premium user', async () => {
    const { service, subscriptionsService, fileExportService } = buildService();
    subscriptionsService.getCurrentPlan.mockResolvedValue('STANDARD');

    await service.downloadStatistics('user-1', baseDto());

    expect(fileExportService.exportToCsv).toHaveBeenCalled();
  });

  it('rejects a weekly report for a non-Premium user', async () => {
    const { service, subscriptionsService } = buildService();
    subscriptionsService.getCurrentPlan.mockResolvedValue('STANDARD');

    await expect(
      service.downloadStatistics('user-1', baseDto({ format: 'week' })),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejects a yearly report for a non-Premium user', async () => {
    const { service, subscriptionsService } = buildService();
    subscriptionsService.getCurrentPlan.mockResolvedValue('STANDARD');

    await expect(
      service.downloadStatistics('user-1', baseDto({ format: 'year' })),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejects a PDF report for a non-Premium user, even for the current month', async () => {
    const { service, subscriptionsService } = buildService();
    subscriptionsService.getCurrentPlan.mockResolvedValue('STANDARD');

    await expect(
      service.downloadStatistics('user-1', baseDto({ fileType: 'pdf' })),
    ).rejects.toThrow(ForbiddenException);
  });

  it('allows any format and file type for a Premium user', async () => {
    const { service, subscriptionsService, fileExportService } = buildService();
    subscriptionsService.getCurrentPlan.mockResolvedValue('PREMIUM');

    await service.downloadStatistics(
      'user-1',
      baseDto({ format: 'year', fileType: 'pdf' }),
    );

    expect(fileExportService.exportToPdf).toHaveBeenCalled();
  });

  it('still checks the user exists before checking the plan', async () => {
    const { service, usersService } = buildService();
    usersService.findById.mockResolvedValue(null);

    await expect(
      service.downloadStatistics('missing-user', baseDto()),
    ).rejects.toThrow(NotFoundException);
  });
});
