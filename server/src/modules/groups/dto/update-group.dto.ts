export interface UpdateGroupRequestDto {
    name?: string;
    description?: string;
    icon?: string;
    color?: string;
    currencyId: string;
    usersIds?: string[];
}
