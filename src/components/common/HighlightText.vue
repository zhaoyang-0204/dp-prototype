<script setup lang="ts">
import { computed } from "vue";

// 把命中的关键词就地标黄。大小写敏感的子串切分，和各处列表 `.includes(keyword)`
// 过滤语义一致——筛进来的那一条，标出的正是它命中的位置。多处命中全标。
const props = defineProps<{
  text?: string | null;
  keyword?: string | null;
}>();

type Segment = { value: string; mark: boolean };

const segments = computed<Segment[]>(() => {
  const text = props.text ?? "";
  const keyword = (props.keyword ?? "").trim();
  if (!keyword) return [{ value: text, mark: false }];

  const out: Segment[] = [];
  let from = 0;
  let idx = text.indexOf(keyword, from);
  while (idx !== -1) {
    if (idx > from) out.push({ value: text.slice(from, idx), mark: false });
    out.push({ value: text.slice(idx, idx + keyword.length), mark: true });
    from = idx + keyword.length;
    idx = text.indexOf(keyword, from);
  }
  if (from < text.length) out.push({ value: text.slice(from), mark: false });
  return out;
});
</script>

<template>
  <template v-for="(segment, index) in segments" :key="index">
    <mark v-if="segment.mark" class="rounded-sm bg-amber-100 px-0.5 text-stone-900">{{ segment.value }}</mark>
    <template v-else>{{ segment.value }}</template>
  </template>
</template>
