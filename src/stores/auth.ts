import { defineStore } from "pinia";
import type { AuthUser } from "@ai4humanities/shared";

// 原型桩：真实应用这里从 /api/auth/me 引导登录态并在未认证时跳转 Keycloak。
// 独立预览无后端、无登录 —— 直接给一个已登录用户，App.vue 的登录门就恒通过。
export const useAuthStore = defineStore("auth", {
  state: () => ({
    user: {
      id: "local",
      username: "researcher",
      email: "researcher@example.com",
      displayName: "研究者",
      roles: []
    } as AuthUser | null,
    loaded: true,
    loading: false,
    busy: false,
    redirecting: false,
    error: null as string | null
  }),
  getters: {
    displayName(state): string {
      const u = state.user;
      return u?.displayName || u?.username || u?.email || "研究者";
    }
  },
  actions: {
    async refresh(): Promise<void> {
      // mock：已登录，无需拉取。
    },
    toLogin(): Promise<never> {
      // mock：无统一登录，挂起即可。
      return new Promise<never>(() => undefined);
    },
    async logout(): Promise<void> {
      // mock：无退出流程。
    }
  }
});
