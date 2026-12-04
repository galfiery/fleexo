import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GroupInvite } from './entities/group-invite.entity';
import { GroupInvitesService } from './group-invites.service';

@Module({
  imports: [TypeOrmModule.forFeature([GroupInvite])],
  providers: [GroupInvitesService],
  exports: [GroupInvitesService],
})
export class GroupInvitesModule {}
