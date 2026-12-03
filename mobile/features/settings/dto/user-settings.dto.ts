export interface UserSettings {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  alias: string;
  currencyId: string;
}

export class UpdateUserSettingsDto {
  firstName?: string;
  lastName?: string;
  alias?: string;
  currencyId?: string;
}
