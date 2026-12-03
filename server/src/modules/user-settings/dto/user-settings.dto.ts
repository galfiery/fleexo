export class UserSettings {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    alias?: string;
    currencyId?: string;
    weeklyBudget: number;
    monthlyBudget: number;
    yearlyBudget: number;
}

export class UpdateUserSettingsDto {
    firstName?: string;
    lastName?: string;
    alias?: string;
    currencyId?: string;
    weeklyBudget?: number;
    monthlyBudget?: number;
    yearlyBudget?: number;
}