export class CreateExpenseCategoryRequestDto {
    code: string;
    description: string;
    isIncome?: boolean;
    ownerId: string;
    walletId: string;
    icon: string;
    color: string;
}