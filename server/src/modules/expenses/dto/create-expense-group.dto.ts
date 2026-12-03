export class CreateExpenseGroupRequestDto {
    categoryId: string;
    amount: number;
    description: string;
    currencyId: string;
    date: string;
    ownerId: string;
    splitByUsersIds: string[];
}

export class UpdateExpenseGroupRequestDto extends CreateExpenseGroupRequestDto {
    id: string;
}