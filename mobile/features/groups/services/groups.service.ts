import { UserBase } from "@/features/auth/dto/user.dto";
import { CreateExpenseGroupRequestDto } from "@/features/expenses/dto/create-expense-group.dto";
import { ExpenseGroupDetail } from "@/features/expenses/dto/expenses.dto";
import { UpdateExpenseGroupRequestDto } from "@/features/expenses/dto/update-expense-group.dto";
import { api } from "@/services/api";
import { CreateGroupRequestDto } from "../dto/create-group.dto";
import { GroupInvite } from "../dto/group-invite.dto";
import { GroupOverview } from "../dto/group-overview.dto";
import { GroupBase, GroupDetail } from "../dto/group.dto";

class GroupsService {
  async createGroup(dto: CreateGroupRequestDto) {
    return api.post("/groups", dto);
  }

  async deleteGroup(groupId: string) {
    return api.delete(`/groups/${groupId}`);
  }

  async leaveGroup(groupId: string) {
    return api.post(`/groups/${groupId}/leave`);
  }

  /** A new single-use invite link token for the group. */
  async createInvite(groupId: string): Promise<GroupInvite> {
    const response = await api.post(`/groups/${groupId}/invites`);
    return response.data;
  }

  /** Owner only: every pending invite link of the group stops working. */
  async revokeInvites(groupId: string): Promise<{ revoked: number }> {
    const response = await api.delete(`/groups/${groupId}/invites`);
    return response.data;
  }

  /**
   * Joins the invite's group; returns it. The token goes in the body, not
   * the URL, so it stays out of server and proxy logs.
   */
  async acceptInvite(token: string): Promise<{ id: string }> {
    const response = await api.post("/groups/invites/accept", { token });
    return response.data;
  }

  async getGroupDetails(id: string): Promise<GroupDetail> {
    const response = await api.get(`/groups/${id}`);
    return response.data;
  }

  async updateGroup(id: string, dto: CreateGroupRequestDto): Promise<string> {
    return api.patch(`/groups/${id}`, dto);
  }

  async getUserGroups(): Promise<GroupBase[]> {
    const response = await api.get("/groups");
    return response.data;
  }

  async getGroupUsers(groupId: string): Promise<UserBase[]> {
    const response = await api.get(`/groups/${groupId}/users`);
    return response.data;
  }

  async getGroupExpenses(groupId: string): Promise<ExpenseGroupDetail[]> {
    const response = await api.get(`/groups/${groupId}/expenses`);
    return response.data;
  }

  async createExpenseGroup(id: string, dto: CreateExpenseGroupRequestDto) {
    return api.post(`/groups/${id}/expenses`, dto);
  }

  async updateExpenseGroup(id: string, dto: UpdateExpenseGroupRequestDto) {
    return api.patch(`/groups/${id}/expenses`, dto);
  }

  async deleteExpenseGroup(groupId: string, expenseId: string) {
    return api.delete(`/groups/${groupId}/expenses/${expenseId}`);
  }

  async getUserGroupsOverview(): Promise<GroupBase[]> {
    const response = await api.get(`/groups/overview`);
    return response.data;
  }

  async getGroupOverview(groupId: string): Promise<GroupOverview> {
    const response = await api.get(`/groups/overview/${groupId}`);
    return response.data;
  }
}

export default new GroupsService();
