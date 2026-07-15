<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { NInput } from "naive-ui";
import { statusLabel, typeLabel } from "../../constants/library";
import type { LibraryItem, LibraryItemStatus } from "../../types/library";
import HighlightText from "../common/HighlightText.vue";

const props = defineProps<{
  open: boolean;
  items: LibraryItem[];
  targetCollectionName: string;
}>();

const emit = defineEmits<{
  "update:open": [value: boolean];
  submit: [itemIds: string[]];
}>();

const query = ref("");
const selectedIds = ref<Set<string>>(new Set());

const filteredItems = computed(() => {
  const q = query.value.trim();
  if (!q) return props.items;
  return props.items.filter(
    (item) => item.title.includes(q) || (item.author ?? "").includes(q) || item.tags.some((tag) => tag.includes(q))
  );
});

const allSelected = computed(
  () => filteredItems.value.length > 0 && filteredItems.value.every((item) => selectedIds.value.has(item.id))
);

function closeDialog() {
  emit("update:open", false);
}

function resetState() {
  query.value = "";
  selectedIds.value = new Set();
}

function itemStatusClass(status: LibraryItemStatus) {
  switch (status) {
    case "ready":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
    case "uploaded":
      return "border-violet-200 bg-violet-50 text-violet-700";
    case "processing":
      return "border-sky-200 bg-sky-50 text-sky-700";
    case "pending_review":
      return "border-amber-200 bg-amber-50 text-amber-700";
    case "failed":
      return "border-rose-200 bg-rose-50 text-rose-700";
    default:
      return "border-stone-200 bg-stone-50 text-stone-500";
  }
}

function toggleOne(id: string) {
  const next = new Set(selectedIds.value);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  selectedIds.value = next;
}

function toggleAll() {
  if (allSelected.value) {
    selectedIds.value = new Set();
  } else {
    selectedIds.value = new Set(filteredItems.value.map((item) => item.id));
  }
}

function submitImport() {
  emit("submit", Array.from(selectedIds.value));
}

watch(
  () => props.open,
  (open) => {
    if (open) resetState();
  },
  { immediate: true }
);
</script>

<template>
  <div v-if="open" class="fixed inset-0 z-50 grid place-items-center bg-stone-950/30 px-4" role="dialog" aria-modal="true" @click.self="closeDialog">
    <div class="flex max-h-[min(600px,calc(100vh-2rem))] w-full max-w-xl flex-col overflow-hidden rounded-md border border-stone-200 bg-[#fbfaf7] shadow-xl">

      <!-- header -->
      <div class="flex items-center justify-between gap-3 border-b border-stone-200 px-5 py-3.5">
        <h2 class="text-sm font-medium text-stone-900">从库中移入"{{ targetCollectionName }}"</h2>
        <button
          class="inline-flex h-7 w-7 items-center justify-center rounded text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700"
          type="button"
          aria-label="关闭"
          @click="closeDialog"
        >
          <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M18 6 6 18" /><path d="m6 6 12 12" />
          </svg>
        </button>
      </div>

      <!-- search -->
      <div class="border-b border-stone-100 px-5 py-2.5">
        <n-input v-model:value="query" class="import-search" placeholder="搜索标题、作者或标签…">
          <template #prefix>
            <svg class="h-3.5 w-3.5 text-stone-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="m21 21-4.34-4.34" /><circle cx="11" cy="11" r="8" />
            </svg>
          </template>
        </n-input>
      </div>

      <!-- select-all bar -->
      <div class="flex items-center gap-3 border-b border-stone-100 bg-stone-50/60 px-5 py-2">
        <label class="inline-flex cursor-pointer select-none items-center gap-2 text-xs text-stone-600">
          <input class="h-3.5 w-3.5 accent-stone-800" type="checkbox" :checked="allSelected" :disabled="filteredItems.length === 0" @change="toggleAll" />
          全选
        </label>
        <span class="text-xs text-stone-400">{{ filteredItems.length }} 种 · 移入后将离开原集合</span>
        <span v-if="selectedIds.size > 0" class="ml-auto text-xs text-stone-500">已选 {{ selectedIds.size }} 种</span>
      </div>

      <!-- list -->
      <div class="min-h-0 flex-1 overflow-y-auto">
        <div v-if="filteredItems.length === 0" class="px-5 py-10 text-center text-sm text-stone-400">
          没有符合条件的资料
        </div>

        <label
          v-for="item in filteredItems"
          :key="item.id"
          class="flex cursor-pointer items-center gap-3 border-b border-stone-100 px-5 py-2.5 last:border-b-0 hover:bg-stone-50/80"
        >
          <input class="h-3.5 w-3.5 shrink-0 accent-stone-800" type="checkbox" :checked="selectedIds.has(item.id)" @change="toggleOne(item.id)" />
          <span class="min-w-0 flex-1 truncate text-sm text-stone-800"><HighlightText :text="item.title" :keyword="query" /></span>
          <span class="w-12 shrink-0 text-right text-[11px] text-stone-400">{{ typeLabel[item.type] }}</span>
          <span class="shrink-0 rounded border px-1.5 py-px text-[11px] leading-4" :class="itemStatusClass(item.status)">
            {{ statusLabel[item.status] }}
          </span>
        </label>
      </div>

      <!-- footer -->
      <div class="flex items-center justify-end gap-2 border-t border-stone-200 px-5 py-3">
        <button class="h-8 rounded border border-stone-200 bg-white px-3 text-xs text-stone-700 transition-colors hover:bg-stone-50" type="button" @click="closeDialog">
          取消
        </button>
        <button
          class="h-8 rounded bg-stone-800 px-3 text-xs text-stone-50 transition-colors hover:bg-stone-900 disabled:cursor-not-allowed disabled:opacity-50"
          type="button"
          :disabled="selectedIds.size === 0"
          @click="submitImport"
        >
          移入{{ selectedIds.size > 0 ? ` ${selectedIds.size} 种` : "" }}
        </button>
      </div>

    </div>
  </div>
</template>

<style scoped>
.import-search :deep(.n-input) {
  --n-height: 32px !important;
  --n-border: 1px solid rgb(231 229 228) !important;
  --n-border-hover: 1px solid rgb(214 211 209) !important;
  --n-border-focus: 1px solid rgb(120 113 108) !important;
  --n-box-shadow-focus: 0 0 0 2px rgb(231 229 228 / 0.8) !important;
  --n-color: #fff !important;
  --n-border-radius: 6px !important;
  font-size: 13px;
}
</style>
