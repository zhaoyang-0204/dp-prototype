<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { NInput, NSelect, type SelectOption } from "naive-ui";
import { useRoute, useRouter } from "vue-router";
import CreateItemDialog from "../../components/library/CreateItemDialog.vue";
import MaterialFileIcon from "../../components/library/material/MaterialFileIcon.vue";
import { useSystemNotifications } from "../../composables/useSystemNotifications";
import { itemPipelineState, statusLabel, typeLabel } from "../../constants/library";
import { useLibraryArchive, useItemsAutoRefresh } from "../../composables/useLibraryArchiveStore";
import type { LibraryItem, LibraryItemStatus, LibraryItemType } from "../../types/library";
import HighlightText from "../../components/common/HighlightText.vue";

const route = useRoute();
const router = useRouter();
const { collections, items, collectionsLoading, itemsLoading, ensureMineCollectionsLoaded, deleteItems, moveItemsToCollection, autoProcessItems } = useLibraryArchive();
useItemsAutoRefresh();
const { notifyInfo, notifySuccess, notifyWarning, notifyError } = useSystemNotifications();

const query = ref("");
const typeFilter = ref<LibraryItemType | "all">("all");
const statusFilter = ref<LibraryItemStatus | "all">("all");
const collectionFilter = ref<string>("all");
const sortMode = ref<"updated" | "created" | "title">("updated");
const selectedIds = ref<Set<string>>(new Set());
const moveDialogIds = ref<string[]>([]);
const deleteDialogIds = ref<string[]>([]);
const createDialogOpen = ref(false);

const typeOptions: SelectOption[] = [
  { label: "全部类型", value: "all" },
  ...Object.entries(typeLabel).map(([value, label]) => ({ label, value }))
];

// pending_review 与 ready 用户视角同为「文本就绪」——下拉只留一项,过滤时合并匹配。
const statusOptions: SelectOption[] = [
  { label: "全部状态", value: "all" },
  ...Object.entries(statusLabel)
    .filter(([value]) => value !== "pending_review")
    .map(([value, label]) => ({ label, value }))
];

const sortOptions: SelectOption[] = [
  { label: "按更新时间", value: "updated" },
  { label: "按创建时间", value: "created" },
  { label: "按题名", value: "title" }
];

const loading = computed(() => collectionsLoading.value || itemsLoading.value);
const editableCollections = computed(() => collections.value.filter((collection) => collection.scope === "mine"));

const collectionOptions = computed<SelectOption[]>(() => [
  { label: "全部集合", value: "all" },
  { label: "未归入集合", value: "none" },
  ...editableCollections.value.map((collection) => ({ label: collection.name, value: collection.id }))
]);

const counts = computed(() => {
  const total = items.value.length;
  const unorganized = items.value.filter((item) => !item.collectionId).length;
  return { total, unorganized };
});

const filteredItems = computed(() => {
  const q = query.value.trim();

  return [...items.value]
    .filter((item) => !q || item.title.includes(q) || item.tags.some((tag) => tag.includes(q)) || (item.author ?? "").includes(q))
    .filter((item) => typeFilter.value === "all" || item.type === typeFilter.value)
    .filter(
      (item) =>
        statusFilter.value === "all" ||
        item.status === statusFilter.value ||
        (statusFilter.value === "ready" && item.status === "pending_review")
    )
    .filter((item) => {
      if (collectionFilter.value === "all") {
        return true;
      }

      if (collectionFilter.value === "none") {
        return !item.collectionId;
      }

      return item.collectionId === collectionFilter.value;
    })
    .sort((left, right) => {
      if (sortMode.value === "title") {
        return left.title.localeCompare(right.title);
      }

      if (sortMode.value === "created") {
        return right.createdAt.localeCompare(left.createdAt);
      }

      return right.updatedAt.localeCompare(left.updatedAt);
    });
});

const pageSize = 40;
const currentPage = ref(1);
const totalPages = computed(() => Math.max(1, Math.ceil(filteredItems.value.length / pageSize)));
const pagedItems = computed(() => {
  const start = (currentPage.value - 1) * pageSize;
  return filteredItems.value.slice(start, start + pageSize);
});
const pageRangeStart = computed(() => (filteredItems.value.length === 0 ? 0 : (currentPage.value - 1) * pageSize + 1));
const pageRangeEnd = computed(() => Math.min(currentPage.value * pageSize, filteredItems.value.length));

