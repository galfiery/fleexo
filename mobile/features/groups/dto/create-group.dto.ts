export interface CreateGroupRequestDto {
  name: string;
  description: string;
  icon: string;
  color: string;
  ownerId: string;
  usersIds: string[];
  currencyId: string;
}

export interface UpdateGroupRequestDto extends CreateGroupRequestDto {}
