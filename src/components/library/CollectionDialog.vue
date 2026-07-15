<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { NInput } from "naive-ui";
import type { LibraryCollection, LibraryScope, LibraryVisibility } from "../../types/library";

const props = defineProps<{
  open: boolean;
  scope: LibraryScope;
  initial?: LibraryCollection | null;
  submitting?: boolean;
}>();

const emit = defineEmits<{
  "update:open": [value: boolean];
  submit: [value: { name: string; description: string; tags: string[]; visibility: LibraryVisibility; scope: LibraryScope }];
}>();

const form = ref({
  name: "",
  description: "",
  tags: ""
});

const editing = computed(() => Boolean(props.initial));

function resetForm() {
  form.value = {
    name: props.initial?.name ?? "",
    description: props.initial?.description ?? "",
    tags: props.initial?.tags.join("，") ?? ""
  };
}

function closeDialog() {
  emit("update:open", false);
}

function submitForm() {
  const name = form.value.name.trim();
  if (!name) {
    return;
  }

  emit("submit", {
    name,
    description: form.value.description.trim(),
    tags: form.value.tags
      .split(/[，,]/)
      .map((tag) => tag.trim())
      .filter(Boolean),
    visibility: props.initial?.visibility ?? "private",
    scope: props.initial?.scope ?? props.scope
  });
}

watch(
  () => [props.open, props.initial] as const,
  ([open]) => {
    if (open) {
      resetForm();
    }
  },
  { immediate: true }
);
</script>

<template>
  <div v-if="open" class="fixed inset-0 z-50 grid place-items-center bg-stone-950/30 px-4" role="dialog" aria-modal="true" @click.self="closeDialog">
    <form class="w-full max-w-lg rounded-md border border-stone-200 bg-[#fbfaf7] p-6 shadow-xl" @submit.prevent="submitForm">
      <div class="mb-5">
        <h2 class="font-serif text-xl leading-tight text-stone-950">{{ editing ? "编辑集合" : "新建集合" }}</h2>
        <p class="mt-2 text-sm text-stone-500">
          {{ editing ? "修改资料集合的基本信息与标签。" : "为一组研究资料建立独立的组织单元。" }}
        </p>
      </div>

      <label class="mb-4 block">
        <span class="mb-1.5 block text-sm text-stone-700">集合名称</span>
        <n-input v-model:value="form.name" placeholder="例如：明清江南士人书信集" maxlength="120" />
      </label>

      <label class="mb-4 block">
        <span class="mb-1.5 block text-sm text-stone-700">描述</span>
        <n-input
          v-model:value="form.description"
          type="textarea"
          placeholder="说明集合范围、来源或整理方式"
          maxlength="1000"
          :autosize="{ minRows: 3, maxRows: 5 }"
        />
      </label>

      <label class="mb-4 block">
        <span class="mb-1.5 block text-sm text-stone-700">标签</span>
        <n-input v-model:value="form.tags" placeholder="用逗号分隔，例如：书信，明清，江南" />
      </label>

      <div class="flex justify-end gap-2">
        <button class="h-9 rounded-md border border-stone-200 bg-white px-3 text-sm text-stone-700 transition-colors hover:bg-stone-50" type="button" :disabled="submitting" @click="closeDialog">
          取消
        </button>
        <button class="h-9 rounded-md bg-stone-800 px-3 text-sm text-stone-50 transition-colors hover:bg-stone-900 disabled:cursor-not-allowed disabled:opacity-60" type="submit" :disabled="submitting || !form.name.trim()">
          {{ submitting ? (editing ? "保存中..." : "创建中...") : (editing ? "保存修改" : "创建集合") }}
        </button>
      </div>
    </form>
  </div>
</template>