import { Body, Controller, Get, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ExpensesOverviewService } from './expenses-overview.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/entities/users.entity';
import { StatisticsRangeFilter } from './dto/expense-overview.dto';
import type { DownloadStatisticsRequestDto } from './dto/download-statistics.dto';
import type { Response } from 'express';


@Controller('expenses-overview')
@UseGuards(JwtAuthGuard)
export class ExpensesOverviewController {
    constructor(private readonly expensesOverviewService: ExpensesOverviewService) {}

    @Get()
    getAll(
        @CurrentUser() user: User,
        @Query() filterRange: StatisticsRangeFilter,
        @Query() walletIdParam: any,
    ) {
        const range: StatisticsRangeFilter = {
            start: filterRange.start ? new Date(filterRange.start) : null,
            end: filterRange.end ? new Date(filterRange.end) : null,
            format: filterRange.format,
        };
        return this.expensesOverviewService.getExpensesStatistics(user.id, range, walletIdParam.walletId);
    }

    @Get('download')
    async download(
        @CurrentUser() user: User,
        @Res() res: Response,
        @Query('walletId') walletId: string,
        @Query('fileType') fileType: 'csv' | 'pdf',
        @Query('start') start: string | null,
        @Query('end') end: string | null,
        @Query('format') format: 'week' | 'month' | 'year' = 'month',
        @Query('lang') lang: string = 'es',
    ) {
        const dto: DownloadStatisticsRequestDto = {
            start: start ? new Date(start) : null,
            end: end ? new Date(end) : null,
            format,
            fileType,
            walletId,
        };

        const { buffer, mimeType, filename } =
            await this.expensesOverviewService.downloadStatistics(
                user.id,
                dto,
                lang
            );

        res.setHeader('Content-Type', mimeType);
        res.setHeader(
            'Content-Disposition',
            `attachment; filename="${filename}"`,
        );

        res.send(buffer);
    }
}
