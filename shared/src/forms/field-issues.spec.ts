import { z } from 'zod';
import { checkForm } from './field-issues';
import { registerSchema } from '../schemas/auth/register.schema';
import { createBudgetSchema } from '../schemas/budgets/budget.schema';

describe('checkForm', () => {
  const form = {
    firstName: 'Mario',
    lastName: 'Rossi',
    email: 'mario@example.com',
    password: 'password1',
  };

  it('returns the parsed body when the values are valid', () => {
    expect(
      checkForm(registerSchema, { ...form, firstName: ' Mario ' }),
    ).toEqual({ data: form, issues: {} });
  });

  it('calls an empty field required, whatever rule it breaks', () => {
    const { data, issues } = checkForm(registerSchema, {
      ...form,
      firstName: '  ',
      password: '',
    });
    expect(data).toBeUndefined();
    expect(issues).toEqual({
      firstName: { kind: 'required' },
      password: { kind: 'required' },
    });
  });

  it('gives the bound of a text that is too short or too long', () => {
    const { issues } = checkForm(registerSchema, {
      ...form,
      lastName: 'x'.repeat(151),
      password: 'short',
    });
    expect(issues).toEqual({
      lastName: { kind: 'tooLong', max: 150 },
      password: { kind: 'tooShort', min: 8 },
    });
  });

  it('keeps only the first issue of each field', () => {
    const { issues } = checkForm(registerSchema, { ...form, email: 'nope' });
    expect(issues).toEqual({ email: { kind: 'invalid' } });
  });

  it('reports numbers out of range with their bound', () => {
    const budget = {
      title: 'Rent',
      amount: 0,
      frequency: 'monthly' as const,
      type: 'standard' as const,
      walletId: 'wallet-1',
      categoryId: 'category-1',
      dayOfMonth: 31,
    };
    expect(checkForm(createBudgetSchema, budget).issues).toEqual({
      amount: { kind: 'outOfRange', min: 0 },
      dayOfMonth: { kind: 'outOfRange', max: 28 },
    });
  });

  it('calls a missing selection required', () => {
    const schema = z.object({ categoryId: z.string().min(1) });
    expect(checkForm(schema, { categoryId: '' }).issues).toEqual({
      categoryId: { kind: 'required' },
    });
  });
});
