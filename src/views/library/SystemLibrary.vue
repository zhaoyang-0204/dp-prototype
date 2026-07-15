<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import type { SystemLibraryDocument } from "@ai4humanities/shared";
import { fetchSystemLibraryDocuments } from "../../api/library";
import { useSystemNotifications } from "../../composables/useSystemNotifications";
import { formatDate } from "../../lib/date";

const { notifyWarning } = useSystemNotifications();

const documents = ref<SystemLibraryDocument[]>([]);
const loading = ref(false);
const loadFailed = ref(false);

/** 与探索侧系统书架一致的四部排架次序；未知分类排在其后，无分类归入「未分类」。 */
const CATEGORY_ORDER = ["经部", "史部", "子部", "集部", "丛书部", "近现代研究", "其他"];

const categoryGroups = computed(() => {
  const groups = new Map<string, SystemLibraryDocument[]>();
  for (const doc of documents.value) {
    const key = doc.category || "未分类";
    const list = groups.get(key) ?? [];
    list.push(doc);
    groups.set(key, list);
  }
  const order = [...CATEGORY_ORDER, ...[...groups.keys()].filter((k) => !CATEGORY_ORDER.includes(k))];
  return order.filter((name) => groups.has(name)).map((name) => ({ name, docs: groups.get(name)! }));
});

async function loadDocuments() {
  loading.value = true;
  loadFailed.value = false;
  try {
    const result = await fetchSystemLibraryDocuments();
    documents.value = result.documents;
  } catch {
    loadFailed.value = true;
    notifyWarning("暂时无法读取系统资料库，请稍后重试。", { title: "读取失败" });
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  void loadDocuments();
});
</script>

<template>
  <div class="mx-auto max-w-[1280px] px-6 py-8 sm:px-8 lg:px-12 lg:py-10">
    <header class="mb-6 border-b border-stone-300/70 pb-5">
      <h1 class="font-serif text-[27px] leading-tight text-stone-950">系统资料库</h1>
      <p class="mt-2 text-[13px] text-stone-500">平台预置的公共馆藏，可在学术工坊·探索中检索。</p>
    </header>

    <section v-if="loading" class="rounded-md border border-stone-200 bg-white py-16 text-center text-sm text-stone-500">
      正在读取系统资料库...
    </section>

    <section v-else-if="loadFailed" class="rounded-md border border-stone-200 bg-white py-16 text-center">
      <p class="text-sm text-stone-500">暂时无法读取系统资料库。</p>
      <button
        class="mt-4 rounded border border-stone-300 px-4 py-1.5 text-[13px] text-stone-700 transition-colors hover:border-stone-400 hover:text-stone-950"
        type="button"
        @click="loadDocuments"
      >
        重新读取
      </button>
    </section>

    <section v-else-if="documents.length === 0" class="rounded-md border border-stone-200 bg-white py-16 text-center text-sm text-stone-500">
      系统资料库暂未收录文献。
    </section>

    <div v-else class="space-y-6">
      <section v-for="group in categoryGroups" :key="group.name" class="rounded-md border border-stone-200 bg-white px-6 py-5">
        <div class="flex items-baseline justify-between border-b border-stone-100 pb-3">
          <h2 class="font-serif text-[17px] text-stone-950">{{ group.name }}</h2>
          <span class="text-[11px] text-stone-500">{{ group.docs.length }} 种</span>
        </div>
        <ul class="divide-y divide-stone-100">
          <li v-for="doc in group.docs" :key="doc.id" class="flex items-baseline justify-between gap-4 py-3.5">
            <h3 class="min-w-0 truncate font-serif text-sm text-stone-900">{{ doc.title }}</h3>
            <span v-if="formatDate(doc.publishedAt)" class="shrink-0 text-[11px] text-stone-400">
              收录于 {{ formatDate(doc.publishedAt) }}
            </span>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>
