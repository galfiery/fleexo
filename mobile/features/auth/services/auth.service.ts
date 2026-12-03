import { api } from "@/services/api";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  ChangePasswordDto,
  LoginResponseDto,
  RegisterRequestDto,
} from "../dto/auth.dto";
import { UserDetail } from "../dto/user.dto";

const TOKEN_KEY = "token";
const USER_KEY = "user";

class AuthService {
  async login(email: string, password: string): Promise<LoginResponseDto> {
    const { data } = await api.post<LoginResponseDto>("/auth/login", {
      email,
      password,
    });
    return data;
  }

  async register(payload: RegisterRequestDto): Promise<LoginResponseDto> {
    const { data } = await api.post<LoginResponseDto>(
      "/auth/register",
      payload,
    );
    return data;
  }

  async changePassword(data: ChangePasswordDto): Promise<boolean> {
    const response = await api.put<boolean>("/auth/change-password", data);
    return response.data;
  }

  async forgotPassword(email: string): Promise<void> {
    await api.post("/auth/forgot-password", { email });
  }

  async sendVerificationEmail(payload: RegisterRequestDto): Promise<boolean> {
    const { data } = await api.post<boolean>(
      "/auth/register/send-verification",
      payload,
    );
    return data;
  }

  async verifyEmailAndRegister(
    token: string,
    payload: RegisterRequestDto,
  ): Promise<LoginResponseDto> {
    const { data } = await api.post<LoginResponseDto>("/auth/register/verify", {
      ...payload,
      token,
    });
    return data;
  }

  async resetPassword(data: {
    token: string;
    newPassword: string;
  }): Promise<boolean> {
    const response = await api.post<boolean>("/auth/reset-password", data);
    return response.data;
  }

  async googleLogin(idToken: string): Promise<LoginResponseDto> {
    const { data } = await api.post<LoginResponseDto>("/auth/google", {
      idToken,
    });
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
    });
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
