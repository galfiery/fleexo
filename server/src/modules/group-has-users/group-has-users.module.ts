import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GroupHasUsers } from './entities/group-has-users.entity';
import { GroupHasUsersService } from './group-has-users.service';

@Module({
    imports: [
        TypeOrmModule.forFeature([GroupHasUsers]),
    ],
    providers: [GroupHasUsersService],
    exports: [GroupHasUsersService],
})
export class GroupHasUsersModule {}
