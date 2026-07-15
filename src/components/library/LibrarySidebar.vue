<script setup lang="ts">
import { computed, ref } from "vue";
import { useRoute } from "vue-router";
import LibrarySidebarItem from "./LibrarySidebarItem.vue";
import { librarySpaceLinks, mineLibraryLinks, quickLibraryLinks } from "../../constants/library";
import type { LibrarySidebarLink } from "../../types/library";

const props = withDefaults(defineProps<{
  collapsed?: boolean;
}>(), {
  collapsed: false
});

const emit = defineEmits<{
  (event: "toggle-collapsed", value: boolean): void;
}>();

const route = useRoute();
const mineOpen = ref(true);

const mineActive = computed(() => route.name === "library-all-items" || route.name === "library-my");

function routeTarget(item: LibrarySidebarLink) {
  return {
    name: item.routeName,
    ...(item.routeQuery ? { query: item.routeQuery } : {})
  };
}

function isItemSelected(item: LibrarySidebarLink) {
  if (route.name !== item.routeName) return false;
  if (!item.routeQuery) return true;

  return Object.entries(item.routeQuery).every(([key, value]) => route.query[key] === value);
}

function iconPath(icon: LibrarySidebarLink["icon"]) {
  switch (icon) {
    case "archive":
      return ["M4 7h16", "M6 7v12h12V7", "M9 11h6"];
    case "book-open":
      return ["M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H7a3 3 0 0 0-3 3V5.5Z", "M4 5.5A2.5 2.5 0 0 1 6.5 8H20"];
    case "clock":
      return ["M12 6v6l4 2", "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"];
    case "database":
      return ["M5 6c0-1.7 3.1-3 7-3s7 1.3 7 3-3.1 3-7 3-7-1.3-7-3Z", "M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6", "M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"];
    case "folder-open":
      return ["M6 19h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-7l-2-2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2Z", "M4 11h16"];
    case "layers":
      return ["M12 3 3 8l9 5 9-5-9-5Z", "m3 13 9 5 9-5", "m3 17 9 5 9-5"];
    case "library":
      return ["m16 6 4 14", "M12 6v14", "M8 8v12", "M4 4v16"];
    case "list-checks":
      return ["m3 17 2 2 4-4", "m3 7 2 2 4-4", "M13 6h8", "M13 12h8", "M13 18h8"];
    case "share":
      return ["M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7", "M16 6l-4-4-4 4", "M12 2v13"];
    case "star":
      return ["m12 2 3.09 6.26L22 9.27l-5 4.87L18.18 21 12 17.77 5.82 21 7 14.14l-5-4.87 6.91-1.01L12 2Z"];
    default:
      return ["M12 6v6l4 2", "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"];
  }
}

function toggleCollapsed(nextValue: boolean) {
  emit("toggle-collapsed", nextValue);
}

function toggleMineOpen() {
  mineOpen.value = !mineOpen.value;
}
</script>

