import { UserBase } from "src/modules/users/dto/user.dto";

export class WalletBase {
    id: string;
    title: string;
    isDefault: boolean;
    owner: UserBase;
}
