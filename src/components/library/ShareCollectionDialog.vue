<script setup lang="ts">
// 集合共享管理：把这个集合（只读）共享给指定用户。共享是人对人的授权，
// 对方在「学术工坊 · 文献 · 全部文献」里即可检索到该集合的内容；撤销即时生效。
// 暂无用户目录接口，先以用户编号（Keycloak uuid）输入。
import { ref, watch } from "vue";
import {
  addCollectionShare,
  fetchCollectionShares,
  removeCollectionShare,
  type CollectionShareEntry
} from "../../api/library";

const props = defineProps<{
  open: boolean;
  collectionId: string;
  collectionName: string;
}>();

const emit = defineEmits<{
  "update:open": [value: boolean];
  changed: [];
}>();

const shares = ref<CollectionShareEntry[]>([]);
const granteeInput = ref("");
const loading = ref(false);
const submitting = ref(false);
const error = ref<string | null>(null);

watch(
  () => props.open,
  (open) => {
    if (open) {
      granteeInput.value = "";
      error.value = null;
      void refresh();
    }
  }
);

async function refresh() {
  loading.value = true;
  try {
    const result = await fetchCollectionShares(props.collectionId);
    shares.value = result.shares;
  } catch (err) {
    error.value = err instanceof Error ? err.message : "读取共享列表失败";
  } finally {
    loading.value = false;
  }
}

async function add() {
  const grantee = granteeInput.value.trim();
  if (!grantee || submitting.value) return;
  submitting.value = true;
  error.value = null;
  try {
    await addCollectionShare(props.collectionId, grantee);
    granteeInput.value = "";
    await refresh();
    emit("changed");
  } catch (err) {
    error.value = err instanceof Error ? err.message : "共享失败";
  } finally {
    submitting.value = false;
  }
}

async function revoke(granteeUserId: string) {
  if (submitting.value) return;
  submitting.value = true;
  error.value = null;
  try {
    await removeCollectionShare(props.collectionId, granteeUserId);
    await refresh();
    emit("changed");
  } catch (err) {
    error.value = err instanceof Error ? err.message : "撤销失败";
  } finally {
    submitting.value = false;
  }
}

function close() {
  emit("update:open", false);
}
</script>

<template>
  <div v-if="open" class="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/30 px-4" @click.self="close">
    <div class="w-full max-w-md rounded-lg border border-stone-200 bg-white p-5 shadow-xl">
      <h2 class="font-serif text-xl leading-tight text-stone-950">共享「{{ collectionName }}」</h2>
      <p class="mt-1.5 text-[12.5px] leading-5 text-stone-500">
        被共享的用户可以在「学术工坊 · 文献」中检索这个集合（只读）。撤销后对方立即不可见。
      </p>

      <div class="mt-4 flex items-center gap-2">
        <input
          v-model="granteeInput"
          type="text"
          placeholder="粘贴对方的用户编号"
          class="h-9 min-w-0 flex-1 rounded-md border border-stone-200 bg-white px-3 text-[13px] text-stone-800 outline-none transition-colors focus:border-stone-300"
          @keydown.enter.prevent="add"
        />
        <button
          class="h-9 shrink-0 rounded-md bg-stone-800 px-3 text-sm text-stone-50 transition-colors hover:bg-stone-900 disabled:cursor-not-allowed disabled:opacity-40"
          type="button"
          :disabled="!granteeInput.trim() || submitting"
          @click="add"
        >共享</button>
      </div>
      <p class="mt-1.5 text-[12px] leading-5 text-stone-400">
        请对方点开右上角头像菜单，复制自己的用户编号发给你。
      </p>

      <p v-if="error" class="mt-2 text-[12px] text-rose-600">{{ error }}</p>

      <div class="mt-4">
        <div class="mb-1.5 text-[11px] text-stone-400">已共享给</div>
        <p v-if="loading" class="text-[12.5px] text-stone-400">加载中…</p>
        <p v-else-if="shares.length === 0" class="text-[12.5px] text-stone-400">还没有共享给任何人。</p>
        <ul v-else class="space-y-1.5">
          <li
            v-for="share in shares"
            :key="share.granteeUserId"
            class="flex items-center justify-between gap-2 rounded-md border border-stone-200 bg-stone-50 px-3 py-2"
          >
            <span class="truncate font-mono text-[12px] text-stone-600">{{ share.granteeUserId }}</span>
            <button
              class="shrink-0 text-[12px] text-stone-400 transition-colors hover:text-rose-600"
              type="button"
              :disabled="submitting"
              @click="revoke(share.granteeUserId)"
            >撤销</button>
          </li>
        </ul>
      </div>

      <div class="mt-5 flex justify-end">
        <button class="h-9 rounded-md border border-stone-200 bg-white px-3 text-sm text-stone-700 transition-colors hover:bg-stone-50" type="button" @click="close">关闭</button>
      </div>
    </div>
  </div>
</template>
