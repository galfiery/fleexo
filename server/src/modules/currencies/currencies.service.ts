import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Currency } from './entities/currency.entity';
import { Repository } from 'typeorm';
import { CurrencyBase } from './dto/currency.dto';

@Injectable()
export class CurrenciesService {
    constructor(
        @InjectRepository(Currency)
        private readonly currencyRepo: Repository<Currency>,
    ) {}

    getAll(): Promise<CurrencyBase[]> {
        return this.currencyRepo.find({ order: { priority: 'DESC' } });
    }

    getById(id: string): Promise<Currency | null> {
        return this.currencyRepo.findOne({ where: { id } });
    }

    getByCode(code: string): Promise<CurrencyBase | null> {
        return this.currencyRepo.findOne({ where: { code } });
    }

    /**
     * Centralized trim/blank/validate rules for every `currency_id` column
     * in the schema — all of them are required (NOT NULL) FKs to
     * `currencies.id` with no valid "empty" state, so a raw client value can
     * never be persisted as-is:
     *  - null/undefined/whitespace-only is treated as "not actually
     *    specified". When `fallbackCurrencyId` is given, that's returned
     *    (an update that isn't changing the currency, or a create that
     *    defaults to the owner's own currency) — this never re-validates
     *    the fallback itself, since it's expected to already be a currency
     *    id already known to be valid (e.g. an existing row's own value).
     *    When no fallback is given, blank is rejected outright (a create
     *    with no "existing row" to fall back to, e.g. a new recurring
     *    transaction).
     *  - a non-blank value must resolve to a real currency row, or this
     *    throws a BadRequestException with a clear message instead of the
     *    caller hitting a raw MySQL ER_NO_REFERENCED_ROW_2 error.
     *
     * Was previously duplicated (with slightly different behavior — see
     * git history) between ExpensesService and RecurringTransactionsService;
     * both now delegate here instead.
     */
    async resolveCurrencyId(
        requestedCurrencyId: string | null | undefined,
        fallbackCurrencyId?: string,
    ): Promise<string> {
        const trimmed = requestedCurrencyId?.trim();

        if (!trimmed) {
            if (fallbackCurrencyId) return fallbackCurrencyId;
            throw new BadRequestException(`Currency '${requestedCurrencyId ?? ''}' does not exist`);
        }

        const currency = await this.getById(trimmed);
        if (!currency) {
            throw new BadRequestException(`Currency '${trimmed}' does not exist`);
        }

        return trimmed;
    }
}
