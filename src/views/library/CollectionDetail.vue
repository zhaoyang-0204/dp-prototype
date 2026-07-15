<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { NInput } from "naive-ui";
import { useRoute, useRouter } from "vue-router";
import CollectionDialog from "../../components/library/CollectionDialog.vue";
import ImportItemsDialog from "../../components/library/ImportItemsDialog.vue";
import MaterialFileIcon from "../../components/library/material/MaterialFileIcon.vue";
import ShareCollectionDialog from "../../components/library/ShareCollectionDialog.vue";
import { useSystemNotifications } from "../../composables/useSystemNotifications";
import { useConfirm } from "../../composables/useConfirm";
import { fetchCollectionItems } from "../../api/library";
import { itemPipelineState, statusLabel, typeLabel } from "../../constants/library";
import { useLibraryArchive, useItemsAutoRefresh } from "../../composables/useLibraryArchiveStore";
import type { LibraryCollection, LibraryItem, LibraryItemStatus, LibraryItemType } from "../../types/library";
import HighlightText from "../../components/common/HighlightText.vue";

const route = useRoute();
const router = useRouter();
const { collections, items, ensureMineCollectionsLoaded, loadCollections, updateCollection, deleteCollection, moveItemsToCollection, deleteItems } = useLibraryArchive();
useItemsAutoRefresh();
const { notifySuccess, notifyWarning, notifyError } = useSystemNotifications();
const confirm = useConfirm();

const query = ref("");
const typeFilter = ref<LibraryItemType | "all">("all");
const statusFilter = ref<LibraryItemStatus | "all">("all");
const tagFilter = ref<string>("all");
const sortMode = ref<"updated" | "title">("updated");
const loading = ref(false);
const dialogOpen = ref(false);
const importDialogOpen = ref(false);
const dialogSubmitting = ref(false);
const deleteDialogOpen = ref(false);
const shareDialogOpen = ref(false);

const collectionId = computed(() => {
  const value = route.params.collectionId;
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
});

const collection = computed(() => collections.value.find((item) => item.id === collectionId.value) ?? null);

// 别人共享给我的集合:条目不在本人 items 里,走只读端点现取。
const externalItems = ref<LibraryItem[]>([]);
const collectionItems = computed(() =>
  collection.value && collection.value.scope !== "mine"
    ? externalItems.value
    : items.value.filter((item) => item.collectionId === collectionId.value)
);
const importableItems = computed(() => items.value.filter((item) => item.collectionId !== collectionId.value));

const availableTags = computed(() => Array.from(new Set(collectionItems.value.flatMap((item) => item.tags))));

const filteredItems = computed(() => {
  const q = query.value.trim();

  return [...collectionItems.value]
    .filter((item) => !q || item.title.includes(q) || item.tags.some((tag) => tag.includes(q)) || (item.author ?? "").includes(q))
    .filter((item) => typeFilter.value === "all" || item.type === typeFilter.value)
    .filter(
      (item) =>
        statusFilter.value === "all" ||
        item.status === statusFilter.value ||
        (statusFilter.value === "ready" && item.status === "pending_review")
    )
    .filter((item) => tagFilter.value === "all" || item.tags.includes(tagFilter.value))
    .sort((left, right) => {
      if (sortMode.value === "title") {
        return left.title.localeCompare(right.title);
      }

      return right.updatedAt.localeCompare(left.updatedAt);
    });
});

function itemTypeLabel(type: LibraryItemType) {
  return typeLabel[type];
}

function openItem(itemId: string) {
  void router.push({ name: "library-material", params: { itemId } });
}

function openUpload() {
  if (!collection.value) return;
  void router.push({ name: "library-material", query: { collectionId: collection.value.id } });
}

async function removeItemFromCollection(item: LibraryItem) {
  try {
    await moveItemsToCollection([item.id], null);
    notifySuccess(`《${item.title}》已移出本集合，可在「全部文献」中找到。`, { title: "已移出" });
  } catch {
    notifyError("移出失败，请稍后重试。", { title: "移出失败" });
  }
}

