<script setup lang="ts">
import { computed, onMounted } from "vue";
import { NConfigProvider, NDialogProvider, dateZhCN, zhCN } from "naive-ui";
import type { GlobalThemeOverrides } from "naive-ui";
import { storeToRefs } from "pinia";
import { useRoute } from "vue-router";
import { useAuthStore } from "./stores/auth";

const route = useRoute();
const auth = useAuthStore();
const { user, loading, redirecting, error } = storeToRefs(auth);

// 交互预览页是纯前端 mock，旁路登录与 /api/auth/me，直接全屏渲染。
const isPrototypeRoute = computed(() => route.path.startsWith("/prototype"));

const naiveThemeOverrides: GlobalThemeOverrides = {
  common: {
    primaryColor: "#292524",
    primaryColorHover: "#1c1917",
    primaryColorPressed: "#0c0a09",
    primaryColorSuppl: "#292524",
    borderRadius: "6px",
    borderRadiusSmall: "6px",
    fontFamily:
      'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans SC", sans-serif'
  }
};

onMounted(() => {
  if (isPrototypeRoute.value) {
    auth.loading = false;
    return;
  }
  void auth.refresh();
});
</script>

<template>
  <n-config-provider :theme-overrides="naiveThemeOverrides" :locale="zhCN" :date-locale="dateZhCN">
    <n-dialog-provider>
      <main class="min-h-screen bg-[#f5f3ee] text-stone-900">
        <RouterView v-if="isPrototypeRoute" />

        <section v-else-if="loading || redirecting" class="grid min-h-screen place-items-center bg-white px-6" aria-live="polite">
          <div class="text-center">
            <p class="text-sm font-medium text-gray-400">
              {{ redirecting ? "正在进入统一登录..." : "正在进入学术工坊..." }}
            </p>
          </div>
        </section>

        <RouterView v-else-if="user" />

        <section v-else class="grid min-h-screen place-items-center bg-white px-6">
          <div class="w-full max-w-sm">
            <p v-if="error" class="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
              {{ error }}
            </p>
            <button
              v-if="error"
              class="mt-4 h-11 w-full rounded-lg bg-primary-600 px-4 font-medium text-white shadow-sm transition-colors hover:bg-primary-700"
              type="button"
              @click="auth.refresh()"
            >
              重试
            </button>
          </div>
        </section>
      </main>
    </n-dialog-provider>
  </n-config-provider>
</template>
