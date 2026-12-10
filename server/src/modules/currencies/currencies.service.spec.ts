import { BadRequestException } from '@nestjs/common';
import { createService } from '../../testing/create-service';
import { CurrenciesService } from './currencies.service';
import { Currency } from './entities/currency.entity';

function buildService(currency: any = { id: 'eur', code: 'EUR' }) {
  const currencyRepo: any = {
    find: jest.fn(),
    findOne: jest.fn().mockResolvedValue(currency),
  };

  const service = createService(CurrenciesService, [[Currency, currencyRepo]]);
  return { service, currencyRepo };
}

describe('CurrenciesService.resolveCurrencyId', () => {
  it('returns the trimmed id when it resolves to a real currency', async () => {
    const { service, currencyRepo } = buildService({ id: 'eur', code: 'EUR' });

    await expect(service.resolveCurrencyId(' eur ')).resolves.toBe('eur');
    expect(currencyRepo.findOne).toHaveBeenCalledWith({ where: { id: 'eur' } });
  });

  it('throws when a non-blank id does not resolve to a real currency', async () => {
    const { service } = buildService(null);

    await expect(
      service.resolveCurrencyId('not-a-real-currency'),
    ).rejects.toThrow(BadRequestException);
  });

  it('returns the fallback for a blank/whitespace-only value, without hitting the DB', async () => {
    const { service, currencyRepo } = buildService();

    await expect(
      service.resolveCurrencyId('', 'existing-currency'),
    ).resolves.toBe('existing-currency');
    await expect(
      service.resolveCurrencyId('   ', 'existing-currency'),
    ).resolves.toBe('existing-currency');
    await expect(
      service.resolveCurrencyId(null, 'existing-currency'),
    ).resolves.toBe('existing-currency');
    await expect(
      service.resolveCurrencyId(undefined, 'existing-currency'),
    ).resolves.toBe('existing-currency');
    expect(currencyRepo.findOne).not.toHaveBeenCalled();
  });

  it('rejects a blank value when there is no fallback to use instead', async () => {
    const { service } = buildService();

    await expect(service.resolveCurrencyId('')).rejects.toThrow(
      BadRequestException,
    );
    await expect(service.resolveCurrencyId(undefined)).rejects.toThrow(
      BadRequestException,
    );
  });
});