async function deleteItemFromCollection(item: LibraryItem) {
  const ok = await confirm({
    title: `删除《${item.title}》？`,
    content: "将删除原件文件、识别与校对的文本，以及已生成的章节和检索索引。此操作不可逆。",
    danger: true
  });
  if (!ok) return;
  try {
    await deleteItems([item.id]);
    notifySuccess(`《${item.title}》已删除。`, { title: "已删除" });
  } catch {
    notifyError("删除失败，请稍后重试。", { title: "删除失败" });
  }
}


function backRouteName(scope: LibraryCollection["scope"] | undefined) {
  if (scope === "shared") {
    return "library-shared";
  }

  if (scope === "system") {
    return "library-system";
  }

  return "library-my";
}

function goBack() {
  void router.push({ name: backRouteName(collection.value?.scope) });
}

function openImportDialog() {
  importDialogOpen.value = true;
}

async function handleImportItems(itemIds: string[]) {
  if (!collection.value || itemIds.length === 0) {
    return;
  }

  try {
    await moveItemsToCollection(itemIds, collection.value.id);
    importDialogOpen.value = false;
    notifySuccess(`已将 ${itemIds.length} 种文献移入“${collection.value.name}”。`, { title: "移入完成" });
  } catch {
    notifyError("移入失败，请稍后重试。", { title: "移入失败" });
  }
}

async function loadCollectionContext() {
  const requestedId = collectionId.value;
  loading.value = true;
  externalItems.value = [];
  try {
    await ensureMineCollectionsLoaded();
    // 不是我的集合(直达链接/共享列表进来的),补拉共享范围。
    if (!collections.value.some((c) => c.id === requestedId)) {
      await loadCollections("shared").catch(() => undefined);
    }
    // 只有共享集合走只读条目端点(owner 或受让人可读);快速切换集合时,
    // 迟到的响应不许覆盖新集合的列表。
    if (collection.value?.scope === "shared" && collection.value.id === requestedId) {
      const result = await fetchCollectionItems(requestedId);
      if (collectionId.value === requestedId) {
        externalItems.value = result.items;
      }
    }
  } catch {
    notifyWarning("暂时无法读取资料库，请稍后重试。", { title: "读取失败" });
  } finally {
    if (collectionId.value === requestedId) {
      loading.value = false;
    }
  }
}

async function submitCollection(payload: { name: string; description: string; tags: string[]; visibility: LibraryCollection["visibility"] }) {
  if (!collection.value) {
    return;
  }

  dialogSubmitting.value = true;
  try {
    await updateCollection(collection.value.id, payload);
    notifySuccess("集合信息已保存。", { title: "集合已更新" });
    dialogOpen.value = false;
  } catch {
    notifyError("更新集合失败，请稍后重试。", { title: "更新失败" });
  } finally {
    dialogSubmitting.value = false;
  }
}

const deleting = ref(false);

async function confirmDeleteCollection() {
  if (!collection.value || deleting.value) {
    return;
  }

  const routeName = backRouteName(collection.value.scope);
  deleting.value = true;

  try {
    await deleteCollection(collection.value.id);
    deleteDialogOpen.value = false;
    notifySuccess("集合及其中的文献已删除。", { title: "已删除" });
    void router.push({ name: routeName });
  } catch {
    notifyError("删除集合失败，请稍后重试。", { title: "删除失败" });
  } finally {
    deleting.value = false;
  }
}

watch(collectionId, () => {
  query.value = "";
  typeFilter.value = "all";
  statusFilter.value = "all";
  tagFilter.value = "all";
  sortMode.value = "updated";
  void loadCollectionContext();
});

onMounted(() => {
  void loadCollectionContext();
});
</script>

