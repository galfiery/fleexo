import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ExpensesService } from '../expenses/expenses.service';
import {
  ExpenseCategoryStatistics,
  ExpensesStatistics,
  ExpensesStatisticsOverview,
  StatisticsRangeFilter,
} from './dto/expense-overview.dto';
import { ExpenseBase } from '../expenses/dto/expense.dto';
import { ExpenseOverviewMapper } from './mappers/expense-overview.mapper';
import { DownloadStatisticsRequestDto } from './dto/download-statistics.dto';
import { UsersService } from '../users/users.service';
import { FileExportService } from '../file-export/file-export.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { SubscriptionPlan } from '../subscriptions/dto/subscription.dto';

@Injectable()
export class ExpensesOverviewService {
  constructor(
    private readonly expensesService: ExpensesService,
    private readonly usersService: UsersService,
    private readonly fileExportService: FileExportService,
    private readonly subscriptionsService: SubscriptionsService,
  ) {}

  async getExpensesStatistics(
    userId: string,
    filterRange: StatisticsRangeFilter,
    walletId?: string,
  ): Promise<ExpensesStatisticsOverview> {
    if (!userId || !filterRange) {
      throw new Error('Invalid parameters');
    }

    const { start, end } = filterRange;
    if (!start && !end) {
      return this.getAllRangesStatistics(userId, filterRange, walletId);
    }
    return this.getSingleRangeStatistics(userId, filterRange, walletId);
  }

