import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExpenseHasUsers } from './entities/expense-has-users.entity';
import { ExpenseHasUsersService } from './expense-has-users.service';

@Module({
    imports: [
        TypeOrmModule.forFeature([ExpenseHasUsers]),
    ],
    providers: [ExpenseHasUsersService],
    exports: [ExpenseHasUsersService],
})
export class ExpenseHasUserModule {}
