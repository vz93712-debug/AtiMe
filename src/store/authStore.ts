import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { persist, createJSONStorage } from "zustand/middleware";
import { database } from "../database";

const API_URL = "http://89.150.35.170/api/auth";

export interface UserProfile {
  id: string;
  uuid?: string;
  username: string;
  email: string;
  avatar?: string;
  icon_text?: string;
  icon_color?: number;
}

interface AuthState {
  token: string | null;
  refreshToken: string | null;
  user: UserProfile | null;
  isGuest: boolean;

  continueAsGuest: () => void;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (username: string, email: string, password: string) => Promise<void>;
  loginWithGoogle: (idToken: string) => Promise<void>;
  refreshAccessToken: () => Promise<string>;
  logout: () => Promise<void>;
  deleteAccount: (password: string) => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      refreshToken: null,
      user: null,
      isGuest: false,

      continueAsGuest: () => set({ isGuest: true }),

      loginWithEmail: async (email, password) => {
        const response = await fetch(`${API_URL}/login/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        const data = await response.json();

        if (!response.ok) throw new Error(data.detail || data.error || "Ошибка авторизации");

        const userData = { ...data.user, id: data.user.uuid || data.user.id };

        set({
          token: data.tokens.access,
          refreshToken: data.tokens.refresh,
          user: userData,
          isGuest: false
        });
      },

      registerWithEmail: async (username, email, password) => {
        const response = await fetch(`${API_URL}/register/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username, email, password1: password, password2: password }),
        });
        const data = await response.json();

        if (!response.ok) {
          const errorMsg = data.detail || data.error || (data.email && data.email[0]) || (data.username && data.username[0]) || (data.password1 && data.password1[0]) || "Ошибка регистрации";
          throw new Error(errorMsg);
        }

        const userData = { ...data.user, id: data.user.uuid || data.user.id };

        set({
          token: data.tokens.access,
          refreshToken: data.tokens.refresh,
          user: userData,
          isGuest: false
        });
      },

      loginWithGoogle: async (idToken) => {
        const response = await fetch(`${API_URL}/google/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: idToken }),
        });
        const data = await response.json();

        if (!response.ok) throw new Error(data.detail || "Ошибка Google авторизации");

        const userData = { ...data.user, id: data.user.uuid || data.user.id };

        set({
          token: data.tokens.access,
          refreshToken: data.tokens.refresh,
          user: userData,
          isGuest: false
        });
      },

      refreshAccessToken: async () => {
        const { refreshToken } = get();
        if (!refreshToken) throw new Error("Нет refresh токена");

        const response = await fetch(`${API_URL}/token/refresh/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh: refreshToken }),
        });

        if (!response.ok) {
          await get().logout();
          throw new Error("Сессия истекла, войдите заново");
        }

        const data = await response.json();
        const newAccess = data.access || data.tokens?.access;

        set({ token: newAccess });
        return newAccess;
      },

      logout: async () => {
        const { token, refreshToken } = get();

        if (token && refreshToken) {
          try {
            await fetch(`${API_URL}/logout/`, {
              method: "POST",
              headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
              body: JSON.stringify({ refresh: refreshToken }),
            });
          } catch (e) {
            console.log("Сервер недоступен при логауте");
          }
        }

        // 1. Убиваем сессию в UI мгновенно (размонтируем списки задач)
        set({ token: null, refreshToken: null, user: null, isGuest: false });

        // 2. Откладываем очистку БД, чтобы React успел освободить блокировки
        setTimeout(async () => {
          try {
            await database.write(async () => {
              await database.unsafeResetDatabase();
            });
            console.log("✅ [DB] Локальная база успешно стерта после логаута");
          } catch (error) {
            console.error("❌ [DB] Ошибка безопасной очистки базы:", error);
          }
        }, 500);
      },

      deleteAccount: async (password) => {
        const { token } = get();
        const response = await fetch(`${API_URL}/me/delete/`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ password }),
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.detail || "Неверный пароль или ошибка удаления");
        }

        // 1. Убиваем сессию
        set({ token: null, refreshToken: null, user: null, isGuest: false });

        // 2. Безопасный сброс
        setTimeout(async () => {
          try {
            await database.write(async () => {
              await database.unsafeResetDatabase();
            });
          } catch (error) {
            console.error("❌ [DB] Ошибка безопасной очистки базы:", error);
          }
        }, 500);
      },
    }),
    {
      name: "atime-auth-storage",
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