  private async getAllRangesStatistics(
    userId: string,
    filterRange: StatisticsRangeFilter,
    walletId?: string,
  ): Promise<ExpensesStatisticsOverview> {
    const { format } = filterRange;
    const availableRanges = await this.getAvailableStatisticsRanges(
      userId,
      format,
      walletId,
    );

    if (!availableRanges || availableRanges.length === 0) {
      return {
        rangeBudgetAmount: 0,
        rangeTotalExpensesAmount: 0,
        rangeTotalIncomesAmount: 0,
        expenseCategories: [],
        expensesStatistics: {
          rangePeriods: [],
          rangeExpensesTotalAmounts: [],
          rangeExpensesTotalIncomes: [],
          rangeFilters: [],
        },
        filterRange,
        expenses: [],
      };
    }

    const allExpenses = (
      (await this.expensesService.getExpenses(userId, walletId)) || []
    ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const expensesOnly = allExpenses.filter((e) => e && !e.isIncome);
    const incomesOnly = allExpenses.filter((e) => e && e.isIncome);

    return {
      rangeBudgetAmount: 0,
      rangeTotalExpensesAmount: this.sumAmounts(expensesOnly),
      rangeTotalIncomesAmount: this.sumAmounts(incomesOnly),
      expenseCategories: this.buildCategoriesStats(expensesOnly),
      expensesStatistics: this.buildRangeStatistics(
        allExpenses,
        null,
        null,
        format,
      ),
      filterRange,
      expenses: allExpenses,
    };
  }

  private async getSingleRangeStatistics(
    userId: string,
    filterRange: StatisticsRangeFilter,
    walletId?: string,
  ): Promise<ExpensesStatisticsOverview> {
    const { start, end, format } = filterRange;

    if (!start || !end) {
      throw new Error(
        'Start and end dates are required for single range statistics',
      );
    }

    const allExpenses =
      (await this.expensesService.getExpenses(userId, walletId)) || [];
    const expensesInRange = allExpenses
      .filter((e) => e && this.isInRange(e.date, start, end))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const expensesOnly = expensesInRange.filter((e) => e && !e.isIncome);
    const incomesOnly = expensesInRange.filter((e) => e && e.isIncome);

    return {
      rangeBudgetAmount: 0,
      rangeTotalExpensesAmount: this.sumAmounts(expensesOnly),
      rangeTotalIncomesAmount: this.sumAmounts(incomesOnly),
      expenseCategories: this.buildCategoriesStats(expensesOnly),
      expensesStatistics: this.buildRangeStatistics(
        expensesInRange,
        start,
        end,
        format,
      ),
      filterRange,
      expenses: expensesInRange,
    };
  }

  async getAvailableStatisticsRanges(
    userId: string,
    format: 'week' | 'month' | 'year',
    walletId?: string,
  ): Promise<StatisticsRangeFilter[]> {
    if (!userId || !format) {
      return [];
    }

    const expenses =
      (await this.expensesService.getExpenses(userId, walletId)) || [];
    const ranges = new Map<string, StatisticsRangeFilter>();

    for (const e of expenses) {
      if (!e || !e.date) continue;

      try {
        const { start, end } = this.buildRangeFromDate(
          new Date(e.date),
          format,
        );
        const key = `${start.toISOString()}_${end.toISOString()}`;
        if (!ranges.has(key)) {
          ranges.set(key, { start, end, format });
        }
      } catch (error) {
        console.error('Error building range from date:', error);
        continue;
      }
    }

    return Array.from(ranges.values()).sort(
      (a, b) => (b.start?.getTime() || 0) - (a.start?.getTime() || 0),
    );
  }

  async downloadStatistics(
    userId: string,
    dto: DownloadStatisticsRequestDto,
    lang: string = 'es',
  ): Promise<{ buffer: Buffer; mimeType: string; filename: string }> {
    if (!userId || !dto) {
      throw new Error('Invalid parameters');
    }

    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const { start, end, walletId, format, fileType } = dto;

    // Non-Premium downloads are limited to monthly reports in CSV — mirrors
    // the frontend gate in DownloadAnalyticsForm, checked again here since
    // this is a direct, callable API route.
    const plan = await this.subscriptionsService.getCurrentPlan(userId);
    if (
      plan !== SubscriptionPlan.PREMIUM &&
      (format !== 'month' || fileType !== 'csv')
    ) {
      throw new ForbiddenException(
        'Downloading a non-monthly or non-CSV report requires Fleexo Premium.',
      );
    }

    const overview = await this.getExpensesStatistics(
      user.id,
      { start, end, format },
      walletId,
    );

    switch (fileType) {
      case 'csv':
        return this.fileExportService.exportToCsv(overview, user, lang);
      case 'pdf':
        return this.fileExportService.exportToPdf(overview, user, lang);
      default:
        throw new Error(`Unsupported file type: ${fileType}`);
    }
  }

  private buildRangeStatistics(
    expenses: ExpenseBase[],
    _start: Date | null,
    _end: Date | null,
    format: 'week' | 'month' | 'year',
  ): ExpensesStatistics {
    if (!expenses || expenses.length === 0) {
      return {
        rangePeriods: [],
        rangeExpensesTotalAmounts: [],
        rangeExpensesTotalIncomes: [],
        rangeFilters: [],
      };
    }

    const map = new Map<
      number,
      {
        label: string;
        expensesTotal: number;
        incomesTotal: number;
        range: StatisticsRangeFilter;
      }
    >();

    for (const e of expenses) {
      if (!e?.date) continue;

      try {
        const date = new Date(e.date);
        const { start, end } = this.buildRangeFromDate(date, format);
        const key = start.getTime(); // ✅ chiave UNIVOCA
        const label = this.buildPeriodLabel(date, format);

        if (!map.has(key)) {
          map.set(key, {
            label,
            expensesTotal: 0,
            incomesTotal: 0,
            range: { start, end, format },
          });
        }

        const entry = map.get(key)!;
        const amount = Number(e.amount) || 0;

        if (e.isIncome) {
          entry.incomesTotal += amount;
        } else {
          entry.expensesTotal += amount;
        }
      } catch (err) {
        console.error('Error processing expense:', err);
      }
    }

    const sorted = Array.from(map.values()).sort(
      (a, b) => a.range.start!.getTime() - b.range.start!.getTime(),
    );

    return {
      rangePeriods: sorted.map((v) => v.label),
      rangeExpensesTotalAmounts: sorted.map((v) =>
        Number(v.expensesTotal.toFixed(2)),
      ),
      rangeExpensesTotalIncomes: sorted.map((v) =>
        Number(v.incomesTotal.toFixed(2)),
      ),
      rangeFilters: sorted.map((v) => v.range),
    };
  }

  private buildRangeFromDate(date: Date, format: 'week' | 'month' | 'year') {
    if (!date || !format) {
      throw new Error('Invalid date or format');
    }

    switch (format) {
      case 'week': {
        const d = new Date(date);
        const day = d.getDay();

        const diff = d.getDate() - day + (day === 0 ? -6 : 1);

        const start = new Date(d);
        start.setDate(diff);
        start.setHours(0, 0, 0, 0);

        const end = new Date(start);
        end.setDate(start.getDate() + 6);
        end.setHours(23, 59, 59, 999);

        return { start, end };
      }
      case 'month': {
        const start = new Date(date.getFullYear(), date.getMonth(), 1);
        const end = new Date(
          date.getFullYear(),
          date.getMonth() + 1,
          0,
          23,
          59,
          59,
          999,
        );
        return { start, end };
      }
      case 'year': {
        const start = new Date(date.getFullYear(), 0, 1);
        const end = new Date(date.getFullYear(), 11, 31, 23, 59, 59, 999);
        return { start, end };
      }
      default:
        throw new Error(`Unknown format: ${String(format)}`);
    }
  }

  private buildPeriodLabel(
    date: Date,
    format: 'week' | 'month' | 'year',
  ): string {
    if (!date || !format) {
      return 'Unknown';
    }

    try {
      switch (format) {
        case 'week': {
          const { start, end } = this.buildRangeFromDate(date, 'week');
          const month = start.toLocaleString('en', { month: 'short' });
          const year = start.getFullYear();
          return `${start.getDate()}-${end.getDate()} ${month} ${year}`;
        }
        case 'month':
          return date.toLocaleString('en', { month: 'short', year: 'numeric' });
        case 'year':
          return `${date.getFullYear()}`;
        default:
          return 'Unknown';
      }
    } catch (error) {
      console.error('Error building period label:', error);
      return 'Unknown';
    }
  }

  private parseLabelDate(
    label: string,
    format: 'week' | 'month' | 'year',
  ): number {
    if (!label || !format) {
      return 0;
    }

    try {
      switch (format) {
        case 'week': {
          const parts = label.split(' ');
          if (parts.length < 2) return 0;
          const month = parts[1];
          const year = new Date().getFullYear();
          return new Date(`${month} 1, ${year}`).getTime();
        }
        case 'month':
          return new Date(label).getTime();
        case 'year':
          return new Date(`${label}-01-01`).getTime();
        default:
          return 0;
      }
    } catch (error) {
      console.error('Error parsing label date:', error);
      return 0;
    }
  }

  private isInRange(dateStr: string, start: Date, end: Date): boolean {
    if (!dateStr || !start || !end) {
      return false;
    }

    try {
      const d = new Date(dateStr);
      return d >= start && d <= end;
    } catch (error) {
      console.error('Error checking date range:', error);
      return false;
    }
  }

  private sumAmounts(expenses: ExpenseBase[]): number {
    if (!expenses || expenses.length === 0) {
      return 0;
    }

    try {
      return Number(
        expenses
          .reduce((sum, e) => sum + (Number(e?.amount) || 0), 0)
          .toFixed(2),
      );
    } catch (error) {
      console.error('Error summing amounts:', error);
      return 0;
    }
  }

  private buildCategoriesStats(
    expenses: ExpenseBase[],
  ): ExpenseCategoryStatistics[] {
    if (!expenses || expenses.length === 0) {
      return [];
    }

    try {
      const map = new Map<string, ExpenseCategoryStatistics>();

      for (const e of expenses) {
        if (!e || !e.category || !e.category.id) continue;

        const categoryId = e.category.id;
        const stat =
          map.get(categoryId) ??
          ExpenseOverviewMapper.toExpenseCategoryStatistics(e);

        if (stat) {
          stat.totalAmount = Number(
            ((stat.totalAmount || 0) + Number(e.amount || 0)).toFixed(2),
          );
          stat.expenseCount = (stat.expenseCount || 0) + 1;
          map.set(categoryId, stat);
        }
      }

      return Array.from(map.values()).sort(
        (a, b) => (b?.totalAmount || 0) - (a?.totalAmount || 0),
      );
    } catch (error) {
      console.error('Error building categories stats:', error);
      return [];
    }
  }
}
