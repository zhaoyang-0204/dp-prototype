<script setup lang="ts">
import { computed, ref } from "vue";
import AppTopBar from "../components/common/AppTopBar.vue";
import LibrarySidebar from "../components/library/LibrarySidebar.vue";
import SystemNotificationCenter from "../components/system/SystemNotificationCenter.vue";

// 原型：去掉探索模块的收集箱停靠面板（CollectionPanel / CollectionDrawer），
// 只保留资料台自身的顶栏 + 侧栏 + 通知中心。

const desktopSidebarCollapsed = ref(false);

const desktopLayoutClass = computed(() =>
  desktopSidebarCollapsed.value
    ? "lg:grid-cols-[48px_minmax(0,1fr)]"
    : "lg:grid-cols-[256px_minmax(0,1fr)]"
);
</script>

<template>
  <div class="flex h-screen flex-col bg-[#f5f3ee] text-stone-900">
    <SystemNotificationCenter />

    <!-- 与工坊同一条全局顶栏：「资料台」呈选中态；资料台不挂研究助手。 -->
    <AppTopBar library-active />

    <div class="flex min-h-0 flex-1 overflow-hidden">
      <div class="grid min-h-0 min-w-0 flex-1 transition-[grid-template-columns] duration-200" :class="desktopLayoutClass">
        <LibrarySidebar
          class="hidden lg:flex"
          :collapsed="desktopSidebarCollapsed"
          @toggle-collapsed="desktopSidebarCollapsed = $event"
        />

        <div class="flex min-h-0 min-w-0 flex-col">
          <div class="border-b border-stone-200/80 bg-[#fbfaf7]/95 px-4 py-3 backdrop-blur lg:hidden">
            <LibrarySidebar />
          </div>

          <main class="min-h-0 flex-1 overflow-y-auto">
            <RouterView />
          </main>
        </div>
      </div>
    </div>
  </div>
</template>
