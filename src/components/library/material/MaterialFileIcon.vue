<script setup lang="ts">
import type { LibraryItemType } from "../../../types/library";

defineProps<{
  type: LibraryItemType;
}>();

function getItemTypeIconPaths(type: LibraryItemType) {
  switch (type) {
    case "image":
      return [
        "M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z",
        "M8.5 10.5h.01",
        "m21 15-5-5L5 21",
        "m14 11 3 3"
      ];
    case "audio":
      return [
        "M11 5 6 9H3v6h3l5 4Z",
        "M15.5 8.5a5 5 0 0 1 0 7",
        "M18.5 5.5a9 9 0 0 1 0 13"
      ];
    case "video":
      return [
        "M2 7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z",
        "m16 11 5.223-3.482A.5.5 0 0 1 22 7.934v8.132a.5.5 0 0 1-.777.416L16 13Z"
      ];
    case "data":
      return [
        "M12 4c4.97 0 9 1.34 9 3s-4.03 3-9 3-9-1.34-9-3 4.03-3 9-3Z",
        "M3 7v5c0 1.66 4.03 3 9 3s9-1.34 9-3V7",
        "M3 12v5c0 1.66 4.03 3 9 3s9-1.34 9-3v-5"
      ];
    case "archive":
      return ["M3 7.5A2.5 2.5 0 0 1 5.5 5H10l2 2h6.5A2.5 2.5 0 0 1 21 9.5v8A2.5 2.5 0 0 1 18.5 20h-13A2.5 2.5 0 0 1 3 17.5Z"];
    case "web":
      return [
        "M3 12a9 9 0 1 0 18 0a9 9 0 0 0-18 0Z",
        "M3.6 9h16.8",
        "M3.6 15h16.8",
        "M12 3a14.5 14.5 0 0 1 0 18",
        "M12 3a14.5 14.5 0 0 0 0 18"
      ];
    default:
      return [
        "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z",
        "M14 2v6h6"
      ];
  }
}
</script>

<template>
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <path v-for="path in getItemTypeIconPaths(type)" :key="path" :d="path" />
  </svg>
</template>