watch([query, typeFilter, statusFilter, collectionFilter, sortMode], () => {
  currentPage.value = 1;
});
watch(totalPages, (pages) => {
  if (currentPage.value > pages) {
    currentPage.value = pages;
  }
});

function goToPage(page: number) {
  currentPage.value = Math.min(Math.max(1, page), totalPages.value);
}

// 批量「开始自动处理」:先弹确认框逐部勾选。未入库默认勾选(从当前步骤
// 续跑);已入库默认不勾,勾上 = 重新处理(重跑结构化并重新入库)。
const autoProcessing = ref(false);
const autoDialogOpen = ref(false);
const autoDialogChecked = ref<Set<string>>(new Set());

const autoPlan = computed(() =>
  items.value
    .filter((item) => selectedIds.value.has(item.id))
    .map((item) => ({ id: item.id, title: item.title, ingested: item.retrievable === true, state: itemPipelineState(item) }))
);
const autoConfirmCount = computed(() => autoPlan.value.filter((row) => autoDialogChecked.value.has(row.id)).length);

function openAutoDialog() {
  if (selectedIds.value.size === 0) return;
  autoDialogChecked.value = new Set(autoPlan.value.filter((row) => !row.ingested).map((row) => row.id));
  autoDialogOpen.value = true;
}
function toggleAutoRow(id: string) {
  const next = new Set(autoDialogChecked.value);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  autoDialogChecked.value = next;
}
function selectAutoRows(which: "all" | "pending" | "ingested") {
  autoDialogChecked.value = new Set(
    autoPlan.value
      .filter((row) => (which === "all" ? true : which === "ingested" ? row.ingested : !row.ingested))
      .map((row) => row.id)
  );
}
async function confirmAutoProcess() {
  const entries = autoPlan.value
    .filter((row) => autoDialogChecked.value.has(row.id))
    .map((row) => ({ id: row.id, redo: row.ingested }));
  if (entries.length === 0 || autoProcessing.value) return;
  autoProcessing.value = true;
  try {
    await autoProcessItems(entries);
    notifySuccess(`已提交 ${entries.length} 部文献自动处理，完成后自动入库。`, { title: "已提交" });
    autoDialogOpen.value = false;
    selectedIds.value = new Set();
  } catch (error) {
    notifyError(error instanceof Error ? error.message : "自动处理提交失败", { title: "提交失败" });
  } finally {
    autoProcessing.value = false;
  }
}

const allSelected = computed(() => filteredItems.value.length > 0 && filteredItems.value.every((item) => selectedIds.value.has(item.id)));
const someSelected = computed(() => selectedIds.value.size > 0);
const moveDialogItems = computed(() => items.value.filter((item) => moveDialogIds.value.includes(item.id)));
const deleteDialogItems = computed(() => items.value.filter((item) => deleteDialogIds.value.includes(item.id)));
const singleMoveDialogItem = computed(() => moveDialogItems.value[0] ?? null);
const singleDeleteDialogItem = computed(() => deleteDialogItems.value[0] ?? null);
const moveDialogCurrentCollectionId = computed(() => {
  if (moveDialogItems.value.length === 0) {
    return null;
  }

  const firstCollectionId = moveDialogItems.value[0]?.collectionId ?? null;
  return moveDialogItems.value.every((item) => (item.collectionId ?? null) === firstCollectionId) ? firstCollectionId : "__mixed";
});

function collectionName(collectionId: string | null) {
  if (!collectionId) {
    return "";
  }

  return collections.value.find((collection) => collection.id === collectionId)?.name ?? "";
}



function openAddItem() {
  createDialogOpen.value = true;
}

function closeCreateDialog() {
  createDialogOpen.value = false;
}

function routeToUpload(collectionId: string | null) {
  createDialogOpen.value = false;
  if (collectionId) {
    void router.push({
      name: "library-material",
      query: { collectionId }
    });
    return;
  }

  void router.push({ name: "library-material" });
}

function resetSelection() {
  selectedIds.value = new Set();
}

