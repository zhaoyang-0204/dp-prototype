<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { NSelect, type SelectOption } from "naive-ui";
import type { LibraryCollection } from "../../types/library";

const props = defineProps<{
  open: boolean;
  collections: LibraryCollection[];
  defaultCollectionId?: string;
}>();

const emit = defineEmits<{
  close: [];
  submit: [collectionId: string | null];
}>();

const collectionId = ref<string | null>(null);
const deferCollection = ref(false);

const editableCollections = computed(() =>
  props.collections.filter((collection) => collection.scope !== "system")
);

const collectionOptions = computed<SelectOption[]>(() =>
  editableCollections.value.map((collection) => ({
    label: collection.name,
    value: collection.id,
  }))
);

function closeDialog() {
  emit("close");
}

function submitDialog() {
  if (deferCollection.value) {
    emit("submit", null);
    return;
  }

  if (!collectionId.value) {
    return;
  }

  emit("submit", collectionId.value);
}

watch(
  () => [props.open, props.defaultCollectionId, editableCollections.value] as const,
  ([open, defaultCollectionId]) => {
    if (open) {
      deferCollection.value = editableCollections.value.length === 0;
      collectionId.value = defaultCollectionId ?? editableCollections.value[0]?.id ?? null;
    }
  },
  { immediate: true }
);
</script>

<template>
  <div
    v-if="open"
    class="absolute inset-0 z-40 grid place-items-center bg-stone-950/30 px-4"
    role="dialog"
    aria-modal="true"
    @click.self="closeDialog"
  >
    <div class="w-full max-w-[480px] rounded-md border border-stone-200 bg-[#fbfaf7] shadow-xl">
      <div class="px-6 pb-6 pt-5">
        <div>
          <h2
            class="text-xl text-stone-950"
            style="font-family: 'Songti SC', 'Noto Serif SC', serif;"
          >
            创建新资料
          </h2>

          <p class="mt-3 text-sm leading-relaxed text-stone-500">
            创建后进入整理工作台，可上传一个或多个文件，系统会识别出文字供校对，并可填写题名、著者等著录信息。
          </p>
        </div>

        <div class="py-2">
          <div class="mb-2 text-[11px] text-stone-500">
            归入集合
          </div>

          <n-select
            v-if="editableCollections.length > 0"
            v-model:value="collectionId"
            class="create-item-select"
            :options="collectionOptions"
            :disabled="deferCollection"
          />

          <div
            v-else
            class="rounded-md border border-stone-200 bg-white/70 p-3 text-sm leading-relaxed text-stone-600"
          >
            还没有集合，资料会先放在“未归集”，之后可随时归入。
          </div>

          <label
            v-if="editableCollections.length > 0"
            class="mt-4 flex cursor-pointer items-start gap-2 rounded-md border border-stone-200 bg-white/70 p-3 text-sm text-stone-700"
          >
            <input
              v-model="deferCollection"
              type="checkbox"
              class="mt-0.5 h-4 w-4 rounded border-stone-300 accent-stone-800"
            />

            <span>
              暂不归入集合，稍后整理
              <span class="mt-1 block text-xs leading-relaxed text-stone-500">
                资料会先保留在待整理状态，之后可随时归入集合。
              </span>
            </span>
          </label>
        </div>

        <div class="mt-4 flex items-center justify-end gap-2">
          <button
            class="inline-flex h-9 items-center rounded-md border border-stone-200 bg-white px-3 text-sm text-stone-700 transition-colors hover:bg-stone-50"
            type="button"
            @click="closeDialog"
          >
            取消
          </button>

          <button
            class="inline-flex h-9 items-center rounded-md bg-stone-800 px-3 text-sm text-stone-50 transition-colors hover:bg-stone-900 disabled:cursor-not-allowed disabled:opacity-60"
            type="button"
            :disabled="!deferCollection && !collectionId"
            @click="submitDialog"
          >
            确定并开始
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.create-item-select :deep(.n-base-selection) {
  --n-border: 1px solid rgb(231 229 228) !important;
  --n-border-hover: 1px solid rgb(231 229 228) !important;
  --n-border-active: 1px solid rgb(231 229 228) !important;
  --n-border-focus: 1px solid rgb(231 229 228) !important;
  --n-box-shadow-focus: 0 0 0 2px rgb(231 229 228 / 0.8) !important;
  --n-color: #fff !important;
  --n-text-color: rgb(28 25 23) !important;
  --n-border-radius: 6px !important;
  min-height: 40px;
}

.create-item-select :deep(.n-base-selection--disabled) {
  --n-color-disabled: rgb(245 245 244) !important;
  --n-text-color-disabled: rgb(168 162 158) !important;
  opacity: 1;
}
</style>