<template>
  <aside
    class="w-full border-r border-stone-200/80 bg-[#fbfaf7] transition-[width] duration-200"
    :class="props.collapsed ? 'flex h-full min-h-0 flex-col items-center gap-3 py-4' : 'flex h-full min-h-0 flex-col'"
  >
    <template v-if="props.collapsed">
      <button
        class="grid h-8 w-8 place-items-center rounded-md text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900"
        type="button"
        title="展开侧栏"
        aria-label="展开侧栏"
        @click="toggleCollapsed(false)"
      >
        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M9 3v18" />
          <path d="m14 10 2 2-2 2" />
        </svg>
      </button>

      <div class="grid h-7 w-7 shrink-0 place-items-center rounded-sm bg-stone-800 text-stone-100" aria-hidden="true">
        <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
          <path d="M5 5.5A2.5 2.5 0 0 1 7.5 3H20v16H7.5A2.5 2.5 0 0 0 5 21.5v-16Z" />
          <path d="M5 5.5A2.5 2.5 0 0 1 7.5 8H20" />
          <path d="M9 12h6" />
        </svg>
      </div>

      <div class="h-px w-6 bg-stone-200" />

      <nav class="flex flex-col items-center gap-1" aria-label="资料空间">
        <RouterLink
          v-for="item in [...mineLibraryLinks, ...librarySpaceLinks]"
          :key="item.key"
          :to="routeTarget(item)"
          class="grid h-8 w-8 place-items-center rounded-md transition-colors"
          :class="isItemSelected(item) ? 'bg-stone-200/70 text-stone-950' : 'text-stone-500 hover:bg-stone-100 hover:text-stone-900'"
          :title="item.label"
          :aria-label="item.label"
        >
          <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path v-for="path in iconPath(item.icon)" :key="path" :d="path" />
          </svg>
        </RouterLink>
      </nav>

      <div class="h-px w-6 bg-stone-200" />

      <nav class="flex flex-col items-center gap-1" aria-label="快速导览">
        <RouterLink
          v-for="item in quickLibraryLinks"
          :key="item.key"
          :to="routeTarget(item)"
          class="grid h-8 w-8 place-items-center rounded-md transition-colors"
          :class="isItemSelected(item) ? 'bg-stone-200/70 text-stone-950' : 'text-stone-500 hover:bg-stone-100 hover:text-stone-900'"
          :title="item.label"
          :aria-label="item.label"
        >
          <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path v-for="path in iconPath(item.icon)" :key="path" :d="path" />
          </svg>
        </RouterLink>
      </nav>
    </template>

    <template v-else>
      <!-- 板块题头：品牌与跨板块导航都在全局顶栏，侧栏只标注自己是资料台。 -->
      <div class="flex items-center justify-between border-b border-stone-200/70 py-2.5 pl-4 pr-2.5">
        <span class="text-[12px] font-medium text-stone-600">资料台</span>
        <button
          class="hidden h-8 w-8 place-items-center rounded-md text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900 lg:grid"
          type="button"
          title="折叠侧栏"
          aria-label="折叠侧栏"
          @click="toggleCollapsed(true)"
        >
          <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <path d="M9 3v18" />
            <path d="m15 10-2 2 2 2" />
          </svg>
        </button>
      </div>

      <div class="min-h-0 flex-1 overflow-y-auto py-5">
        <section aria-labelledby="library-primary-nav">
          <h2 id="library-primary-nav" class="mb-2 px-3 text-[12px] text-stone-500/80">
            资料空间
          </h2>
          <nav class="space-y-0.5">
            <button
              class="mx-1.5 flex w-[calc(100%-12px)] items-center gap-2.5 rounded-md px-3 py-1.5 text-left text-sm transition-colors hover:bg-stone-100/80"
              :class="mineActive ? 'text-stone-950' : 'text-stone-700/80 hover:text-stone-950'"
              type="button"
              :aria-expanded="mineOpen"
              @click="toggleMineOpen"
            >
              <svg class="h-4 w-4 shrink-0 text-stone-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="m16 6 4 14" />
                <path d="M12 6v14" />
                <path d="M8 8v12" />
                <path d="M4 4v16" />
              </svg>
              <span class="min-w-0 flex-1 truncate">我的资料库</span>
              <svg class="h-3 w-3 shrink-0 text-stone-500 transition-transform" :class="mineOpen ? 'rotate-90' : ''" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
            <div v-if="mineOpen" class="mb-1 mt-0.5 space-y-0.5">
              <LibrarySidebarItem v-for="item in mineLibraryLinks" :key="item.key" :item="item" indent />
            </div>
            <LibrarySidebarItem v-for="item in librarySpaceLinks" :key="item.key" :item="item" />
          </nav>
        </section>

        <section class="mt-6" aria-labelledby="library-quick-nav">
          <h2 id="library-quick-nav" class="mb-2 px-3 text-[12px] text-stone-500/80">
            快速导览
          </h2>
          <nav class="space-y-0.5">
            <LibrarySidebarItem v-for="item in quickLibraryLinks" :key="item.key" :item="item" compact />
          </nav>
        </section>
      </div>
    </template>
  </aside>
</template>