<template>
  <div class="mx-auto max-w-[1280px] px-6 py-8 sm:px-8 lg:px-12 lg:py-10">
    <button class="mb-6 inline-flex items-center gap-1.5 text-xs text-stone-500 transition-colors hover:text-stone-900" type="button" @click="goBack">
      <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
        <path d="m15 18-6-6 6-6" />
        <path d="M9 12h12" />
      </svg>
      返回集合列表
    </button>
    <section v-if="loading" class="rounded-md border border-stone-200 bg-white px-6 py-16 text-center text-sm text-stone-500">
      正在读取集合内容...
    </section>

    <template v-else-if="collection">
      <header class="mb-6 border-b border-stone-300/70 pb-6">
        <div class="flex flex-col gap-6 xl:flex-row xl:items-start xl:justify-between">
          <div class="min-w-0 flex-1">
            <h1 class="font-serif text-[29px] leading-tight text-stone-950">{{ collection.name }}</h1>
            <p v-if="collection.description" class="mt-3 max-w-3xl text-sm leading-7 text-stone-500">{{ collection.description }}</p>

            <div class="mt-3 flex flex-wrap items-center gap-2 text-[12px] text-stone-500">
              <span class="tabular-nums">收录 {{ collectionItems.length }} 种文献</span>
            </div>

            <div class="mt-4 flex flex-wrap gap-1.5">
              <span v-if="collection.tags.length === 0" class="rounded-sm border border-stone-200 bg-stone-50 px-2 py-0.5 text-[11px] text-stone-500">无标签</span>
              <span v-for="tag in collection.tags" :key="tag" class="rounded-sm border border-stone-200 bg-stone-50 px-2 py-0.5 text-[11px] text-stone-600">
                {{ tag }}
              </span>
            </div>
          </div>

          <div class="flex shrink-0 flex-wrap items-center gap-2" v-if="collection.scope === 'mine'">
            <button class="inline-flex h-9 items-center gap-1.5 rounded-md border border-stone-200 bg-white px-3 text-sm text-stone-700 transition-colors hover:border-stone-300 hover:bg-stone-50" type="button" @click="dialogOpen = true">
              <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4Z" />
              </svg>
              编辑集合
            </button>
            <button class="inline-flex h-9 items-center gap-1.5 rounded-md border border-stone-200 bg-white px-3 text-sm text-stone-700 transition-colors hover:border-stone-300 hover:bg-stone-50" type="button" @click="shareDialogOpen = true">
              <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="18" cy="5" r="3" />
                <circle cx="6" cy="12" r="3" />
                <circle cx="18" cy="19" r="3" />
                <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
              </svg>
              共享
            </button>
            <button class="inline-flex h-9 items-center gap-1.5 rounded-md border border-stone-200 bg-white px-3 text-sm text-stone-700 transition-colors hover:border-stone-300 hover:bg-stone-50" type="button" @click="openImportDialog">
              <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H10l2 2h6.5A2.5 2.5 0 0 1 21 9.5v8A2.5 2.5 0 0 1 18.5 20h-13A2.5 2.5 0 0 1 3 17.5Z" />
                <path d="M12 11v5" />
                <path d="m9.5 13.5 2.5 2.5 2.5-2.5" />
              </svg>
              从库中移入
            </button>
            <button class="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#9c2b1f] px-3 text-sm text-stone-50 shadow-sm transition-colors hover:bg-[#86241a]" type="button" @click="openUpload">
              <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 5v14" />
                <path d="M5 12h14" />
              </svg>
              上传文献
            </button>
            <button class="inline-flex h-9 items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-3 text-sm text-rose-700 transition-colors hover:border-rose-300 hover:bg-rose-100" type="button" @click="deleteDialogOpen = true">
              <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3 6h18" />
                <path d="M8 6V4h8v2" />
                <path d="M19 6l-1 14H6L5 6" />
                <path d="M10 11v6" />
                <path d="M14 11v6" />
              </svg>
              删除集合
            </button>
          </div>
        </div>
      </header>

      <div class="mb-6 flex flex-col gap-3 xl:flex-row xl:items-center">
        <div class="relative w-full max-w-md">
          <n-input
                v-model:value="query"
                class="library-search"
                placeholder="在此集合内检索题名、著者或标签"
                >
                <template #prefix>
                    <svg
                    class="h-4 w-4 text-stone-400"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.7"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    >
                    <path d="m21 21-4.34-4.34" />
                    <circle cx="11" cy="11" r="8" />
                    </svg>
                </template>
                </n-input>
        </div>

        <div class="flex flex-1 flex-wrap gap-2 xl:justify-end">
          <select v-model="typeFilter" class="h-9 min-w-[124px] rounded-md border border-stone-200 bg-white px-3 text-sm text-stone-800 outline-none transition-colors focus:border-stone-500 focus:ring-2 focus:ring-stone-200">
            <option value="all">全部类型</option>
            <option v-for="item in Object.keys(typeLabel)" :key="item" :value="item">{{ itemTypeLabel(item as LibraryItemType) }}</option>
          </select>

          <select v-model="statusFilter" class="h-9 min-w-[124px] rounded-md border border-stone-200 bg-white px-3 text-sm text-stone-800 outline-none transition-colors focus:border-stone-500 focus:ring-2 focus:ring-stone-200">
            <option value="all">全部状态</option>
            <option v-for="item in Object.keys(statusLabel).filter((v) => v !== 'pending_review')" :key="item" :value="item">{{ statusLabel[item as LibraryItemStatus] }}</option>
          </select>

          <select v-model="tagFilter" class="h-9 min-w-[124px] rounded-md border border-stone-200 bg-white px-3 text-sm text-stone-800 outline-none transition-colors focus:border-stone-500 focus:ring-2 focus:ring-stone-200">
            <option value="all">全部标签</option>
            <option v-for="tag in availableTags" :key="tag" :value="tag">{{ tag }}</option>
          </select>

          <select v-model="sortMode" class="h-9 min-w-[132px] rounded-md border border-stone-200 bg-white px-3 text-sm text-stone-800 outline-none transition-colors focus:border-stone-500 focus:ring-2 focus:ring-stone-200">
            <option value="updated">按更新时间</option>
            <option value="title">按题名</option>
          </select>
        </div>
      </div>

      <section class="border-t border-stone-300/70">
        <article
          v-for="item in filteredItems"
          :key="item.id"
          class="group flex items-start gap-3 border-b border-stone-200/80 py-3.5 transition-colors hover:bg-stone-100/50"
        >
          <MaterialFileIcon class="mt-0.5 h-4 w-4 shrink-0 text-stone-400" :type="item.type" />

          <div class="min-w-0 flex-1">
            <div class="flex items-baseline gap-2">
              <!-- 共享集合的条目属于对方的库,工作台打不开,标题不做链接;
                   共享内容的阅读与检索在 学术工坊·探索 里。 -->
              <button v-if="collection.scope === 'mine'" class="min-w-0 text-left" type="button" @click="openItem(item.id)">
                <span class="font-serif text-[16px] leading-snug text-stone-900 transition-colors group-hover:text-stone-950"><HighlightText :text="item.title" :keyword="query" /></span>
              </button>
              <span v-else class="min-w-0 truncate font-serif text-[16px] leading-snug text-stone-900"><HighlightText :text="item.title" :keyword="query" /></span>
              <span
                class="inline-flex shrink-0 translate-y-0.5 items-center gap-1 text-[10.5px]"
                :class="itemPipelineState(item).text"
                :title="itemPipelineState(item).title"
              >
                <span class="h-1.5 w-1.5 rounded-full" :class="itemPipelineState(item).dot"></span>
                {{ itemPipelineState(item).label }}
              </span>
            </div>

            <div class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12.5px] leading-5 text-stone-500">
              <span class="text-stone-700"><HighlightText v-if="item.author" :text="item.author" :keyword="query" /><template v-else>佚名</template></span>
              <span class="text-stone-300">·</span>
              <span>{{ item.date || "年代不详" }}</span>
              <template v-if="item.source">
                <span class="text-stone-300">·</span>
                <span class="truncate">{{ item.source }}</span>
              </template>
              <span class="text-stone-300">·</span>
              <span class="text-stone-400">{{ itemTypeLabel(item.type) }}</span>
            </div>

            <div v-if="item.tags.length > 0" class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-stone-400">
              <span v-for="tag in item.tags.slice(0, 4)" :key="tag" class="text-stone-500">#<HighlightText :text="tag" :keyword="query" /></span>
            </div>
          </div>

          <span v-if="collection.scope === 'mine'" class="flex shrink-0 items-center gap-0.5 self-center opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
            <button class="rounded-sm p-1.5 text-stone-400 transition-colors hover:bg-stone-200/70 hover:text-stone-700" type="button" title="移出集合" @click="removeItemFromCollection(item)">
              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H10l2 2h6.5A2.5 2.5 0 0 1 21 9.5v8A2.5 2.5 0 0 1 18.5 20h-13A2.5 2.5 0 0 1 3 17.5Z" />
                <path d="M12 16v-5" />
                <path d="m9.5 13.5 2.5-2.5 2.5 2.5" />
              </svg>
            </button>
            <button class="rounded-sm p-1.5 text-stone-400 transition-colors hover:bg-rose-50 hover:text-rose-700" type="button" title="删除" @click="deleteItemFromCollection(item)">
              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3 6h18" />
                <path d="M8 6V4h8v2" />
                <path d="M19 6l-1 14H6L5 6" />
              </svg>
            </button>
          </span>
        </article>

        <div v-if="filteredItems.length === 0" class="border-b border-stone-200/80 py-20 text-center text-sm text-stone-500">
          {{ loading ? "正在读取集合内容…" : "当前条件下未找到文献" }}
        </div>
      </section>

      <CollectionDialog v-model:open="dialogOpen" :initial="collection" :scope="collection.scope" :submitting="dialogSubmitting" @submit="submitCollection" />
      <ShareCollectionDialog
        v-model:open="shareDialogOpen"
        :collection-id="collection.id"
        :collection-name="collection.name"
      />
      <ImportItemsDialog
        v-model:open="importDialogOpen"
        :items="importableItems"
        :target-collection-name="collection.name"
        @submit="handleImportItems"
      />

      <div v-if="deleteDialogOpen" class="fixed inset-0 z-50 grid place-items-center bg-stone-950/30 px-4" role="dialog" aria-modal="true" @click.self="deleteDialogOpen = false">
        <div class="w-full max-w-md rounded-md border border-stone-200 bg-[#fbfaf7] p-6 shadow-xl">
          <h2 class="font-serif text-xl leading-tight text-stone-950">删除集合「{{ collection.name }}」？</h2>
          <p class="mt-3 text-sm leading-6 text-stone-500">该集合当前收录 {{ collectionItems.length }} 种文献。删除集合会<span class="text-rose-700">连同集合内的文献一并删除</span>；若只想清空分类，请先把文献移到其他集合。</p>
          <p class="mt-2 text-sm text-rose-700">此操作不可逆。</p>

          <div class="mt-6 flex justify-end gap-2">
            <button class="h-9 rounded-md border border-stone-200 bg-white px-3 text-sm text-stone-700 transition-colors hover:bg-stone-50 disabled:opacity-50" type="button" :disabled="deleting" @click="deleteDialogOpen = false">
              取消
            </button>
            <button class="h-9 rounded-md bg-rose-700 px-3 text-sm text-stone-50 transition-colors hover:bg-rose-800 disabled:opacity-60" type="button" :disabled="deleting" @click="confirmDeleteCollection">
              {{ deleting ? "删除中…" : "确认删除" }}
            </button>
          </div>
        </div>
      </div>
    </template>

    <section v-else class="rounded-md border border-stone-200 bg-white px-6 py-16 text-center">
      <h1 class="font-serif text-2xl text-stone-950">未找到该集合</h1>
      <p class="mt-3 text-sm leading-6 text-stone-500">该集合可能已被删除，或当前账号没有访问权限。</p>
      <button class="mt-6 inline-flex h-9 items-center justify-center rounded-md border border-stone-200 bg-white px-4 text-sm text-stone-700 transition-colors hover:bg-stone-50" type="button" @click="goBack">
        返回资料库
      </button>
    </section>
  </div>
</template>

<style scoped>
.library-search :deep(.n-input) {
  --n-height: 36px !important;
  --n-border: 1px solid rgb(231 229 228) !important;
  --n-border-hover: 1px solid rgb(214 211 209) !important;
  --n-border-focus: 1px solid rgb(120 113 108) !important;
  --n-box-shadow-focus: 0 0 0 2px rgb(231 229 228 / 0.8) !important;
  --n-color: #fff !important;
  --n-border-radius: 6px !important;
  padding-left: 28px;
}
</style>
