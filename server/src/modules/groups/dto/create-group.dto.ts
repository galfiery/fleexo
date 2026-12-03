export interface CreateGroupRequestDto {
    name: string;
    description: string;
    icon: string;
    color: string;
    currencyId: string;
    ownerId: string;
    usersIds: string[];
}
