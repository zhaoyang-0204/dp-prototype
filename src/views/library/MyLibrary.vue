<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { NInput } from "naive-ui";
import { useRouter } from "vue-router";
import CollectionDialog from "../../components/library/CollectionDialog.vue";
import { useSystemNotifications } from "../../composables/useSystemNotifications";
import { useLibraryArchive } from "../../composables/useLibraryArchiveStore";
import { formatDate } from "../../lib/date";
import type { LibraryCollection } from "../../types/library";
import HighlightText from "../../components/common/HighlightText.vue";

const router = useRouter();
const { collections, ensureMineCollectionsLoaded, createCollection, updateCollection, deleteCollection } = useLibraryArchive();
const { notifySuccess, notifyWarning, notifyError } = useSystemNotifications();

const query = ref("");
const activeTag = ref<string | null>(null);
const loading = ref(false);
const dialogOpen = ref(false);
const dialogSubmitting = ref(false);
const deleting = ref(false);
const editingCollection = ref<LibraryCollection | null>(null);
const deleteTarget = ref<LibraryCollection | null>(null);

const personalCollections = computed(() => collections.value.filter((item) => item.scope === "mine"));

const tags = computed(() => Array.from(new Set(personalCollections.value.flatMap((item) => item.tags))));

const filteredCollections = computed(() => {
  const q = query.value.trim();

  return personalCollections.value.filter((item) => {
    const matchesQuery = !q || item.name.includes(q) || item.description.includes(q) || item.tags.some((tag) => tag.includes(q));
    const matchesTag = !activeTag.value || item.tags.includes(activeTag.value);
    return matchesQuery && matchesTag;
  });
});

function openCreateDialog() {
  editingCollection.value = null;
  dialogOpen.value = true;
}

function openEditDialog(collection: LibraryCollection) {
  editingCollection.value = collection;
  dialogOpen.value = true;
}

function openCollection(collectionId: string) {
  void router.push({
    name: "library-collection-detail",
    params: { collectionId }
  });
}

async function loadCollections() {
  loading.value = true;
  try {
    await ensureMineCollectionsLoaded();
  } catch {
    notifyWarning("暂时无法读取资料库，请稍后重试。", { title: "读取失败" });
  } finally {
    loading.value = false;
  }
}

async function submitCollection(payload: { name: string; description: string; tags: string[]; visibility: LibraryCollection["visibility"] }) {
  dialogSubmitting.value = true;
  try {
    if (editingCollection.value) {
      await updateCollection(editingCollection.value.id, payload);
      notifySuccess("集合信息已保存。", { title: "集合已更新" });
    } else {
      const result = await createCollection(payload);
      notifySuccess(`《${result.collection.name}》已创建。`, { title: "集合创建成功" });
    }
    dialogOpen.value = false;
    editingCollection.value = null;
  } catch {
    notifyError(editingCollection.value ? "更新集合失败，请稍后重试。" : "创建集合失败，请稍后重试。", {
      title: editingCollection.value ? "更新失败" : "创建失败"
    });
  } finally {
    dialogSubmitting.value = false;
  }
}

async function confirmDelete() {
  if (!deleteTarget.value || deleting.value) {
    return;
  }

  const target = deleteTarget.value;
  deleting.value = true;

  try {
    await deleteCollection(target.id);
    deleteTarget.value = null;
    notifySuccess(`集合「${target.name}」已删除。`, { title: "已删除" });
  } catch {
    notifyError("删除集合失败，请稍后重试。", { title: "删除失败" });
  } finally {
    deleting.value = false;
  }
}

onMounted(() => {
  void loadCollections();
});
</script>

