<script setup lang="ts">
import { computed, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import MaterialFileIcon from "../../components/library/material/MaterialFileIcon.vue";
import { statusLabel, typeLabel } from "../../constants/library";
import { useLibraryArchive } from "../../composables/useLibraryArchiveStore";
import { useSystemNotifications } from "../../composables/useSystemNotifications";
import type { LibraryItemStatus } from "../../types/library";

const route = useRoute();
const router = useRouter();
const { collections, items, itemsLoading, ensureMineCollectionsLoaded } = useLibraryArchive();
const { notifyWarning } = useSystemNotifications();

const quickMeta = computed(() => {
  switch (route.query.quick) {
    default:
      return {
        title: "最近入藏",
        hint: "最近录入的文献。",
        items: [...items.value].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        empty: "暂无文献"
      };
  }
});

function collectionName(collectionId: string | null) {
  if (!collectionId) {
    return "";
  }

  return collections.value.find((item) => item.id === collectionId)?.name ?? "";
}

function statusClass(status: LibraryItemStatus) {
  if (status === "ready") return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (status === "processing") return "border-sky-200 bg-sky-50 text-sky-700";
  if (status === "pending_review") return "border-amber-200 bg-amber-50 text-amber-700";
  if (status === "failed") return "border-rose-200 bg-rose-50 text-rose-700";
  if (status === "uploaded") return "border-violet-200 bg-violet-50 text-violet-700";
  return "border-stone-200 bg-stone-50 text-stone-600";
}

function openItem(itemId: string) {
  void router.push({ name: "library-material", params: { itemId } });
}

function goCreateItem() {
  void router.push({ name: "library-all-items", query: { create: "1" } });
}

async function loadLibraryArchive() {
  try {
    await ensureMineCollectionsLoaded();
  } catch {
    notifyWarning("暂时无法读取资料库，请稍后重试。", { title: "读取失败" });
  }
}

onMounted(() => {
  void loadLibraryArchive();
});
</script>

<template>
  <div class="mx-auto max-w-[1180px] px-6 py-8 sm:px-8 lg:px-12 lg:py-10">
    <header class="mb-6 border-b border-stone-300/70 pb-5">
      <h1 class="font-serif text-[27px] leading-tight text-stone-950">{{ quickMeta.title }}</h1>
      <p class="mt-2 text-[13px] text-stone-500">{{ quickMeta.hint }}<span class="text-stone-400"> · 共 {{ quickMeta.items.length }} 种</span></p>
    </header>

    <div v-if="quickMeta.items.length === 0" class="py-16 text-center">
      <p class="text-sm text-stone-500">{{ itemsLoading ? "正在读取资料库…" : quickMeta.empty }}</p>
      <template v-if="!itemsLoading && items.length === 0">
        <p class="mt-2 text-[13px] text-stone-400">上传扫描件或文档，系统会自动识别出文字，供校对与检索。</p>
        <button
          class="mt-5 inline-flex h-9 items-center gap-1.5 rounded-md bg-[#9c2b1f] px-3.5 text-sm text-stone-50 shadow-sm transition-colors hover:bg-[#86241a]"
          type="button"
          @click="goCreateItem"
        >
          <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 5v14" />
            <path d="M5 12h14" />
          </svg>
          录入文献
        </button>
      </template>
    </div>

    <section v-else>
      <article
        v-for="item in quickMeta.items"
        :key="item.id"
        class="group flex items-start gap-3 border-t border-stone-200/80 py-3.5 transition-colors last:border-b hover:bg-stone-100/50"
      >
        <MaterialFileIcon class="mt-0.5 h-4 w-4 shrink-0 text-stone-400" :type="item.type" />

        <div class="min-w-0 flex-1">
          <div class="flex items-baseline gap-2">
            <button class="min-w-0 text-left" type="button" @click="openItem(item.id)">
              <span class="font-serif text-[16px] leading-snug text-stone-900 transition-colors group-hover:text-stone-950">{{ item.title }}</span>
            </button>
            <span v-if="item.status !== 'ready'" class="shrink-0 translate-y-0.5 rounded-sm border px-1.5 py-px text-[11px]" :class="statusClass(item.status)">{{ statusLabel[item.status] }}</span>
            <span
              v-if="item.retrievable"
              class="inline-flex shrink-0 translate-y-0.5 items-center gap-1 text-[10.5px] text-emerald-700/90"
              title="已建立检索索引，可在探索中搜到"
            >
              <span class="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
              已入库
            </span>
          </div>

          <div class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12.5px] leading-5 text-stone-500">
            <span class="text-stone-700">{{ item.author || "佚名" }}</span>
            <span class="text-stone-300">·</span>
            <span>{{ item.date || "年代不详" }}</span>
            <template v-if="item.source">
              <span class="text-stone-300">·</span>
              <span class="truncate">{{ item.source }}</span>
            </template>
            <span class="text-stone-300">·</span>
            <span class="text-stone-400">{{ typeLabel[item.type] }}</span>
          </div>

          <div class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-stone-400">
            <span v-if="collectionName(item.collectionId)" class="inline-flex items-center gap-1">
              <svg class="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                <path d="M6 19h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-7l-2-2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2Z" />
              </svg>
              {{ collectionName(item.collectionId) }}
            </span>
            <template v-if="item.tags.length > 0">
              <span v-if="collectionName(item.collectionId)" class="text-stone-300">·</span>
              <span v-for="tag in item.tags.slice(0, 4)" :key="tag" class="text-stone-500">#{{ tag }}</span>
            </template>
          </div>
        </div>
      </article>
    </section>
  </div>
</template>
