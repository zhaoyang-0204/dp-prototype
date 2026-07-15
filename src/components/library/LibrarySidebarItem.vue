<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";
import type { LibrarySidebarLink } from "../../types/library";

const props = defineProps<{
  item: LibrarySidebarLink;
  compact?: boolean;
  indent?: boolean;
}>();

const route = useRoute();

const routeTarget = computed(() => ({
  name: props.item.routeName,
  ...(props.item.routeQuery ? { query: props.item.routeQuery } : {})
}));

const isSelected = computed(() => {
  if (route.name !== props.item.routeName) return false;
  if (!props.item.routeQuery) return true;

  return Object.entries(props.item.routeQuery).every(([key, value]) => route.query[key] === value);
});

const iconPath = computed(() => {
  switch (props.item.icon) {
    case "arrow-left":
      return ["m12 19-7-7 7-7", "M19 12H5"];
    case "archive":
      return ["M4 7h16", "M6 7v12h12V7", "M9 11h6"];
    case "book-open":
      return ["M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H7a3 3 0 0 0-3 3V5.5Z", "M4 5.5A2.5 2.5 0 0 1 6.5 8H20"];
    case "clock":
      return ["M12 6v6l4 2", "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"];
    case "database":
      return ["M5 6c0-1.7 3.1-3 7-3s7 1.3 7 3-3.1 3-7 3-7-1.3-7-3Z", "M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6", "M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"];
    case "file-plus":
      return ["M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z", "M14 2v6h6", "M12 18v-6", "M9 15h6"];
    case "folder-open":
      return ["M6 19h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-7l-2-2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2Z", "M4 11h16"];
    case "heart":
      return ["M20.4 5.6a4.7 4.7 0 0 0-6.6 0L12 7.4l-1.8-1.8a4.7 4.7 0 1 0-6.6 6.6L12 20.6l8.4-8.4a4.7 4.7 0 0 0 0-6.6Z"];
    case "layers":
      return ["M12 3 3 8l9 5 9-5-9-5Z", "m3 13 9 5 9-5", "m3 17 9 5 9-5"];
    case "library":
      return ["m16 6 4 14", "M12 6v14", "M8 8v12", "M4 4v16"];
    case "list-checks":
      return ["m3 17 2 2 4-4", "m3 7 2 2 4-4", "M13 6h8", "M13 12h8", "M13 18h8"];
    case "review":
      return ["M8 4h8l4 4v12H4V4h4Z", "M16 4v4h4", "m8 14 2 2 5-5"];
    case "share":
      return ["M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7", "M16 6l-4-4-4 4", "M12 2v13"];
    case "star":
      return ["m12 2 3.09 6.26L22 9.27l-5 4.87L18.18 21 12 17.77 5.82 21 7 14.14l-5-4.87 6.91-1.01L12 2Z"];
    case "upload":
      return ["M12 16V4", "m7 9 5-5 5 5", "M5 20h14"];
    case "warning":
      return ["M12 4 3 20h18L12 4Z", "M12 9v5", "M12 17h.01"];
    default:
      return ["M12 6v6l4 2", "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"];
  }
});
</script>

<template>
  <RouterLink v-slot="{ href, navigate }" :to="routeTarget" custom>
    <a
      :href="href"
      class="group mx-1.5 flex items-center gap-2.5 rounded-md transition-colors"
      :class="
        [
          indent ? 'py-1 pl-7 pr-3 text-[13px]' : 'px-3 py-1.5 text-sm',
          isSelected
            ? 'bg-stone-100 text-stone-950'
            : 'text-stone-700/80 hover:bg-stone-100/80 hover:text-stone-950'
        ]
      "
      @click="navigate"
    >
      <span
        class="grid h-4 w-4 shrink-0 place-items-center"
        :class="isSelected ? 'text-stone-800' : 'text-stone-600'"
      >
        <svg :class="indent ? 'h-3.5 w-3.5' : 'h-4 w-4'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path v-for="path in iconPath" :key="path" :d="path" />
        </svg>
      </span>
      <span class="min-w-0 flex-1">
        <span class="block truncate">{{ item.label }}</span>
        <span v-if="item.description && !compact" class="mt-0.5 block truncate text-xs" :class="isSelected ? 'text-stone-500' : 'text-stone-400'">
          {{ item.description }}
        </span>
      </span>
      <span v-if="item.count !== undefined" class="rounded-sm bg-stone-100 px-1.5 py-0.5 text-[10px] tabular-nums text-stone-500">
        {{ item.count > 99 ? "99+" : item.count }}
      </span>
    </a>
  </RouterLink>
</template>