<template>
  <div class="mx-auto max-w-[1280px] px-6 py-8 sm:px-8 lg:px-12 lg:py-10">
    <header class="mb-6 border-b border-stone-300/70 pb-5">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 class="font-serif text-[27px] leading-tight text-stone-950">资料集合</h1>
          <p class="mt-2 text-[13px] text-stone-500">按专题、课题或史料门类组织你的文献<span class="text-stone-400"> · 共 {{ personalCollections.length }} 个集合</span></p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button class="inline-flex h-9 items-center gap-1.5 rounded-md bg-stone-800 px-3.5 text-sm text-stone-50 transition-colors hover:bg-stone-900" type="button" @click="openCreateDialog">
            <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 5v14" />
              <path d="M5 12h14" />
            </svg>
            新建集合
          </button>
        </div>
      </div>
    </header>
    <div class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
      <div class="relative w-full max-w-md">
        <n-input
            v-model:value="query"
            class="library-search"
            placeholder="检索集合名称、说明或标签"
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
    </div>

    <div class="mb-8 flex flex-wrap gap-2">
      <button
        class="rounded-sm border px-2.5 py-1 text-xs transition-colors"
        :class="activeTag === null ? 'border-stone-800 bg-stone-800 text-stone-50' : 'border-stone-200 bg-white text-stone-500 hover:border-stone-300'"
        type="button"
        @click="activeTag = null"
      >
        全部标签
      </button>
      <button
        v-for="tag in tags"
        :key="tag"
        class="rounded-sm border px-2.5 py-1 text-xs transition-colors"
        :class="activeTag === tag ? 'border-stone-800 bg-stone-800 text-stone-50' : 'border-stone-200 bg-white text-stone-500 hover:border-stone-300'"
        type="button"
        @click="activeTag = activeTag === tag ? null : tag"
      >
        {{ tag }}
      </button>
    </div>

    <section class="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
      <article
        v-for="collection in filteredCollections"
        :key="collection.id"
        class="group rounded-md border border-stone-200 bg-white p-6 transition-colors hover:border-stone-400"
      >
        <div class="mb-4 flex items-start justify-between">
          <div class="grid h-9 w-9 place-items-center rounded-sm border border-stone-200 bg-stone-100 text-stone-600">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5z" />
              <path d="M14 2v6h6" />
              <path d="M8 13h8" />
              <path d="M8 17h5" />
            </svg>
          </div>

          <div class="-mr-1.5 -mt-1 flex items-center gap-0.5">
            <button class="rounded-sm p-1.5 text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-800" type="button" title="编辑集合" @click="openEditDialog(collection)">
              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4Z" />
              </svg>
            </button>
            <button class="rounded-sm p-1.5 text-stone-500 transition-colors hover:bg-rose-50 hover:text-rose-700" type="button" title="删除集合" @click="deleteTarget = collection">
              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3 6h18" />
                <path d="M8 6V4h8v2" />
                <path d="M19 6l-1 14H6L5 6" />
              </svg>
            </button>
          </div>
        </div>

        <button class="w-full text-left" type="button" @click="openCollection(collection.id)">
          <h2 class="font-serif text-[17px] text-stone-900 transition-colors group-hover:text-stone-950"><HighlightText :text="collection.name" :keyword="query" /></h2>
          <p class="library-card-description mb-5 mt-2 min-h-[40px] text-[13px] leading-relaxed text-stone-500">
            <HighlightText v-if="collection.description" :text="collection.description" :keyword="query" /><template v-else>（暂无描述）</template>
          </p>

          <div class="mb-3 flex flex-wrap items-center gap-1.5 text-[11px] text-stone-500">
            <span class="tabular-nums">{{ collection.count }} 种文献</span>
            <span class="opacity-50">·</span>
            <span class="tabular-nums">更新于 {{ formatDate(collection.updatedAt) }}</span>
          </div>

          <div class="flex flex-wrap gap-1.5 border-t border-stone-100 pt-3">
            <span v-if="collection.tags.length === 0" class="rounded-sm border border-stone-200 bg-stone-50 px-1.5 py-0.5 text-[11px] text-stone-400">无标签</span>
            <span v-for="tag in collection.tags.slice(0, 4)" :key="tag" class="rounded-sm border border-stone-200 bg-stone-50 px-1.5 py-0.5 text-[11px] text-stone-600">
              <HighlightText :text="tag" :keyword="query" />
            </span>
          </div>
        </button>
      </article>

      <div v-if="filteredCollections.length === 0" class="col-span-full py-20 text-center text-sm text-stone-500">
        {{ loading ? "正在读取资料库..." : "未找到匹配的集合" }}
      </div>
    </section>

    <CollectionDialog v-model:open="dialogOpen" :initial="editingCollection" scope="mine" :submitting="dialogSubmitting" @submit="submitCollection" />

    <div v-if="deleteTarget" class="fixed inset-0 z-50 grid place-items-center bg-stone-950/30 px-4" role="dialog" aria-modal="true" @click.self="deleteTarget = null">
      <div class="w-full max-w-md rounded-md border border-stone-200 bg-[#fbfaf7] p-6 shadow-xl">
        <h2 class="font-serif text-xl leading-tight text-stone-950">删除集合「{{ deleteTarget.name }}」？</h2>
        <p class="mt-3 text-sm leading-6 text-stone-500">该集合当前收录 {{ deleteTarget.count }} 种文献。删除集合会<span class="text-rose-700">连同集合内的文献一并删除</span>；若只想清空分类，请先把文献移到其他集合。</p>
        <p class="mt-2 text-sm text-rose-700">此操作不可逆。</p>

        <div class="mt-6 flex justify-end gap-2">
          <button class="h-9 rounded-md border border-stone-200 bg-white px-3 text-sm text-stone-700 transition-colors hover:bg-stone-50 disabled:opacity-50" type="button" :disabled="deleting" @click="deleteTarget = null">
            取消
          </button>
          <button class="h-9 rounded-md bg-rose-700 px-3 text-sm text-stone-50 transition-colors hover:bg-rose-800 disabled:opacity-60" type="button" :disabled="deleting" @click="confirmDelete">
            {{ deleting ? "删除中…" : "确认删除" }}
          </button>
        </div>
      </div>
    </div>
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

.library-card-description {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}
</style>
