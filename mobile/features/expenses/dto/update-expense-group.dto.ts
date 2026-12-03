import { CreateExpenseGroupRequestDto } from "./create-expense-group.dto";

export interface UpdateExpenseGroupRequestDto extends CreateExpenseGroupRequestDto {
  id: string;
}
