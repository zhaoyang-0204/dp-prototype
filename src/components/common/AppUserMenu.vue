<script setup lang="ts">
// 用户身份入口：头像 → 退出登录。撤掉欢迎首页后，退出登录搬到这里，放进工坊
// 顶栏与资料台，随处可达。不显示姓名 / 邮箱 / 编号——顶栏只留一个头像。
import { computed } from "vue";
import { NDropdown } from "naive-ui";
import type { DropdownOption } from "naive-ui";
import { useAuthStore } from "../../stores/auth";

const auth = useAuthStore();

const initial = computed(() => {
  const name = auth.displayName.trim();
  return name ? Array.from(name)[0] : "研";
});

const options: DropdownOption[] = [{ key: "logout", label: "退出登录" }];

function onSelect(key: string) {
  if (key === "logout") void auth.logout();
}
</script>

<template>
  <n-dropdown trigger="click" placement="bottom-end" :options="options" @select="onSelect">
    <button
      type="button"
      class="grid h-8 w-8 place-items-center rounded-full transition-colors hover:bg-stone-100 disabled:opacity-50"
      :disabled="auth.busy"
      aria-label="账户菜单"
    >
      <span class="grid h-7 w-7 place-items-center rounded-full bg-stone-200 font-serif text-[12px] text-stone-600">{{ initial }}</span>
    </button>
  </n-dropdown>
</template>
