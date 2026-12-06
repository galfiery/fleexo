// Input schemas go in schemas/<domain>/, plain rules in constants/.
// Each schema exports two types: XxxRequest is what a client may send
// (z.input), XxxInput what the server gets after parsing (z.infer).
// Public entry point: the server and the app import only from here.
export * from './constants/auth';
export * from './constants/limits';
export * from './forms/field-issues';
export * from './schemas/auth/login.schema';
export * from './schemas/auth/password.schema';
export * from './schemas/auth/register.schema';
export * from './schemas/auth/social-login.schema';
export * from './schemas/budgets/budget.schema';
export * from './schemas/categories/expense-category.schema';
export * from './schemas/expenses/expense.schema';
export * from './schemas/feedback/feedback.schema';
export * from './schemas/groups/group-expense.schema';
export * from './schemas/groups/group.schema';
export * from './schemas/recurring/recurring-transaction.schema';
export * from './schemas/users/user-settings.schema';
export * from './schemas/wallets/wallet.schema';
