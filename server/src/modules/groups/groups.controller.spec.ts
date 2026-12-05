import { RequestMethod } from '@nestjs/common';
import {
  GUARDS_METADATA,
  METHOD_METADATA,
  PATH_METADATA,
} from '@nestjs/common/constants';
import { GroupsController } from './groups.controller';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

describe('GroupsController', () => {
  it('requires JWT authentication for every route, including leave', () => {
    const guards = Reflect.getMetadata(GUARDS_METADATA, GroupsController);
    expect(guards).toContain(JwtAuthGuard);
  });

  describe('leaveGroup', () => {
    it("delegates to the service using only the authenticated user's own id", async () => {
      const groupsService: any = {
        leaveGroup: jest.fn().mockResolvedValue(true),
      };
      const controller = new GroupsController(groupsService);

      const currentUser: any = { id: 'member-1' };
      await controller.leaveGroup(currentUser, 'group-1');

      // No caller-supplied userId in the request body/params can reach the
      // service — only the id extracted from the verified JWT is used, so
      // the endpoint cannot be abused to remove another user's membership.
      expect(groupsService.leaveGroup).toHaveBeenCalledWith(
        'group-1',
        'member-1',
      );
      expect(groupsService.leaveGroup).toHaveBeenCalledTimes(1);
    });
  });

  describe('acceptInvite', () => {
    it('takes the token from the body, never from the URL', () => {
      const handler = GroupsController.prototype.acceptInvite;
      expect(Reflect.getMetadata(PATH_METADATA, handler)).toBe(
        'invites/accept',
      );
      expect(Reflect.getMetadata(METHOD_METADATA, handler)).toBe(
        RequestMethod.POST,
      );
    });

    it('passes the body token and the authenticated user id', async () => {
      const groupsService: any = {
        acceptInvite: jest.fn().mockResolvedValue({ id: 'group-1' }),
      };
      const controller = new GroupsController(groupsService);

      await controller.acceptInvite({ id: 'member-1' } as any, {
        token: 'token',
      });

      expect(groupsService.acceptInvite).toHaveBeenCalledWith(
        'token',
        'member-1',
      );
    });

    it('lets a missing body reach the service as an unknown token', async () => {
      const groupsService: any = { acceptInvite: jest.fn() };
      const controller = new GroupsController(groupsService);

      await controller.acceptInvite(
        { id: 'member-1' } as any,
        undefined as any,
      );

      expect(groupsService.acceptInvite).toHaveBeenCalledWith(
        undefined,
        'member-1',
      );
    });
  });
});