function toggleAll() {
  if (allSelected.value) {
    resetSelection();
    return;
  }

  selectedIds.value = new Set(filteredItems.value.map((item) => item.id));
}

function toggleOne(id: string) {
  const next = new Set(selectedIds.value);
  if (next.has(id)) {
    next.delete(id);
  } else {
    next.add(id);
  }

  selectedIds.value = next;
}

// 单击文献 = 直接进工作台（取文本 / 校对 / 结构化 / 向量化都在那里做）
function openWorkbench(itemId: string) {
  void router.push({
    name: "library-material",
    params: { itemId }
  });
}

function openCollection(collectionId: string | null) {
  if (!collectionId) {
    notifyInfo("该文献尚未归入集合。", { title: "无法打开集合" });
    return;
  }

  void router.push({
    name: "library-collection-detail",
    params: { collectionId }
  });
}

function openMoveDialog(itemId: string) {
  moveDialogIds.value = [itemId];
}

function openMoveSelectedDialog() {
  moveDialogIds.value = Array.from(selectedIds.value);
}

function closeMoveDialog() {
  moveDialogIds.value = [];
}

async function loadLibraryArchive() {
  try {
    await ensureMineCollectionsLoaded();
  } catch {
    notifyWarning("暂时无法读取资料库，请稍后重试。", { title: "读取失败" });
  }
}

const moving = ref(false);

async function applyMoveToCollection(collectionId: string | null) {
  if (moveDialogItems.value.length === 0 || moving.value) {
    return;
  }

  const movedIds = moveDialogItems.value.map((item) => item.id);
  const movedCount = moveDialogItems.value.length;
  const movedTitle = singleMoveDialogItem.value?.title ?? "文献";
  const nextCollectionName = collectionId ? collectionName(collectionId) : "未归入集合";

  moving.value = true;
  try {
    await moveItemsToCollection(movedIds, collectionId);
    closeMoveDialog();
    resetSelection();
    notifySuccess(
      movedCount === 1
        ? `《${movedTitle}》已归入“${nextCollectionName}”。`
        : `已将 ${movedCount} 种文献归入“${nextCollectionName}”。`,
      { title: "归档已更新" }
    );
  } catch {
    notifyError("移动失败，请稍后重试。", { title: "移动失败" });
  } finally {
    moving.value = false;
  }
}

function openDeleteDialog(itemId: string) {
  deleteDialogIds.value = [itemId];
}

function openDeleteSelectedDialog() {
  deleteDialogIds.value = Array.from(selectedIds.value);
}

function closeDeleteDialog() {
  deleteDialogIds.value = [];
}

const deleting = ref(false);

async function confirmDeleteItem() {
  if (deleteDialogItems.value.length === 0 || deleting.value) {
    return;
  }

  const deletedIds = deleteDialogItems.value.map((item) => item.id);
  const deletedCount = deleteDialogItems.value.length;
  const deletedTitle = singleDeleteDialogItem.value?.title ?? "文献";

  deleting.value = true;
  try {
    await deleteItems(deletedIds);
    closeDeleteDialog();
    resetSelection();
    notifySuccess(
      deletedCount === 1 ? `《${deletedTitle}》已删除。` : `已删除 ${deletedCount} 种文献。`,
      { title: "删除完成" }
    );
  } catch {
    notifyError("删除失败，请稍后重试。", { title: "删除失败" });
  } finally {
    deleting.value = false;
  }
}

onMounted(() => {
  void loadLibraryArchive();
  // 首页空状态的「录入文献」按钮带 ?create=1 跳过来,直接打开录入弹窗。
  if (route.query.create === "1") {
    createDialogOpen.value = true;
    void router.replace({ name: "library-all-items" });
  }
});
</script>

