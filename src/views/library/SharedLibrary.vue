<script setup lang="ts">
import { computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useLibraryArchive } from "../../composables/useLibraryArchiveStore";
import { useSystemNotifications } from "../../composables/useSystemNotifications";
import { formatDate } from "../../lib/date";

const router = useRouter();
const { collections, collectionsLoading, loadCollections } = useLibraryArchive();
const { notifyWarning } = useSystemNotifications();

const sharedCollections = computed(() => collections.value.filter((item) => item.scope === "shared"));

function openCollection(collectionId: string) {
  void router.push({
    name: "library-collection-detail",
    params: { collectionId }
  });
}

async function loadSharedCollections() {
  try {
    await loadCollections("shared");
  } catch {
    notifyWarning("暂时无法读取共享资料库，请稍后重试。", { title: "读取失败" });
  }
}

onMounted(() => {
  void loadSharedCollections();
});
</script>

<template>
  <div class="mx-auto max-w-[1280px] px-6 py-8 sm:px-8 lg:px-12 lg:py-10">
    <header class="mb-6 border-b border-stone-300/70 pb-5">
      <h1 class="font-serif text-[27px] leading-tight text-stone-950">共享资料库</h1>
      <p class="mt-2 text-[13px] text-stone-500">课题组成员之间共享的研究资料集合。</p>
    </header>

    <section class="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      <article v-for="collection in sharedCollections" :key="collection.id" class="rounded-md border border-stone-200 bg-white p-6 transition-colors hover:border-stone-400">
        <button class="w-full text-left" type="button" @click="openCollection(collection.id)">
          <h2 class="font-serif text-[17px] text-stone-900">{{ collection.name }}</h2>
          <p class="mt-2 min-h-[40px] text-[13px] leading-relaxed text-stone-500">{{ collection.description }}</p>
          <div class="mt-5 flex items-center justify-between border-t border-stone-100 pt-3 text-[11px] text-stone-500">
            <span>{{ collection.count }} 种文献</span>
            <span>更新于 {{ formatDate(collection.updatedAt) }}</span>
          </div>
        </button>
      </article>
      <div v-if="sharedCollections.length === 0" class="col-span-full py-16 text-center text-sm text-stone-500">
        {{ collectionsLoading ? "正在读取共享资料库..." : "暂无共享资料集合" }}
      </div>
    </section>
  </div>
</template>
