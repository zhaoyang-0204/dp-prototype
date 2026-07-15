<script setup lang="ts">
// 文件流水线状态条,按文件类型自适应:
//   扫描件/图片:文字识别 → 结构化 → 入库检索
//   可直接读出文字的文件:结构化 → 入库检索(读取是上传即发生的自动动作)
// 校对是可选活动,不是流程的一站——它不出现在这条进度条里(用户 2026-07-12
// 明确要求:校对不是强制过程)。状态来自文件 status + 聚合接口。纯展示。
import { computed } from "vue";
import type { FilePipelineStatus, LibraryFileProcessingStatus } from "@ai4humanities/shared";

const props = defineProps<{
  ocrStatus?: LibraryFileProcessingStatus | undefined;
  /** 文件体检结论(LIBRARY_FILE_CONDITIONS),决定要不要显示「文字识别」这一步。 */
  condition?: string | undefined;
  /** 是否已著录(著录字段有值);驱动「著录」步骤的 ✓ / 待办点。 */
  cataloged?: boolean | undefined;
  /** 著录正在进行(AI 著录中);显示脉冲点。 */
  catalogingActive?: boolean | undefined;
  structuring?: FilePipelineStatus["structuring"] | undefined;
  embedding?: FilePipelineStatus["embedding"] | undefined;
  /** 紧凑模式:只显示圆点 + 极短标签,用于文件列表行。 */
  compact?: boolean | undefined;
}>();

// pending_review 只会来自 OCR 产物(直接读取的文件落 ready),所以它也算
// OCR 信号(覆盖对可读文件强制识别的情况)。
const needsOcr = computed(
  () => props.condition === "需要 OCR" || props.ocrStatus === "pending_review"
);

type StepState = "done" | "warn" | "active" | "pending" | "failed" | "skipped";
interface Step {
  key: string;
  label: string;
  state: StepState;
  detail: string;
}

const TEXT_READY: LibraryFileProcessingStatus[] = ["pending_review", "ready"];

function jobStep(status: FilePipelineStatus["structuring"]["status"] | undefined): StepState {
  switch (status) {
    case "succeeded":
      return "done";
    case "processing":
      return "active";
    case "failed":
      return "failed";
    default:
      return "pending"; // none / cancelled
  }
}

// dp 的原始终态是质量信号:FALLBACK_USED = 没识别出任何章节、整篇单节点
// (降级);NEEDS_REVIEW = dp 判需人工复核。此前这两种和正常成功渲染得一模
// 一样(绿✓),乱码结构化就这样看起来"成功"了。
function structuringDegraded(s: FilePipelineStatus["structuring"] | undefined): string | null {
  if (s?.status !== "succeeded") return null;
  if (s.dpStatus === "FALLBACK_USED") return "降级：未识别出章节";
  if (s.dpStatus === "NEEDS_REVIEW") return "待人工复核";
  return null;
}

// 取文本不是要展示的"步骤"——只在文字还没就绪时,用一个小标告诉用户要不要 OCR
// (需 OCR / 识别中 / 识别失败)。文字一就绪就撤掉,进度条只讲 结构化 → 入库检索。
const textReady = computed(() => props.ocrStatus != null && TEXT_READY.includes(props.ocrStatus));
const ocrBadge = computed<{ label: string; tone: StepState } | null>(() => {
  if (!needsOcr.value || textReady.value) return null;
  switch (props.ocrStatus) {
    case "processing":
      return { label: "识别中", tone: "active" };
    case "failed":
    case "cancelled":
      return { label: "识别失败", tone: "failed" };
    default:
      return { label: "需 OCR", tone: "pending" };
  }
});

const steps = computed<Step[]>(() => {
  const s = props.structuring;
  const e = props.embedding;
  const chapters = s?.chapterCount ?? null;
  const degraded = structuringDegraded(s);
  return [
    {
      key: "catalog",
      label: "著录",
      // 著录状态和结构化一样在这条上显示:已著录 ✓ / 著录中 · / 待著录(空点)。
      state: props.catalogingActive ? "active" : props.cataloged ? "done" : "pending",
      detail: ""
    },
    {
      key: "struct",
      label: "结构化",
      state: degraded ? "warn" : jobStep(s?.status),
      // While in flight, show DP's live sub-step (取文本/著录/结构化); when done,
      // show the章节 count. The structuring run does 取文本 + 著录 internally.
      detail: degraded
        ? degraded
        : s?.status === "processing" && s?.phaseLabel
          ? s.phaseLabel
          : chapters != null
            ? `${chapters} 章节`
            : ""
    },
    {
      key: "embed",
      label: "入库检索",
      // 入库是用户看过结构化后主动确认的动作(非自动);这里只反映其状态。
      state: jobStep(e?.status),
      detail: e?.status === "succeeded" ? "已入库" : e?.status === "processing" ? "入库中" : ""
    }
  ];
});

const DOT: Record<StepState, string> = {
  done: "bg-emerald-500 border-emerald-500 text-white",
  warn: "bg-amber-500 border-amber-500 text-white",
  active: "bg-amber-400 border-amber-400 text-white animate-pulse",
  pending: "bg-white border-stone-300 text-transparent",
  failed: "bg-rose-500 border-rose-500 text-white",
  skipped: "bg-stone-200 border-stone-300 text-stone-400"
};
const GLYPH: Record<StepState, string> = {
  done: "✓",
  warn: "!",
  active: "·",
  pending: "",
  failed: "✕",
  skipped: "–"
};
const LABEL_COLOR: Record<StepState, string> = {
  done: "text-stone-700",
  warn: "text-amber-700",
  active: "text-amber-600",
  pending: "text-stone-400",
  failed: "text-rose-600",
  skipped: "text-stone-400"
};

defineExpose({ TEXT_READY });
</script>

<template>
  <div class="flex items-center" :class="compact ? 'gap-1' : 'gap-1.5'">
    <!-- 取文本只是一个前置提示,不是带 ✓ 的步骤:需 OCR / 识别中 / 识别失败,文字就绪后消失。 -->
    <span
      v-if="ocrBadge"
      class="mr-0.5 inline-flex items-center gap-1 rounded-full border px-1.5 leading-none"
      :class="[
        compact ? 'h-3.5 text-[9px]' : 'h-4 text-[10px]',
        ocrBadge.tone === 'active'
          ? 'border-amber-300 text-amber-600'
          : ocrBadge.tone === 'failed'
            ? 'border-rose-300 text-rose-600'
            : 'border-stone-300 text-stone-400'
      ]"
    >{{ ocrBadge.label }}</span>
    <template v-for="(step, i) in steps" :key="step.key">
      <div v-if="i > 0" class="h-px flex-1 min-w-[8px]" :class="step.state === 'pending' ? 'bg-stone-200' : 'bg-stone-300'"></div>
      <div class="flex shrink-0 items-center gap-1">
        <span
          class="grid place-items-center rounded-full border text-[9px] font-bold leading-none"
          :class="[DOT[step.state], compact ? 'h-3.5 w-3.5' : 'h-4 w-4']"
        >{{ GLYPH[step.state] }}</span>
        <span
          v-if="!compact"
          class="text-[11px] leading-none"
          :class="LABEL_COLOR[step.state]"
          :title="step.detail || undefined"
        >{{ step.label }}<span v-if="step.detail" class="ml-0.5 text-stone-400">· {{ step.detail }}</span></span>
      </div>
    </template>
  </div>
</template>
