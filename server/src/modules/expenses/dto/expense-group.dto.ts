import { UserBase } from "src/modules/users/dto/user.dto";

export class SplitDetail {
  ownerId: string;
  users: UserBase[];
  totalAmount: number;
}
