import { Module } from '@nestjs/common';
import { OwnershipModule } from '../ownership/ownership.module';
import { ExpenseCategoriesModule } from '../expense-categories/expense-categories.module';
import { LinkedIdsService } from './linked-ids.service';

@Module({
  imports: [OwnershipModule, ExpenseCategoriesModule],
  providers: [LinkedIdsService],
  exports: [LinkedIdsService],
})
export class LinkedIdsModule {}
