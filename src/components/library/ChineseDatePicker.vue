<script setup lang="ts">
import { computed, reactive, watch } from "vue";
import { dynastyTagRange, formatYearRanges, mergeYearRanges } from "@ai4humanities/shared";
import type { ResolvedYearRange } from "@ai4humanities/shared";

// 年代 = 一个或多个「起始年—止年」区间。选朝代时按所选档自动生成（连续的合并成
// 一段、不连续的分成几段），用户可再逐段改数字，也可自行加一段、删一段。
// text = 展示文本(item.date)，ranges = 结构化区间列表(item.dateRanges，服务端据此
// 算排序键；负=公元前)。

const text = defineModel<string>("text", { required: true });
const ranges = defineModel<ResolvedYearRange[] | null>("ranges", { required: true });
const props = defineProps<{ dynasties: string[] }>();

// 已选朝代（大档或小朝代）→ 合并后的区间列表：连续/重叠合并，不连续分开。
const dynastyRanges = computed<ResolvedYearRange[]>(() =>
  mergeYearRanges(
    props.dynasties.map((d) => dynastyTagRange(d)).filter((r): r is ResolvedYearRange => r !== null)
  )
);

// 每段一行：公元/前 + 年份，两端各一。val 存正整数字符串。
interface Row {
  startBc: boolean;
  start: string;
  endBc: boolean;
  end: string;
}
const rows = reactive<Row[]>([]);
let internalWrite = false;
let initializing = false;

function rowFromRange(r: ResolvedYearRange): Row {
  return {
    startBc: r.yearStart < 0,
    start: String(Math.abs(r.yearStart)),
    endBc: r.yearEnd < 0,
    end: r.yearEnd === r.yearStart ? "" : String(Math.abs(r.yearEnd))
  };
}
function setRows(list: ResolvedYearRange[]) {
  rows.splice(0, rows.length, ...(list.length ? list.map(rowFromRange) : [emptyRow()]));
}
function emptyRow(): Row {
  return { startBc: false, start: "", endBc: false, end: "" };
}

// 已存的年代优先回填；没有就带出所选朝代档的区间；再没有就给一行空的待填。
function initFromModel() {
  initializing = true;
  setTimeout(() => (initializing = false), 0);
  if (ranges.value && ranges.value.length > 0) {
    setRows(ranges.value);
  } else if (dynastyRanges.value.length > 0) {
    setRows(dynastyRanges.value);
  } else {
    setRows([]);
  }
}
watch(
  () => [text.value, JSON.stringify(ranges.value ?? null)] as const,
  () => {
    if (!internalWrite) initFromModel();
  },
  { immediate: true }
);

function write(nextText: string, nextRanges: ResolvedYearRange[] | null) {
  internalWrite = true;
  text.value = nextText;
  ranges.value = nextRanges;
  setTimeout(() => (internalWrite = false), 0);
}

function sideYear(bc: boolean, val: string): number | null {
  if (!/^\d{1,4}$/.test(val)) return null;
  const n = Number(val) * (bc ? -1 : 1);
  return n === 0 ? null : n;
}
function parseRow(row: Row): ResolvedYearRange | null {
  const s = sideYear(row.startBc, row.start);
  if (s === null) return null;
  if (!row.end.trim()) return { yearStart: s, yearEnd: s };
  const e = sideYear(row.endBc, row.end);
  if (e === null || e < s) return null;
  return { yearStart: s, yearEnd: e };
}
function sync() {
  if (initializing) return;
  const parsed = rows.map(parseRow).filter((r): r is ResolvedYearRange => r !== null);
  if (parsed.length === 0) {
    write("", null);
    return;
  }
  const merged = mergeYearRanges(parsed);
  write(formatYearRanges(merged), merged);
}
watch(rows, sync, { deep: true });

// 增删朝代 → 重新带出该组朝代档的区间（覆盖当前所有段）。
watch(dynastyRanges, (list) => {
  if (initializing || list.length === 0) return;
  setRows(list);
});

function addRow() {
  rows.push(emptyRow());
}
function removeRow(i: number) {
  rows.splice(i, 1);
  if (rows.length === 0) rows.push(emptyRow());
}

const selectClass =
  "h-7 rounded-md border border-stone-200 bg-white px-1.5 text-[13px] text-stone-800 outline-none focus:border-stone-300";
const inputClass =
  "h-7 rounded-md border border-stone-200 px-2 text-[13px] text-stone-800 outline-none focus:border-stone-300";
</script>

<template>
  <div class="space-y-1.5">
    <div v-for="(row, i) in rows" :key="i" class="flex flex-wrap items-center gap-1.5">
      <select v-model="row.startBc" :class="selectClass">
        <option :value="false">公元</option>
        <option :value="true">公元前</option>
      </select>
      <input v-model="row.start" type="number" min="1" max="9999" placeholder="起始年" :class="inputClass" class="w-24" />
      <span class="text-[12.5px] text-stone-400">至</span>
      <select v-model="row.endBc" :class="selectClass">
        <option :value="false">公元</option>
        <option :value="true">公元前</option>
      </select>
      <input v-model="row.end" type="number" min="1" max="9999" placeholder="止年（可空）" :class="inputClass" class="w-28" />
      <span class="text-[12.5px] text-stone-400">年</span>
      <button
        v-if="rows.length > 1"
        type="button"
        class="ml-0.5 h-6 w-6 rounded-md text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700"
        title="删除这一段"
        @click="removeRow(i)"
      >×</button>
    </div>
    <button
      type="button"
      class="inline-flex h-6 items-center rounded-md border border-stone-200 px-2 text-[12px] text-stone-500 transition-colors hover:border-stone-300 hover:text-stone-700"
      @click="addRow"
    >＋ 添加</button>
  </div>
</template>