<template>
  <div class="min-h-screen bg-[#f5f3ee] text-stone-900">
    <!-- 工具条（吸顶） -->
    <div class="sticky top-0 z-20 border-b border-stone-300/60 bg-[#f5f3ee]/92 px-6 pt-6 backdrop-blur lg:px-10">
      <div class="mx-auto max-w-[1080px]">
        <div class="flex flex-wrap items-end justify-between gap-3 pb-3">
          <div>
            <h1 class="font-serif text-[26px] leading-tight text-stone-950">全部文献</h1>
            <p class="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-[12.5px] text-stone-500">
              <span class="tabular-nums">{{ counts.total }} 种</span>
              <span class="text-stone-300">·</span>
              <button
                type="button"
                class="tabular-nums transition-colors hover:text-stone-900"
                :class="collectionFilter === 'none' ? 'text-[#9c2b1f]' : counts.unorganized > 0 ? 'text-stone-600' : ''"
                @click="collectionFilter = collectionFilter === 'none' ? 'all' : 'none'"
              >{{ counts.unorganized }} 未归集</button>
            </p>
          </div>

          <button
            class="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-[#9c2b1f] px-3.5 text-sm text-stone-50 shadow-sm transition-colors hover:bg-[#86241a]"
            type="button"
            @click="openAddItem"
          >
            <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 5v14" />
              <path d="M5 12h14" />
            </svg>
            录入文献
          </button>
        </div>

        <div class="flex flex-wrap items-center gap-2 pb-3">
          <div class="relative min-w-[200px] flex-1">
            <n-input v-model:value="query" class="library-search" placeholder="检索题名、著者或标签">
              <template #prefix>
                <svg class="h-4 w-4 text-stone-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                  <path d="m21 21-4.34-4.34" />
                  <circle cx="11" cy="11" r="8" />
                </svg>
              </template>
            </n-input>
          </div>
          <n-select v-model:value="collectionFilter" class="w-36" size="small" :options="collectionOptions" />
          <n-select v-model:value="typeFilter" class="w-28" size="small" :options="typeOptions" />
          <n-select v-model:value="statusFilter" class="w-28" size="small" :options="statusOptions" />
          <n-select v-model:value="sortMode" class="w-28" size="small" :options="sortOptions" />
        </div>

        <!-- 批量操作条 -->
        <div v-if="someSelected" class="mb-3 flex flex-wrap items-center gap-3 rounded-md bg-stone-800 px-4 py-2 text-stone-50">
          <span class="text-[13px]">已选 {{ selectedIds.size }} 种</span>
          <div class="h-4 w-px bg-stone-600"></div>
          <button
            class="inline-flex items-center gap-1.5 rounded-sm px-2 py-1 text-xs transition-colors hover:bg-stone-700 disabled:opacity-50"
            type="button"
            :disabled="autoProcessing"
            @click="openAutoDialog"
          >
            <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m13 2-8 12h6l-2 8 8-12h-6l2-8Z" /></svg>
            开始自动处理
          </button>
          <button class="inline-flex items-center gap-1.5 rounded-sm px-2 py-1 text-xs transition-colors hover:bg-stone-700" type="button" @click="openMoveSelectedDialog">
            <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H10l2 2h6.5A2.5 2.5 0 0 1 21 9.5v8A2.5 2.5 0 0 1 18.5 20h-13A2.5 2.5 0 0 1 3 17.5Z" />
              <path d="M12 11v5" />
              <path d="m9.5 13.5 2.5 2.5 2.5-2.5" />
            </svg>
            归入集合
          </button>
          <button class="inline-flex items-center gap-1.5 rounded-sm px-2 py-1 text-xs text-rose-200 transition-colors hover:bg-rose-700/40" type="button" @click="openDeleteSelectedDialog">
            <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 6h18" />
              <path d="M8 6V4h8v2" />
              <path d="M19 6l-1 14H6L5 6" />
            </svg>
            删除
          </button>
          <button class="ml-auto text-xs text-stone-300 transition-colors hover:text-stone-50" type="button" @click="resetSelection">取消选择</button>
        </div>
      </div>
    </div>

    <!-- 文献列表 -->
    <div class="mx-auto max-w-[1080px] px-6 pb-12 lg:px-10">
      <div class="flex items-center gap-2 py-2 text-[12px] text-stone-500">
        <label class="inline-flex cursor-pointer items-center gap-2">
          <input class="h-3.5 w-3.5 accent-[#9c2b1f]" type="checkbox" :checked="allSelected" aria-label="全选" @change="toggleAll" />
          <span>{{ allSelected ? "取消全选" : "全选" }}</span>
        </label>
              </div>

      <div v-if="filteredItems.length === 0" class="border-t border-stone-200 py-20 text-center text-sm text-stone-500">
        {{ loading ? "正在读取资料库…" : "尚无文献" }}
      </div>

      <article
        v-for="item in pagedItems"
        :key="item.id"
        class="group relative flex cursor-pointer items-start gap-3 border-b border-stone-200/70 py-3 pl-3 pr-2 transition-colors hover:bg-stone-200/40"
        @click="openWorkbench(item.id)"
      >
        <label class="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center" @click.stop>
          <input class="h-3.5 w-3.5 accent-[#9c2b1f]" type="checkbox" :checked="selectedIds.has(item.id)" aria-label="选择文献" @change="toggleOne(item.id)" />
        </label>

        <MaterialFileIcon class="mt-0.5 h-4 w-4 shrink-0 text-stone-400" :type="item.type" />

        <div class="min-w-0 flex-1">
          <div class="flex items-baseline gap-2">
            <span class="truncate font-serif text-[15.5px] leading-snug text-stone-900 transition-colors group-hover:text-[#7a1f16]"><HighlightText :text="item.title" :keyword="query" /></span>
          </div>

          <div class="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12px] leading-5 text-stone-500">
            <span class="text-stone-700"><HighlightText v-if="item.author" :text="item.author" :keyword="query" /><template v-else>佚名</template></span>
            <span class="text-stone-300">·</span>
            <span>{{ item.dynasties?.length ? item.dynasties.join("、") : (item.date || "年代不详") }}</span>
            <template v-if="item.source">
              <span class="text-stone-300">·</span>
              <span class="truncate">{{ item.source }}</span>
            </template>
            <template v-if="collectionName(item.collectionId)">
              <span class="text-stone-300">·</span>
              <button class="inline-flex items-center gap-1 text-stone-400 transition-colors hover:text-stone-700" type="button" @click.stop="openCollection(item.collectionId)">
                <svg class="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M6 19h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-7l-2-2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2Z" />
                </svg>
                {{ collectionName(item.collectionId) }}
              </button>
            </template>
            <template v-else>
              <span class="text-stone-300">·</span>
              <span class="text-amber-700/70">未归集</span>
            </template>
          </div>
        </div>

        <!-- 右侧：状态徽标(校对是可选活动,不做成行动指令)；悬停露出行级操作 -->
        <div class="flex shrink-0 items-center gap-2 self-center">
          <span
            class="inline-flex items-center gap-1 text-[10.5px]"
            :class="itemPipelineState(item).text"
            :title="itemPipelineState(item).title"
          >
            <span class="h-1.5 w-1.5 rounded-full" :class="itemPipelineState(item).dot"></span>
            {{ itemPipelineState(item).label }}
          </span>
          <span class="flex items-center gap-0.5 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
            <button class="rounded-sm p-1.5 text-stone-400 transition-colors hover:bg-stone-200/70 hover:text-stone-700" type="button" title="归入集合" @click.stop="openMoveDialog(item.id)">
              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H10l2 2h6.5A2.5 2.5 0 0 1 21 9.5v8A2.5 2.5 0 0 1 18.5 20h-13A2.5 2.5 0 0 1 3 17.5Z" />
                <path d="M12 11v5" />
                <path d="m9.5 13.5 2.5 2.5 2.5-2.5" />
              </svg>
            </button>
            <button class="rounded-sm p-1.5 text-stone-400 transition-colors hover:bg-rose-50 hover:text-rose-700" type="button" title="删除" @click.stop="openDeleteDialog(item.id)">
              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3 6h18" />
                <path d="M8 6V4h8v2" />
                <path d="M19 6l-1 14H6L5 6" />
              </svg>
            </button>
          </span>
        </div>
      </article>

      <!-- 翻页:只有真的分页了才显示,单页时是废话 -->
      <div v-if="totalPages > 1" class="mt-4 flex items-center justify-between text-[12.5px] text-stone-500">
        <span class="tabular-nums">第 {{ pageRangeStart }}–{{ pageRangeEnd }} 种，共 {{ filteredItems.length }} 种</span>
        <div class="flex items-center gap-1">
          <button class="h-8 rounded-sm border border-stone-200 bg-white px-2.5 transition-colors hover:border-stone-300 disabled:cursor-not-allowed disabled:opacity-40" type="button" :disabled="currentPage <= 1" @click="goToPage(currentPage - 1)">上一页</button>
          <span class="px-2 tabular-nums">{{ currentPage }} / {{ totalPages }}</span>
          <button class="h-8 rounded-sm border border-stone-200 bg-white px-2.5 transition-colors hover:border-stone-300 disabled:cursor-not-allowed disabled:opacity-40" type="button" :disabled="currentPage >= totalPages" @click="goToPage(currentPage + 1)">下一页</button>
        </div>
      </div>
    </div>

    <!-- 归入集合对话框 -->
    <div v-if="moveDialogItems.length > 0" class="fixed inset-0 z-[60] grid place-items-center bg-stone-950/30 px-4" role="dialog" aria-modal="true" @click.self="closeMoveDialog">
      <div class="w-full max-w-lg rounded-md border border-stone-200 bg-[#fbfaf7] p-6 shadow-xl">
        <h2 class="font-serif text-xl text-stone-950">
          {{ moveDialogItems.length === 1 ? `将《${singleMoveDialogItem?.title ?? ''}》归入集合` : `将 ${moveDialogItems.length} 种文献归入集合` }}
        </h2>

        <div class="mt-5 grid max-h-[320px] gap-2 overflow-y-auto">
          <button
            v-for="collection in editableCollections"
            :key="collection.id"
            class="flex items-center justify-between rounded-md border px-4 py-3 text-left transition-colors"
            :class="moveDialogCurrentCollectionId === collection.id ? 'border-[#9c2b1f] bg-[#9c2b1f]/[0.06] text-stone-950' : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300 hover:bg-stone-50'"
            type="button"
            @click="applyMoveToCollection(collection.id)"
          >
            <span>
              <span class="block text-sm">{{ collection.name }}</span>
              <span class="block text-[11px] text-stone-500">{{ collection.count }} 种文献</span>
            </span>
            <span v-if="moveDialogCurrentCollectionId === collection.id" class="text-[11px] text-[#9c2b1f]">当前</span>
          </button>

          <button
            class="flex items-center justify-between rounded-md border border-dashed px-4 py-3 text-left transition-colors hover:border-amber-300 hover:bg-amber-50"
            :class="moveDialogCurrentCollectionId ? 'border-amber-200 bg-white text-amber-800' : 'border-[#9c2b1f] bg-[#9c2b1f]/[0.06] text-stone-950'"
            type="button"
            @click="applyMoveToCollection(null)"
          >
            <span>
              <span class="block text-sm">移出集合</span>
              <span class="block text-[11px] text-stone-500">保留该文献，但不归入任何集合</span>
            </span>
            <span v-if="moveDialogCurrentCollectionId === null" class="text-[11px] text-[#9c2b1f]">当前</span>
          </button>
        </div>

        <div class="mt-6 flex justify-end gap-2">
          <button class="inline-flex h-9 items-center rounded-md border border-stone-200 bg-white px-3 text-sm text-stone-700 transition-colors hover:bg-stone-50" type="button" @click="closeMoveDialog">取消</button>
        </div>
      </div>
    </div>

    <!-- 删除对话框 -->
    <!-- 自动处理确认:逐部勾选;未入库默认勾选,已入库勾上=重新处理 -->
    <div v-if="autoDialogOpen" class="fixed inset-0 z-[60] grid place-items-center bg-stone-950/30 px-4" role="dialog" aria-modal="true" @click.self="autoDialogOpen = false">
      <div class="w-full max-w-lg rounded-md border border-stone-200 bg-[#fbfaf7] p-6 shadow-xl">
        <div class="flex items-baseline justify-between">
          <h2 class="font-serif text-xl text-stone-950">开始自动处理</h2>
          <div class="flex items-center gap-1 text-[12px]">
            <button class="rounded px-1.5 py-0.5 text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-800" type="button" @click="selectAutoRows('all')">全选</button>
            <button class="rounded px-1.5 py-0.5 text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-800" type="button" @click="selectAutoRows('pending')">未入库</button>
            <button class="rounded px-1.5 py-0.5 text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-800" type="button" @click="selectAutoRows('ingested')">已入库</button>
          </div>
        </div>
        <ul class="mt-4 max-h-[45vh] divide-y divide-stone-200/70 overflow-y-auto rounded-md border border-stone-200 bg-white">
          <li v-for="row in autoPlan" :key="row.id" class="flex items-center gap-2.5 px-3 py-2">
            <input
              :id="`auto-${row.id}`"
              class="h-3.5 w-3.5 shrink-0 accent-[#9c2b1f]"
              type="checkbox"
              :checked="autoDialogChecked.has(row.id)"
              @change="toggleAutoRow(row.id)"
            />
            <label :for="`auto-${row.id}`" class="min-w-0 flex-1 cursor-pointer">
              <span class="block truncate font-serif text-[14px] text-stone-900">{{ row.title }}</span>
            </label>
            <span class="inline-flex shrink-0 items-center gap-1.5 text-[12px]" :class="row.state.text">
              <span class="h-1.5 w-1.5 rounded-full" :class="row.state.dot"></span>{{ row.ingested && autoDialogChecked.has(row.id) ? "重新处理" : row.state.label }}
            </span>
          </li>
        </ul>
        <div class="mt-5 flex items-center justify-end gap-2">
          <button class="inline-flex h-9 items-center rounded-md border border-stone-200 bg-white px-3 text-sm text-stone-700 transition-colors hover:bg-stone-50 disabled:opacity-50" type="button" :disabled="autoProcessing" @click="autoDialogOpen = false">取消</button>
          <button
            class="inline-flex h-9 items-center rounded-md bg-stone-800 px-3 text-sm text-stone-50 transition-colors hover:bg-stone-900 disabled:opacity-50"
            type="button"
            :disabled="autoProcessing || autoConfirmCount === 0"
            @click="confirmAutoProcess"
          >{{ autoProcessing ? "提交中…" : `开始处理 ${autoConfirmCount} 部` }}</button>
        </div>
      </div>
    </div>

    <div v-if="deleteDialogItems.length > 0" class="fixed inset-0 z-[60] grid place-items-center bg-stone-950/30 px-4" role="dialog" aria-modal="true" @click.self="closeDeleteDialog">
      <div class="w-full max-w-md rounded-md border border-stone-200 bg-[#fbfaf7] p-6 shadow-xl">
        <h2 class="font-serif text-xl text-stone-950">
          {{ deleteDialogItems.length === 1 ? `删除《${singleDeleteDialogItem?.title ?? ''}》？` : `删除选中的 ${deleteDialogItems.length} 种文献？` }}
        </h2>
        <p class="mt-3 text-sm leading-6 text-stone-500">将删除原件文件、识别与校对的文本，以及已生成的章节和检索索引；删除后在探索中将无法再检索到{{ deleteDialogItems.length === 1 ? "这份文献" : "这些文献" }}。</p>
        <p class="mt-2 text-sm text-rose-700">此操作不可逆。</p>
        <div class="mt-6 flex justify-end gap-2">
          <button class="inline-flex h-9 items-center rounded-md border border-stone-200 bg-white px-3 text-sm text-stone-700 transition-colors hover:bg-stone-50 disabled:opacity-50" type="button" :disabled="deleting" @click="closeDeleteDialog">取消</button>
          <button class="inline-flex h-9 items-center rounded-md bg-rose-700 px-3 text-sm text-white transition-colors hover:bg-rose-800 disabled:opacity-60" type="button" :disabled="deleting" @click="confirmDeleteItem">{{ deleting ? "删除中…" : "确认删除" }}</button>
        </div>
      </div>
    </div>

    <CreateItemDialog :open="createDialogOpen" :collections="collections" @close="closeCreateDialog" @submit="routeToUpload" />
  </div>
</template>

<style scoped>
.library-search :deep(.n-input) {
  --n-height: 34px !important;
  --n-border: 1px solid rgb(231 229 228) !important;
  --n-border-hover: 1px solid rgb(214 211 209) !important;
  --n-border-focus: 1px solid rgb(156 43 31) !important;
  --n-box-shadow-focus: 0 0 0 2px rgb(156 43 31 / 0.12) !important;
  --n-color: #fff !important;
  --n-border-radius: 6px !important;
}
</style>
