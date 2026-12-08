import { api } from "@/services/api";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type {
  AppleLoginRequest,
  ChangePasswordRequest,
  ForgotPasswordRequest,
  GoogleLoginRequest,
  LoginRequest,
  RegisterRequest,
  ResetPasswordRequest,
  VerifyRegistrationRequest,
} from "@fleexo/shared";
import { ChangePasswordResponseDto, LoginResponseDto } from "../dto/auth.dto";
import { UserDetail } from "../dto/user.dto";

const TOKEN_KEY = "token";
const USER_KEY = "user";

class AuthService {
  async login(email: string, password: string): Promise<LoginResponseDto> {
    const { data } = await api.post<LoginResponseDto>("/auth/login", {
      email,
      password,
    } satisfies LoginRequest);
    return data;
  }

  /**
   * `false` for a wrong current password. A server older than token
   * revocation answers `true` on success, with no new token to save.
   */
  async changePassword(
    data: ChangePasswordRequest,
  ): Promise<ChangePasswordResponseDto | boolean> {
    const response = await api.put<ChangePasswordResponseDto | boolean>(
      "/auth/change-password",
      data,
    );
    return response.data;
  }

  async forgotPassword(email: string): Promise<void> {
    await api.post("/auth/forgot-password", {
      email,
    } satisfies ForgotPasswordRequest);
  }

  async sendVerificationEmail(payload: RegisterRequest): Promise<boolean> {
    const { data } = await api.post<boolean>(
      "/auth/register/send-verification",
      payload,
    );
    return data;
  }

  async verifyEmailAndRegister(
    token: string,
    payload: RegisterRequest,
  ): Promise<LoginResponseDto> {
    const { data } = await api.post<LoginResponseDto>("/auth/register/verify", {
      ...payload,
      token,
    } satisfies VerifyRegistrationRequest);
    return data;
  }

  async resetPassword(data: ResetPasswordRequest): Promise<boolean> {
    const response = await api.post<boolean>("/auth/reset-password", data);
    return response.data;
  }

  async googleLogin(idToken: string): Promise<LoginResponseDto> {
    const { data } = await api.post<LoginResponseDto>("/auth/google", {
      idToken,
    } satisfies GoogleLoginRequest);
    return data;
  }

  async appleLogin(
    identityToken: string,
    firstName?: string,
    lastName?: string,
  ): Promise<LoginResponseDto> {
    const { data } = await api.post<LoginResponseDto>("/auth/apple", {
      identityToken,
      firstName,
      lastName,
    } satisfies AppleLoginRequest);
    return data;
  }

  async deleteAccount(): Promise<void> {
    await api.delete("/auth/delete-account");
  }

  async saveToken(token: string) {
    await AsyncStorage.setItem(TOKEN_KEY, token);
  }

  async saveUser(user: UserDetail) {
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  async getUser(): Promise<UserDetail | null> {
    const json = await AsyncStorage.getItem(USER_KEY);
    return json ? JSON.parse(json) : null;
  }

  async getToken(): Promise<string | null> {
    return AsyncStorage.getItem(TOKEN_KEY);
  }

  async logout() {
    await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
  }
}

export default new AuthService();
