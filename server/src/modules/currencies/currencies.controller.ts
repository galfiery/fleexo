import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrenciesService } from './currencies.service';

@Controller('currencies')
@UseGuards(JwtAuthGuard)
export class CurrenciesController {
    constructor(private readonly currenciesService: CurrenciesService) {}

    @UseGuards(JwtAuthGuard)
    @Get()
    async getAll() {
        return this.currenciesService.getAll();
    }
}
