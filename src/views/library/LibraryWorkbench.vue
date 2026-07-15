<script setup lang="ts">
/**
 * 资料库整理工作台。
 *
 * 每个文件 = 一条状态栏 + 一个内容区(2026-07-12 重构):
 * - 状态栏:自适应进度条 + 一句状态(有话才说)+ 右侧唯一的当前动作。
 *   全部从 `fileAction` 这一个状态表派生,文件状态只在这里说话——不再有
 *   散落的阶段卡片/处理进度面板/重复进度条。
 * - 内容区:扫描件 = 原件影像┃识别文本 对照校对;直读文件 = 单栏文本,
 *   内容即原件。结构化后由用户查看结果、确认合适再点「入库」提交检索(入库不自动)。
 * - 底部:资料著录(整份资料共用,与选中文件无关)。
 * 数据操作全部走 store。
 */
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";
import { onBeforeRouteLeave, useRoute, useRouter } from "vue-router";
import { HISTORICAL_DYNASTIES, DYNASTY_PERIOD_GROUPS } from "@ai4humanities/shared";
import type { ResolvedYearRange, LibraryItemFile, LibraryItemType } from "@ai4humanities/shared";
import { useLibraryArchive } from "../../composables/useLibraryArchiveStore";
import { useSystemNotifications } from "../../composables/useSystemNotifications";
import { useConfirm } from "../../composables/useConfirm";
import { fetchFileStructure, libraryFilePreviewUrl, type StructureNode, type WorkbenchProcessingMethod } from "../../api/library";
import { fileStatusLabel } from "../../constants/library";
import MaterialFileIcon from "../../components/library/material/MaterialFileIcon.vue";
import PipelineStatusBar from "../../components/library/material/PipelineStatusBar.vue";
import ChineseDatePicker from "../../components/library/ChineseDatePicker.vue";

const route = useRoute();
const router = useRouter();
const {
  items,
  collections,
  ensureItemsLoaded,
  ensureMineCollectionsLoaded,
  uploadItem,
  processItemFiles,
  autoProcessItems,
  syncItemProcessing,
  cancelFileProcessing,
  deleteItemFile,
  loadItemPipeline,
  syncItemPipeline,
  pipelineByFile,
  triggerStructuring,
  triggerEmbedding,
  cancelStructuring,
  recatalogItem,
  loadFileText,
  saveProofread,
  updateItemMeta,
  moveItemsToCollection,
  batchDeleteItemFiles
} = useLibraryArchive();
const { notifySuccess, notifyWarning, notifyError } = useSystemNotifications();
const confirm = useConfirm();

const itemId = computed(() => (typeof route.params.itemId === "string" ? route.params.itemId : null));
const item = computed(() => items.value.find((entry) => entry.id === itemId.value) ?? null);
// 「录入文献」对话框选定的集合经路由 query 传入,新建资料时用它归集。
const queryCollectionId = computed(() => {
  const raw = route.query.collectionId;
  return typeof raw === "string" && raw ? raw : null;
});
const files = computed<LibraryItemFile[]>(() => item.value?.files ?? []);

const selectedFileId = ref<string | null>(null);
const selectedFile = computed(
  () => files.value.find((f) => f.id === selectedFileId.value) ?? files.value[0] ?? null
);

// 选中态跟随文件列表:列表变化时若当前选中已不存在,回退到首个。
watch(
  () => files.value.map((f) => f.id).join("|"),
  () => {
    if (!files.value.some((f) => f.id === selectedFileId.value)) {
      selectedFileId.value = files.value[0]?.id ?? null;
    }
  },
  { immediate: true }
);

watch(
  itemId,
  (id) => {
    if (id) void loadItemPipeline(id);
  },
  { immediate: true }
);

void ensureMineCollectionsLoaded().catch(() => undefined);
void ensureItemsLoaded().catch(() => undefined);

// ───────── 阶段派生 ─────────
type Stage = "uploaded" | "processing" | "text_ready" | "skipped" | "failed";
function fileStage(file: LibraryItemFile): Stage {
  switch (file.status) {
    case "processing":
      return "processing";
    case "pending_review":
    case "ready":
      return "text_ready";
    case "skipped":
      return "skipped";
    case "failed":
    case "cancelled":
      return "failed";
    default:
      return "uploaded";
  }
}
const selectedStage = computed<Stage | null>(() =>
  selectedFile.value ? fileStage(selectedFile.value) : null
);

// ───────── 状态栏唯一真相源 ─────────
// 一个文件在任意时刻只有一句状态和一个当前动作,全部从这里派生。
// 状态栏 = 进度条 + (有话才说的)状态句 + 右侧唯一主动作;不再有散落的卡片。
interface FileActionButton {
  label: string;
  run: () => void;
  kind?: "solid" | "outline";
}
interface FileAction {
  message: string;
  tone: "muted" | "amber" | "rose" | "emerald";
  spin?: boolean;
  // 一个文件当前可做的动作,全部摆在状态带右侧(著录 / 结构化 / 自动 / 入库 …)。
  actions?: FileActionButton[];
}

const jobBusy = ref(false);
async function runJob(fn: () => Promise<unknown>, okMsg: string) {
  jobBusy.value = true;
  try {
    await fn();
    notifySuccess(okMsg, { title: "已提交" });
  } catch (error) {
    notifyError(error instanceof Error ? error.message : "操作失败", { title: "失败" });
  } finally {
    jobBusy.value = false;
  }
}
function startStructuring(file: LibraryItemFile) {
  if (!item.value) return;
  void runJob(() => triggerStructuring(item.value!.id, file.id), "结构化已开始");
}
function cancelStructuringJob(file: LibraryItemFile) {
  if (!item.value) return;
  void runJob(() => cancelStructuring(item.value!.id, file.id), "已请求取消结构化");
}
// 入库(向量化)= 用户看过结构化结果、确认合适后主动提交检索库的动作。
// 不再是结构化成功的自动后果(后端 refreshLiveEmbeddings 已对工作台文件停掉
// 自动首次入库)。startIndexing 首次提交,retryIndexing 失败后重试,同一入口。
function startIndexing(file: LibraryItemFile) {
  if (!item.value) return;
  void runJob(() => triggerEmbedding(item.value!.id, file.id), "已提交入库,完成后即可检索");
}
function retryIndexing(file: LibraryItemFile) {
  if (!item.value) return;
  void runJob(() => triggerEmbedding(item.value!.id, file.id), "已重新提交入库");
}
// 自动:一键交给 DP 接力(结构化 + 著录回填 + 自动入库),不用逐步点。
function runAuto() {
  if (!item.value) return;
  void runJob(() => autoProcessItems([{ id: item.value!.id }]), "已开始自动处理");
}

// 选中文件的入库态,驱动「入库」按钮的显隐(状态带 + 正文板块头两处共用)。
const embedStatus = computed(() =>
  selectedFile.value ? pipelineByFile.value[selectedFile.value.id]?.embedding?.status : undefined
);
const indexed = computed(() => embedStatus.value === "succeeded");
// 可入库 = 结构化已成功、且尚未入库/入库未在途:此时把决定权交给用户。
const canIndex = computed(
  () => structuringDone.value && embedStatus.value !== "succeeded" && embedStatus.value !== "processing"
);

const actionBusy = computed(() => {
  const f = selectedFile.value;
  return jobBusy.value || recatalogBusy.value || (f ? processingFileIds.value.includes(f.id) : false);
});

const fileAction = computed<FileAction | null>(() => {
  const f = selectedFile.value;
  if (!f) return null;

  // 音视频 / 格式不支持 / 损坏 / 仅保存原件:不进结构化流水线。
  if (f.status === "skipped") {
    return {
      message: f.processingError || "此文件无需处理(音视频 / 格式不支持 / 仅保存原件)。",
      tone: "muted"
    };
  }

  // 取文本不是用户动作:所有处理都由 data-processing 服务负责(它自己抽文字、扫描
  // 件 OCR)。操作全摆在状态带右侧,由结构化/入库状态派生。
  const pipe = pipelineByFile.value[f.id];
  const struct = pipe?.structuring;
  const embed = pipe?.embedding;

  // 著录:AI 判读并填著录字段(DP);已著录则「重新著录」(runRecatalog 内含覆盖确认)。
  const catalogBtn: FileActionButton = {
    label: catalogIsEmpty.value ? "著录" : "重新著录",
    run: () => void runRecatalog(),
    kind: "outline"
  };
  // 自动:一键交给 DP 跑完(结构化 + 著录回填 + 自动入库)。
  const autoBtn: FileActionButton = { label: "自动", run: () => runAuto(), kind: "outline" };

  // 结构化 / 入库进行中:只报进度。
  if (struct?.status === "processing") {
    return {
      message: struct.phaseLabel || "结构化中…",
      tone: "muted",
      spin: true,
      actions: [{ label: "取消", run: () => cancelStructuringJob(f), kind: "outline" }]
    };
  }
  if (embed?.status === "processing") {
    return { message: "入库中…", tone: "muted", spin: true };
  }

  // 尚未结构化(含刚上传 / 结构化失败 / 取消):三个并列选择 —— 著录 · 结构化 · 自动。
  // 三者平权,都用白底按钮(黑色主按钮只留给「明确的单一下一步」,如入库)。
  if (struct?.status !== "succeeded") {
    const failed = struct?.status === "failed" || f.status === "failed" || f.status === "cancelled";
    return {
      message: failed ? struct?.error || f.processingError || "结构化失败" : "",
      tone: failed ? "rose" : "muted",
      actions: [
        catalogBtn,
        { label: failed ? "重新结构化" : "结构化", run: () => startStructuring(f), kind: "outline" },
        autoBtn
      ]
    };
  }

  // ── 结构化成功 ── 维护动作(重新著录 · 重新结构化)常驻,入库态决定主动作。
  const maint: FileActionButton[] = [
    catalogBtn,
    { label: "重新结构化", run: () => startStructuring(f), kind: "outline" }
  ];
  if (embed?.status === "succeeded") {
    return {
      message: `已入库,可在探索中检索${struct.chapterCount != null ? ` · ${struct.chapterCount} 章节` : ""}`,
      tone: "emerald",
      actions: maint
    };
  }
  if (embed?.status === "failed") {
    return {
      message: embed.error || "入库失败",
      tone: "rose",
      actions: [...maint, { label: "重试入库", run: () => retryIndexing(f), kind: "solid" }]
    };
  }
  const indexBtn: FileActionButton = { label: "入库", run: () => startIndexing(f), kind: "solid" };
  if (struct.dpStatus === "FALLBACK_USED") {
    return {
      message: "未识别出章节,整篇按单节点处理——可换带章节标题的底本重新结构化,或直接入库。",
      tone: "amber",
      actions: [...maint, indexBtn]
    };
  }
  if (struct.dpStatus === "NEEDS_REVIEW") {
    return {
      message: "结构化结果建议人工复核,确认后入库。",
      tone: "amber",
      actions: [...maint, indexBtn]
    };
  }
  return {
    message: `结构化完成${struct.chapterCount != null ? ` · ${struct.chapterCount} 章节` : ""},查看正文确认后入库。`,
    tone: "muted",
    actions: [...maint, indexBtn]
  };
});

// 正文板块头的维护动作:结构化已有终局结果时可重跑。
const structuringDone = computed(() => {
  const f = selectedFile.value;
  if (!f) return false;
  return pipelineByFile.value[f.id]?.structuring.status === "succeeded";
});

const ACTION_TONE: Record<FileAction["tone"], string> = {
  muted: "text-stone-600",
  amber: "text-amber-700",
  rose: "text-rose-600",
  emerald: "text-emerald-700"
};

const summary = computed(() => {
  const all = files.value;
  const byStage = (s: Stage) => all.filter((f) => fileStage(f) === s).length;
  return {
    total: all.length,
    processing: byStage("processing"),
    textReady: byStage("text_ready"),
    uploaded: byStage("uploaded"),
    failed: byStage("failed")
  };
});

// ───────── 上传 ─────────
const fileInput = ref<HTMLInputElement | null>(null);
const uploading = ref(false);
const uploadProgress = ref(0);
const uploadTotal = ref(0);
const uploadIndex = ref(0);

const uploadButtonText = computed(() => {
  if (!uploading.value) return "上传文件";
  return uploadTotal.value > 1
    ? `上传中 ${uploadIndex.value}/${uploadTotal.value} · ${uploadProgress.value}%`
    : `上传中 ${uploadProgress.value}%`;
});

function pickFile() {
  fileInput.value?.click();
}
// 支持一次选多份文件:已有资料 → 全部挂到这条资料下;新建 → 每份文件各建
// 一条文献(一批扫描件通常是多部书),完成后按数量决定落点。
async function onFilePicked(event: Event) {
  const input = event.target as HTMLInputElement;
  const picked = Array.from(input.files ?? []);
  input.value = "";
  if (picked.length === 0) return;
  const isNewItem = !item.value;
  const collectionId = item.value?.collectionId ?? queryCollectionId.value;
  uploading.value = true;
  uploadTotal.value = picked.length;
  let firstCreatedItemId: string | null = null;
  let uploadedCount = 0;
  try {
    for (const [index, file] of picked.entries()) {
      uploadIndex.value = index + 1;
      uploadProgress.value = 0;
      const result = await uploadItem(
        file,
        collectionId,
        item.value?.id,
        (p) => (uploadProgress.value = p)
      );
      uploadedCount += 1;
      if (isNewItem && !firstCreatedItemId && result.item) {
        firstCreatedItemId = result.item.id;
      }
      // 有未保存的校对时不自动跳到新文件 —— 跳走会触发重载、冲掉修改。
      if (!isNewItem && !proofDirty.value) {
        selectedFileId.value = result.item.files?.at(-1)?.id ?? selectedFileId.value;
      }
    }
    notifySuccess(uploadedCount === 1 ? "文件已上传" : `已上传 ${uploadedCount} 份文件`, { title: "上传完成" });
  } catch (error) {
    const failedName = picked[uploadIndex.value - 1]?.name;
    notifyError(
      `${failedName ? `「${failedName}」` : ""}${error instanceof Error ? error.message : "上传失败"}`,
      { title: uploadedCount > 0 ? `已上传 ${uploadedCount} 份,其余中断` : "上传失败" }
    );
  } finally {
    uploading.value = false;
  }
  if (isNewItem && firstCreatedItemId) {
    if (uploadedCount === 1) {
      void router.push({ name: "library-material", params: { itemId: firstCreatedItemId } });
    } else if (collectionId) {
      void router.push({ name: "library-collection-detail", params: { collectionId } });
    } else {
      void router.push({ name: "library-all-items" });
    }
  }
}

// ───────── 取文本(文字识别 / 直接抽取)─────────
const METHOD_OPTIONS: { value: WorkbenchProcessingMethod; label: string }[] = [
  { value: "auto", label: "自动判断" },
  { value: "ocr_light", label: "快速识别" },
  { value: "ocr_standard", label: "标准识别" },
  { value: "ocr_heavy", label: "精细识别" },
  { value: "skip", label: "不处理，仅保存原件" }
];
const methodChoice = ref<WorkbenchProcessingMethod>("auto");
watch(selectedFileId, () => {
  methodChoice.value = "auto";
});

const processingFileIds = ref<string[]>([]);
async function processFile(
  file: LibraryItemFile,
  mode: "process" | "rerun" = "process",
  method: WorkbenchProcessingMethod = methodChoice.value
) {
  if (!item.value) return;
  processingFileIds.value = [...processingFileIds.value, file.id];
  try {
    const result = await processItemFiles(item.value.id, {
      fileIds: [file.id],
      mode,
      ...(method !== "auto" ? { methodOverrides: { [file.id]: method } } : {})
    });
    // 后端也可能判定跳过(比如强制识别一份它仍认为不能识别的文件)——
    // 把原因说给用户,不许按钮静默空转。
    const entry = result.results?.find((r) => r.fileId === file.id);
    if (entry?.outcome === "skipped") {
      notifyWarning(entry.reason || "此文件本次仍被跳过。", { title: "未处理" });
    }
  } catch (error) {
    notifyError(error instanceof Error ? error.message : "处理失败", { title: "处理失败" });
  } finally {
    processingFileIds.value = processingFileIds.value.filter((id) => id !== file.id);
  }
}

// 被跳过的文件不该是死胡同:图片 / PDF 类原件可以改主意用文字识别重跑。
// 音视频 / 损坏 / 不支持的文件后端无论如何都会再次跳过,不给按钮空转。
const HARD_SKIP_CONDITIONS = new Set(["需要语音转写", "需要视频转写", "格式不支持", "文件损坏"]);
function canForceOcr(file: LibraryItemFile) {
  const kind = previewKind(file);
  if (kind !== "image" && kind !== "pdf") return false; // 文本文件谈不上「识别」
  return !HARD_SKIP_CONDITIONS.has(file.condition ?? "");
}
function forceOcr(file: LibraryItemFile) {
  void processFile(file, "rerun", "ocr_standard");
}

// 识别质量差时,已就绪的文本也可以重来。会作废校对稿与下游结果,需明确确认。
async function reExtract(file: LibraryItemFile) {
  const ok = await confirm({
    title: "重新处理原件？",
    content: "将作废现有识别文本（含已校对的修改）与已生成的章节、检索索引，重新识别原件。此操作不可逆。",
    danger: true
  });
  if (!ok) return;
  proofDirty.value = false;
  await processFile(file, "rerun");
}
// 「处理全部/所选」只处理还没取过文本的文件(待处理/失败)——已就绪的文件
// 重新提取会把结果指针指回原始输出,静默冲掉校对稿;重来必须走带确认的
// 「重新处理原件」。
function processableIds(candidates: LibraryItemFile[]) {
  return candidates.filter((f) => fileStage(f) === "uploaded" || fileStage(f) === "failed").map((f) => f.id);
}

async function processAll() {
  if (!item.value) return;
  const fileIds = processableIds(files.value);
  if (fileIds.length === 0) return;
  try {
    await processItemFiles(item.value.id, { fileIds });
  } catch (error) {
    notifyError(error instanceof Error ? error.message : "处理失败", { title: "处理失败" });
  }
}
async function cancelFile(file: LibraryItemFile) {
  if (!item.value) return;
  try {
    await cancelFileProcessing(item.value.id, file.id);
  } catch (error) {
    notifyError(error instanceof Error ? error.message : "取消失败", { title: "取消失败" });
  }
}
async function removeFile(file: LibraryItemFile) {
  if (!item.value) return;
  if (
    !(await confirm({
      title: `删除文件「${file.name}」`,
      content: "将删除原件与该文件的识别文本、检索索引。此操作不可逆。",
      danger: true
    }))
  )
    return;
  try {
    await deleteItemFile(item.value.id, file.id);
    notifySuccess("文件已删除", { title: "已删除" });
  } catch (error) {
    notifyError(error instanceof Error ? error.message : "删除失败", { title: "删除失败" });
  }
}

// ───────── 文件多选批量操作(处理所选 / 删除所选)─────────
const checkedFileIds = ref<Set<string>>(new Set());
const checkedCount = computed(() => checkedFileIds.value.size);

watch(
  () => files.value.map((f) => f.id).join("|"),
  () => {
    const existing = new Set(files.value.map((f) => f.id));
    checkedFileIds.value = new Set([...checkedFileIds.value].filter((id) => existing.has(id)));
  }
);

function toggleFileChecked(fileId: string) {
  const next = new Set(checkedFileIds.value);
  if (next.has(fileId)) {
    next.delete(fileId);
  } else {
    next.add(fileId);
  }
  checkedFileIds.value = next;
}

async function processChecked() {
  if (!item.value || checkedCount.value === 0) return;
  const checked = files.value.filter((f) => checkedFileIds.value.has(f.id));
  const fileIds = processableIds(checked);
  if (fileIds.length === 0) {
    notifyWarning("所选文件的文字都已就绪；如需重来请在该文件页点「重新处理原件」。", { title: "无需处理" });
    return;
  }
  try {
    await processItemFiles(item.value.id, { fileIds });
    checkedFileIds.value = new Set();
  } catch (error) {
    notifyError(error instanceof Error ? error.message : "处理失败", { title: "处理失败" });
  }
}

async function deleteChecked() {
  if (!item.value || checkedCount.value === 0) return;
  const count = checkedCount.value;
  const ok = await confirm({
    title: `删除所选 ${count} 份文件？`,
    content: "将删除原件与这些文件的识别文本、检索索引。此操作不可逆。",
    danger: true
  });
  if (!ok) return;
  try {
    await batchDeleteItemFiles(item.value.id, [...checkedFileIds.value]);
    checkedFileIds.value = new Set();
    notifySuccess(`已删除 ${count} 份文件。`, { title: "已删除" });
  } catch (error) {
    notifyError(error instanceof Error ? error.message : "删除失败", { title: "删除失败" });
  }
}

const canProcessAll = computed(() => summary.value.uploaded > 0 || summary.value.failed > 0);

// ───────── 轮询(OCR + 结构化/向量化,任意在飞即跑)─────────
const anyInFlight = computed(() => {
  if (files.value.some((f) => f.status === "processing")) return true;
  return Object.values(pipelineByFile.value).some(
    (p) => p.structuring.status === "processing" || p.embedding.status === "processing"
  );
});
let pollTimer: ReturnType<typeof setTimeout> | null = null;
// Backoff so a dependency outage doesn't turn the poller into a fixed-rate
// hammer. Progress no longer depends on this poll — the server-side reconciler
// drives jobs regardless — so on repeated failure we widen the interval and
// surface a single "temporarily unavailable" notice instead of spamming.
const POLL_BASE_MS = 4000;
const POLL_MAX_MS = 60000;
let pollBackoffMs = POLL_BASE_MS;
let pollFailures = 0;
const pollDegraded = ref(false);
function stopPolling() {
  if (pollTimer) {
    clearTimeout(pollTimer);
    pollTimer = null;
  }
}
function startPolling() {
  stopPolling();
  const startedAt = Date.now();
  const maxMs = 30 * 60 * 1000;
  pollBackoffMs = POLL_BASE_MS;
  pollFailures = 0;
  const tick = async () => {
    pollTimer = null;
    const id = itemId.value;
    if (!id || Date.now() - startedAt > maxMs) return;
    let ok = true;
    try {
      const [, pipe] = await Promise.all([syncItemProcessing(id), syncItemPipeline(id)]);
      ok = pipe.ok;
    } catch {
      ok = false;
    }
    if (ok) {
      pollFailures = 0;
      pollBackoffMs = POLL_BASE_MS;
      if (pollDegraded.value) {
        pollDegraded.value = false;
        notifySuccess("处理服务已恢复，正在继续。", { title: "已恢复" });
      }
    } else {
      pollFailures += 1;
      pollBackoffMs = Math.min(pollBackoffMs * 2, POLL_MAX_MS);
      if (!pollDegraded.value && pollFailures >= 2) {
        pollDegraded.value = true;
        notifyWarning("处理服务暂时不可用，系统会在后台自动重试，你可以先离开此页。", {
          title: "稍后自动重试"
        });
      }
    }
    if (anyInFlight.value) pollTimer = setTimeout(() => void tick(), ok ? POLL_BASE_MS : pollBackoffMs);
  };
  pollTimer = setTimeout(() => void tick(), 3000);
}
// 「处理完成」提示:处理中→完成的下降沿弹一次右上角通知。切换条目也会让
// anyInFlight 抖动,靠 processingItemId 比对当前条目,把切换和真正完成区分开。
let processingItemId: string | null = null;
function announceItemCompletion() {
  const it = item.value;
  if (!it) return;
  const title = it.title || "资料";
  const failed = files.value.some((f) => {
    const p = pipelineByFile.value[f.id];
    return f.status === "failed" || p?.structuring.status === "failed" || p?.embedding.status === "failed";
  });
  if (failed) {
    notifyError(`《${title}》处理未完成,有文件失败。`, { title: "处理失败" });
  } else if (it.retrievable) {
    notifySuccess(`《${title}》已入库,可检索了。`, { title: "已入库" });
  } else {
    notifySuccess(`《${title}》文字已就绪。`, { title: "处理完成" });
  }
}
watch([itemId, anyInFlight], ([id, running], [, wasRunning]) => {
  if (running) {
    if (pollTimer === null) startPolling();
    processingItemId = id; // 处理期间始终指向当前条目
    return;
  }
  stopPolling();
  if (wasRunning && processingItemId && processingItemId === id) announceItemCompletion();
  processingItemId = null;
});
onBeforeUnmount(stopPolling);

// ───────── 校对 ─────────
const proofreadText = ref("");
const proofLoadingFor = ref<string | null>(null);
const proofSaving = ref(false);
// 校对是学者最耗时的工作,未保存的修改绝不允许静默丢失:切文件、离开页面、
// 关浏览器都要先过确认(保存并继续 / 放弃修改 / 留下)。
const proofDirty = ref(false);
const unsavedDialogOpen = ref(false);
const pendingFileId = ref<string | null>(null);
const pendingRoutePath = ref<string | null>(null);
// 校对/编辑是重活,在独立的全屏界面里做;工作台内容区永远是阅读态。
const proofreadOpen = ref(false);
const pendingCloseProofread = ref(false);
function openProofread() {
  proofreadOpen.value = true;
}
function closeProofread() {
  if (proofDirty.value) {
    pendingCloseProofread.value = true;
    unsavedDialogOpen.value = true;
    return;
  }
  proofreadOpen.value = false;
}

// 选中一个「文本就绪」文件时载入它的全文供编辑。带 race 保护:载入回来时
// 若已切到别的文件就丢弃。
watch(
  () => (selectedFile.value && selectedStage.value === "text_ready" ? selectedFile.value.id : null),
  async (fileId) => {
    if (!fileId || !item.value) {
      proofreadText.value = "";
      proofDirty.value = false;
      return;
    }
    proofLoadingFor.value = fileId;
    try {
      const text = await loadFileText(item.value.id, fileId);
      if (selectedFile.value?.id === fileId) {
        proofreadText.value = text;
        proofDirty.value = false;
      }
    } catch {
      if (selectedFile.value?.id === fileId) {
        proofreadText.value = "";
        proofDirty.value = false;
      }
    } finally {
      if (proofLoadingFor.value === fileId) proofLoadingFor.value = null;
    }
  },
  { immediate: true }
);

async function saveProof(markProofread: boolean) {
  if (!item.value || !selectedFile.value) return;
  proofSaving.value = true;
  try {
    await saveProofread(item.value.id, selectedFile.value.id, proofreadText.value, markProofread);
    proofDirty.value = false;
    notifySuccess(markProofread ? "校对已完成" : "草稿已保存", { title: "已保存" });
  } catch (error) {
    notifyError(error instanceof Error ? error.message : "保存失败", { title: "保存失败" });
  } finally {
    proofSaving.value = false;
  }
}

// 左栏点文件先过这里:有未保存校对时弹确认,确认后才真正切换。
function requestSelectFile(fileId: string) {
  if (fileId === selectedFile.value?.id) return;
  if (proofDirty.value) {
    pendingFileId.value = fileId;
    unsavedDialogOpen.value = true;
    return;
  }
  selectedFileId.value = fileId;
}

function proceedPendingNavigation() {
  unsavedDialogOpen.value = false;
  if (pendingCloseProofread.value) {
    pendingCloseProofread.value = false;
    proofreadOpen.value = false;
  }
  if (pendingFileId.value) {
    selectedFileId.value = pendingFileId.value;
    pendingFileId.value = null;
    proofreadOpen.value = false;
  }
  if (pendingRoutePath.value) {
    const path = pendingRoutePath.value;
    pendingRoutePath.value = null;
    void router.push(path);
  }
}

async function unsavedSaveAndContinue() {
  await saveProof(false);
  if (!proofDirty.value) proceedPendingNavigation();
}

function unsavedDiscard() {
  proofDirty.value = false;
  proceedPendingNavigation();
}

function unsavedStay() {
  unsavedDialogOpen.value = false;
  pendingFileId.value = null;
  pendingRoutePath.value = null;
  pendingCloseProofread.value = false;
}

onBeforeRouteLeave((to) => {
  if (!proofDirty.value) return true;
  pendingRoutePath.value = to.fullPath;
  unsavedDialogOpen.value = true;
  return false;
});

// 浏览器刷新 / 关闭只能用原生提示兜底。
function onBeforeUnload(event: BeforeUnloadEvent) {
  if (proofDirty.value) {
    event.preventDefault();
  }
}
onMounted(() => window.addEventListener("beforeunload", onBeforeUnload));
onBeforeUnmount(() => window.removeEventListener("beforeunload", onBeforeUnload));

// ───────── 资料元数据(资料级)─────────
const META_TYPES: { value: LibraryItemType; label: string }[] = [
  { value: "document", label: "文档" },
  { value: "image", label: "图片" },
  { value: "audio", label: "音频" },
  { value: "video", label: "视频" },
  { value: "data", label: "数据" },
  { value: "note", label: "笔记" },
  { value: "archive", label: "档案" },
  { value: "web", label: "网页" }
];
// 朝代/四部分类/文献性质用受控词表(与 dp 著录一致);回灌值超出词表时
// 模板里动态补一个 option,不丢用户/系统已有的值。
// 朝代是多选标签:跨朝代文献勾选多个,不再有「跨多个朝代」占位选项。
const META_DYNASTIES: readonly string[] = HISTORICAL_DYNASTIES;
const META_CATEGORIES: readonly string[] = ["经部", "史部", "子部", "集部", "丛书部", "近现代研究", "其他"];
const META_DOC_TYPES: readonly string[] = ["史料", "学术专著", "学术论文", "工具书", "教材", "文学作品", "资料汇编", "其他"];

const metaForm = reactive({
  title: "",
  type: "document" as LibraryItemType,
  author: "",
  date: "",
  // 年代区间列表(公元年,负=公元前),与 date 展示文本由 ChineseDatePicker 同步。
  dateRanges: null as ResolvedYearRange[] | null,
  tags: "",
  dynasties: [] as string[],
  category: "",
  docType: "",
  abstract: "",
  keywords: "",
  publicationYear: "",
  publisher: "",
  edition: ""
});
const metaSaving = ref(false);

// 只在切换到另一条资料时重填表单。轮询会不断 replaceItem(对象身份变化),
// 若按对象 watch,用户打字打到一半就会被存量值冲掉。
function fillMetaForm() {
  const it = item.value;
  if (!it) return;
  metaForm.title = it.title;
  metaForm.type = it.type;
  metaForm.author = it.author ?? "";
  metaForm.date = it.date ?? "";
  metaForm.dateRanges = it.dateRanges ? it.dateRanges.map((r) => ({ ...r })) : null;
  metaForm.tags = (it.tags ?? []).join("、");
  metaForm.dynasties = [...(it.dynasties ?? [])];
  metaForm.category = it.category ?? "";
  metaForm.docType = it.docType ?? "";
  metaForm.abstract = it.abstract ?? "";
  metaForm.keywords = (it.keywords ?? []).join("、");
  metaForm.publicationYear = it.publicationYear ?? "";
  metaForm.publisher = it.publisher ?? "";
  metaForm.edition = it.edition ?? "";
}

// 著录:AI 判读文献,填 著者/朝代/年代/分类/性质/摘要/关键词。首次著录(书目卡
// 为空)直接跑、不吓人;已有著录时才是"重新著录"、会覆盖,需确认。
const recatalogBusy = ref(false);
async function runRecatalog() {
  const f = selectedFile.value;
  if (!f || !item.value) return;
  if (!catalogIsEmpty.value) {
    const ok = await confirm({
      title: "重新著录？",
      content: "由 AI 重新判读这部文献并覆盖:著者、朝代、年代、分类、文献性质、摘要、关键词。题名、出版信息与标签不受影响。",
      danger: true
    });
    if (!ok) return;
  }
  recatalogBusy.value = true;
  try {
    await recatalogItem(item.value.id, f.id);
    fillMetaForm();
    notifySuccess("著录已更新", { title: catalogIsEmpty.value ? "已著录" : "已重新著录" });
  } catch (error) {
    notifyError(error instanceof Error ? error.message : "著录失败", { title: "失败" });
  } finally {
    recatalogBusy.value = false;
  }
}

// 取消 = 放弃修改回到记录(有未保存修改先确认);保存 = 存完自动回到记录。
async function cancelCatalogEdit() {
  if (metaDirty.value) {
    const ok = await confirm({
      title: "放弃著录修改？",
      content: "表单里未保存的修改将丢失。",
      danger: true
    });
    if (!ok) return;
    fillMetaForm();
  }
  catalogEditing.value = false;
}

watch(
  () => item.value?.id,
  () => fillMetaForm(),
  { immediate: true }
);

// ───────── 所属集合(即改即存,不走「保存」按钮)─────────
const mineCollections = computed(() => collections.value.filter((c) => c.scope === "mine"));
const collectionSelect = ref<string>("");

watch(
  () => [item.value?.id, item.value?.collectionId] as const,
  () => {
    collectionSelect.value = item.value?.collectionId ?? "";
  },
  { immediate: true }
);

async function changeCollection() {
  const target = collectionSelect.value || null;
  if (!item.value || (item.value.collectionId ?? null) === target) return;
  try {
    await moveItemsToCollection([item.value.id], target);
    const name = target ? mineCollections.value.find((c) => c.id === target)?.name : null;
    notifySuccess(name ? `已归入“${name}”。` : "已移出集合。", { title: "归档已更新" });
  } catch {
    collectionSelect.value = item.value.collectionId ?? "";
    notifyError("移动失败，请稍后重试。", { title: "移动失败" });
  }
}

// 年代区间的规范化序列化:Postgres jsonb 不保键序,固定键序比较避免刚加载就误判脏。
function dateRangesKey(list: ResolvedYearRange[] | null | undefined): string {
  return JSON.stringify(list ?? null, ["yearStart", "yearEnd"]);
}

const metaDirty = computed(() => {
  const it = item.value;
  if (!it) return false;
  return (
    metaForm.title !== it.title ||
    metaForm.type !== it.type ||
    metaForm.author !== (it.author ?? "") ||
    metaForm.date !== (it.date ?? "") ||
    dateRangesKey(metaForm.dateRanges) !== dateRangesKey(it.dateRanges) ||
    metaForm.tags !== (it.tags ?? []).join("、") ||
    metaForm.dynasties.join("、") !== (it.dynasties ?? []).join("、") ||
    metaForm.category !== (it.category ?? "") ||
    metaForm.docType !== (it.docType ?? "") ||
    metaForm.abstract !== (it.abstract ?? "") ||
    metaForm.keywords !== (it.keywords ?? []).join("、") ||
    metaForm.publicationYear !== (it.publicationYear ?? "") ||
    metaForm.publisher !== (it.publisher ?? "") ||
    metaForm.edition !== (it.edition ?? "")
  );
});

function splitListInput(value: string): string[] {
  return value
    .split(/[，,、]/)
    .map((t) => t.trim())
    .filter(Boolean);
}

async function saveMeta() {
  if (!item.value || !metaDirty.value) return;
  metaSaving.value = true;
  try {
    await updateItemMeta(item.value.id, {
      title: metaForm.title.trim() || item.value.title,
      type: metaForm.type,
      author: metaForm.author.trim() || null,
      date: metaForm.date.trim() || null,
      dateRanges: metaForm.dateRanges,
      tags: splitListInput(metaForm.tags),
      dynasties: metaForm.dynasties,
      category: metaForm.category.trim() || null,
      docType: metaForm.docType.trim() || null,
      abstract: metaForm.abstract.trim() || null,
      keywords: splitListInput(metaForm.keywords),
      publicationYear: metaForm.publicationYear.trim() || null,
      publisher: metaForm.publisher.trim() || null,
      edition: metaForm.edition.trim() || null
    });
    notifySuccess("著录已保存", { title: "已保存" });
    catalogEditing.value = false;
  } catch (error) {
    notifyError(error instanceof Error ? error.message : "保存失败", { title: "保存失败" });
  } finally {
    metaSaving.value = false;
  }
}

// ───────── 阅读态:结构化后按目录读,未结构化读平文本 ─────────
const reader = reactive<{ loading: boolean; nodes: StructureNode[]; forFile: string | null }>({
  loading: false,
  nodes: [],
  forFile: null
});
const readerChapterId = ref<string | null>(null);

watch(
  () => {
    const f = selectedFile.value;
    if (!f || selectedStage.value !== "text_ready" || !item.value) return null;
    return pipelineByFile.value[f.id]?.structuring.status === "succeeded" ? f.id : null;
  },
  async (fileId) => {
    if (!fileId || !item.value) {
      reader.nodes = [];
      reader.forFile = null;
      readerChapterId.value = null;
      return;
    }
    if (reader.forFile === fileId && reader.nodes.length > 0) return;
    reader.loading = true;
    try {
      const res = await fetchFileStructure(item.value.id, fileId);
      if (selectedFile.value?.id === fileId) {
        reader.nodes = res.nodes;
        reader.forFile = fileId;
        readerChapterId.value = res.nodes.find((n) => n.isLeaf)?.id ?? null;
      }
    } catch {
      if (selectedFile.value?.id === fileId) {
        reader.nodes = [];
        reader.forFile = fileId;
      }
    } finally {
      reader.loading = false;
    }
  },
  { immediate: true }
);

// 目录 = 叶子章节(当前结构树为单层;层级树上线后这里换成树形渲染)。
const readerChapters = computed(() => reader.nodes.filter((n) => n.isLeaf));
const readerChapter = computed(
  () => readerChapters.value.find((n) => n.id === readerChapterId.value) ?? readerChapters.value[0] ?? null
);
const readerIndex = computed(() => (readerChapter.value ? readerChapters.value.indexOf(readerChapter.value) : -1));
function readerGo(delta: number) {
  const next = readerChapters.value[readerIndex.value + delta];
  if (next) readerChapterId.value = next.id;
}

// 未结构化的平文本阅读:超长截断展示,完整按目录读要等结构化。
const FLAT_READ_MAX_CHARS = 200_000;
const flatReadText = computed(() => {
  const t = proofreadText.value;
  if (t.length <= FLAT_READ_MAX_CHARS) return t;
  return `${t.slice(0, FLAT_READ_MAX_CHARS)}\n\n……(全文 ${t.length.toLocaleString()} 字,此处展示开头。结构化后可按目录完整阅读。)`;
});

// ───────── 预览 ─────────
type PreviewKind = "image" | "pdf" | "text" | "none";
function previewKind(file: LibraryItemFile | null): PreviewKind {
  if (!file) return "none";
  const mime = (file.mimeType ?? "").toLowerCase();
  const name = file.name.toLowerCase();
  if (mime.startsWith("image/") || /\.(png|jpe?g|gif|webp|bmp)$/.test(name)) return "image";
  if (mime === "application/pdf" || name.endsWith(".pdf")) return "pdf";
  if (mime.startsWith("text/") || /\.(txt|md|markdown|html?|csv)$/.test(name)) return "text";
  return "none";
}
const previewUrl = computed(() =>
  item.value && selectedFile.value ? libraryFilePreviewUrl(item.value.id, selectedFile.value.id) : ""
);

// 文本类原件直接展示内容——txt 的"原件"就是文字本身。取原始字节在浏览器里
// 按服务端同一策略解码(严格 UTF-8,失败退 GB18030,浏览器原生支持),GBK
// 老文件也不乱码。超长只展示开头,预览足够、想全文有校对页。
const TEXT_PREVIEW_MAX_CHARS = 200_000;
const textPreview = ref<string | null>(null);
const textPreviewLoading = ref(false);
watch(
  () => selectedFile.value?.id,
  async () => {
    textPreview.value = null;
    const file = selectedFile.value;
    if (!file || previewKind(file) !== "text" || !item.value) return;
    textPreviewLoading.value = true;
    try {
      const res = await fetch(libraryFilePreviewUrl(item.value.id, file.id), { credentials: "include" });
      const buf = await res.arrayBuffer();
      let decoded: string;
      try {
        decoded = new TextDecoder("utf-8", { fatal: true }).decode(buf);
      } catch {
        decoded = new TextDecoder("gb18030").decode(buf);
      }
      textPreview.value =
        decoded.length > TEXT_PREVIEW_MAX_CHARS
          ? `${decoded.slice(0, TEXT_PREVIEW_MAX_CHARS)}\n……(预览截断,全文见校对页)`
          : decoded;
    } catch {
      textPreview.value = null;
    } finally {
      textPreviewLoading.value = false;
    }
  },
  { immediate: true }
);

// ───────── 内容视图:正文 / 原件 / 著录 ─────────
// 一条文献的三个面向,内容区一次显示一个,页头与面板头的入口切换它。
type ContentView = "catalog" | "text" | "original";
// 打开一部文献,第一眼是总览(书目著录),再进正文或原件。
const contentView = ref<ContentView>("catalog");
// 著录页签两态:默认书目卡(展示),点「编辑」才是表单。
const catalogEditing = ref(false);
watch(
  () => item.value?.id,
  () => {
    contentView.value = "catalog";
    catalogEditing.value = false;
  }
);
// 切换文件不重置视图(著录是资料级的);仅当停在对该文件无效的「正文」时退回原件。
watch(selectedFileId, () => {
  if (contentView.value === "text" && selectedStage.value !== "text_ready") {
    contentView.value = "original";
  }
});
// 文字就绪的瞬间,还停在原件视图的话自动切到正文(在著录页则不打扰)。
watch(selectedStage, (st, was) => {
  if (st === "text_ready" && was && was !== "text_ready" && contentView.value === "original") {
    contentView.value = "text";
  }
});
// 结构化完成的瞬间:把用户带到正文,让他查看目录/正文、决定是否入库(review→commit)。
// 只从原件切过去,不打断正在看/编辑著录的人。
watch(structuringDone, (done, was) => {
  if (done && !was && contentView.value === "original") {
    contentView.value = "text";
  }
});
// 展示态 = 著录记录(字段式,图书馆目录记录的读法)。页头已有大字题名与
// 简要行,这里不再重复"封面",只给完整字段。
// 著录字段:展示与编辑共用同一张列表、同一个顺序——编辑只是把值换成输入框。
// 年代/朝代是专用控件(纪年级联选择、朝代多选标签),其余走通用输入框。
type CatalogTextKey =
  | "title" | "type" | "author" | "category"
  | "docType" | "edition" | "publisher" | "publicationYear"
  | "keywords" | "tags" | "abstract";
type CatalogFieldKey = CatalogTextKey | "date" | "dynasties";
type CatalogField =
  | {
      key: CatalogTextKey;
      label: string;
      kind: "text" | "select" | "textarea";
      options?: Array<{ value: string; label: string }>;
      placeholder?: string;
    }
  | { key: "date"; label: string; kind: "date" }
  | { key: "dynasties"; label: string; kind: "dynasties" };
const catalogFields = computed<CatalogField[]>(() => {
  const vocab = (list: readonly string[], current: string) => [
    { value: "", label: "未著录" },
    ...(current && !list.includes(current) ? [{ value: current, label: current }] : []),
    ...list.map((v) => ({ value: v, label: v }))
  ];
  return [
    { key: "title", label: "题名", kind: "text" },
    { key: "type", label: "类型", kind: "select", options: META_TYPES.map((t) => ({ value: t.value, label: t.label })) },
    { key: "author", label: "著者", kind: "text", placeholder: "著者 / 编者" },
    { key: "dynasties", label: "朝代", kind: "dynasties" },
    { key: "date", label: "年代", kind: "date" },
    { key: "category", label: "分类", kind: "select", options: vocab(META_CATEGORIES, metaForm.category) },
    { key: "docType", label: "文献性质", kind: "select", options: vocab(META_DOC_TYPES, metaForm.docType) },
    { key: "edition", label: "版本 / 底本", kind: "text", placeholder: "如「中华书局点校本」" },
    { key: "publisher", label: "出版者", kind: "text" },
    { key: "publicationYear", label: "出版年", kind: "text" },
    { key: "keywords", label: "关键词", kind: "text", placeholder: "顿号或逗号分隔" },
    { key: "tags", label: "标签", kind: "text", placeholder: "顿号或逗号分隔" },
    { key: "abstract", label: "摘要", kind: "textarea" }
  ];
});

// 查看态下即使为空也保留成一行(给「未著录」占位)的字段:朝代/年代这对时间字段
// 是文献定位的骨架,空着也该让人看到该补,而不是整行消失。其余空字段仍隐藏。
const ALWAYS_SHOW_CATALOG = new Set<CatalogFieldKey>(["dynasties", "date"]);

// 朝代两级选择:大朝代(10 档)平铺,可展开的大朝代点开后选小朝代(具体朝代)。
// dynasties 标签里大小混存;每个 tag 都能解析成年代区间(dynastyTagRange)。
function fineOf(bucket: string): string[] {
  return DYNASTY_PERIOD_GROUPS[bucket] ?? [];
}
function hasFine(bucket: string): boolean {
  return fineOf(bucket).length > 0;
}
// 展开中的大朝代(显示其小朝代那一排)。
const expandedBuckets = reactive(new Set<string>());
function toggleBucketExpand(bucket: string) {
  if (expandedBuckets.has(bucket)) expandedBuckets.delete(bucket);
  else expandedBuckets.add(bucket);
}
// 既不是大档、也不是任何大档下的小朝代 —— 回灌/历史遗留的自定义值,单列保留不丢。
const KNOWN_DYNASTY_TAGS = new Set<string>([
  ...META_DYNASTIES,
  ...META_DYNASTIES.flatMap((b) => fineOf(b))
]);
const customDynastyTags = computed(() => metaForm.dynasties.filter((d) => !KNOWN_DYNASTY_TAGS.has(d)));
// 大朝代与其小朝代互斥:选小朝代自动去掉父档、选大朝代自动去掉旗下小朝代——
// 否则大档的宽区间会盖过小朝代,年代看不出收窄。
function toggleDynasty(name: string) {
  const arr = metaForm.dynasties;
  const idx = arr.indexOf(name);
  if (idx >= 0) {
    arr.splice(idx, 1);
    return;
  }
  const drop = (n: string) => {
    const i = arr.indexOf(n);
    if (i >= 0) arr.splice(i, 1);
  };
  if (hasFine(name)) {
    // 选的是大朝代 → 去掉它旗下已选的小朝代
    fineOf(name).forEach(drop);
  } else {
    // 选的是小朝代 → 去掉它的大朝代父档
    const parent = META_DYNASTIES.find((b) => fineOf(b).includes(name));
    if (parent) drop(parent);
  }
  arr.push(name);
}
// 展示值取已保存的条目字段(编辑中的草稿只活在输入框里)。
function catalogDisplayValue(key: CatalogFieldKey): string {
  const it = item.value;
  if (!it) return "";
  switch (key) {
    case "title": return it.title ?? "";
    case "type": return META_TYPES.find((t) => t.value === it.type)?.label ?? "";
    case "author": return it.author ?? "";
    case "dynasties": return (it.dynasties ?? []).join("、");
    case "date":
      return it.date ?? "";
    case "category": return it.category ?? "";
    case "docType": return it.docType ?? "";
    case "edition": return it.edition ?? "";
    case "publisher": return it.publisher ?? "";
    case "publicationYear": return it.publicationYear ?? "";
    case "keywords": return (it.keywords ?? []).join("、");
    case "tags": return (it.tags ?? []).join("、");
    case "abstract": return it.abstract ?? "";
  }
}

// 展示态书目卡是否空白(决定给引导还是给卡片)。
const catalogIsEmpty = computed(() => {
  const it = item.value;
  if (!it) return true;
  return !(
    it.author || it.date || (it.dynasties?.length ?? 0) > 0 || it.category || it.docType || it.source ||
    it.abstract || (it.keywords?.length ?? 0) > 0 || (it.tags?.length ?? 0) > 0 ||
    it.edition || it.publisher || it.publicationYear
  );
});

function openCatalogEdit() {
  contentView.value = "catalog";
  catalogEditing.value = true;
}
// 著录式的一行:著者 · 年代(或朝代) · 分类 · 集合。只显示有值的段。
const byline = computed(() => {
  const it = item.value;
  if (!it) return "";
  const parts = [
    it.author?.trim() || "",
    (it.dynasties ?? []).join("、") || it.date?.trim() || "",
    it.category?.trim() || "",
    it.docType?.trim() || ""
  ].filter(Boolean);
  const coll = mineCollections.value.find((c) => c.id === it.collectionId)?.name;
  if (coll) parts.push(coll);
  return parts.join(" · ");
});

// 文件条圆点:颜色即状态(红=失败,琥珀=进行中,绿=已入库,灰=其余)。
function fileDotClass(file: LibraryItemFile): string {
  const stage = fileStage(file);
  if (stage === "failed") return "bg-rose-500";
  const pipe = pipelineByFile.value[file.id];
  if (
    stage === "processing" ||
    pipe?.structuring.status === "processing" ||
    pipe?.embedding.status === "processing"
  ) {
    return "bg-amber-400 animate-pulse";
  }
  if (pipe?.embedding.status === "succeeded") return "bg-emerald-500";
  return "bg-stone-300";
}
</script>

<template>
  <div class="flex h-full min-h-0 flex-col bg-[#f7f5f1]">
    <input ref="fileInput" type="file" class="hidden" multiple @change="onFilePicked" />

    <!-- ① 页头 = 著录卡:这一页首先是"这部书",其次才是文件与处理。 -->
    <header class="shrink-0 border-b border-stone-200 bg-white px-5 py-3">
      <div class="flex items-center gap-3">
        <button
          type="button"
          class="grid h-7 w-7 shrink-0 place-items-center rounded-md text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700"
          title="返回资料库"
          @click="router.push({ name: 'library-all-items' })"
        >
          <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6" /></svg>
        </button>
        <div class="min-w-0 flex-1">
          <h1 class="truncate font-serif text-[19px] leading-snug text-stone-900" style="font-family: 'Songti SC', 'Noto Serif SC', serif;">
            {{ item ? item.title : "新资料" }}
          </h1>
          <p class="mt-0.5 truncate text-[12px] text-stone-500">
            <template v-if="byline">{{ byline }}</template>
            <button
              v-else-if="item"
              type="button"
              class="text-stone-400 underline-offset-2 transition-colors hover:text-stone-700 hover:underline"
              @click="openCatalogEdit"
            >尚未著录 —— 补全书名、著者、年代</button>
          </p>
        </div>
        <div class="flex shrink-0 items-center gap-2">
          <button
            type="button"
            class="inline-flex h-8 items-center gap-1.5 rounded-md bg-stone-800 px-3 text-[13px] text-stone-50 transition-colors hover:bg-stone-900 disabled:opacity-50"
            :disabled="uploading"
            @click="pickFile"
          >
            <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14" /><path d="M5 12h14" /></svg>
            {{ uploadButtonText }}
          </button>
        </div>
      </div>
    </header>

    <!-- 空状态 -->
    <div v-if="!selectedFile" class="flex flex-1 flex-col items-center justify-center px-5 pb-16 text-center">
      <div class="mb-3 grid h-12 w-12 place-items-center rounded-full bg-stone-100 text-stone-400">
        <svg class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" /><path d="M14 2v6h6" /></svg>
      </div>
      <p class="max-w-md text-[14px] leading-6 text-stone-600">上传后点「结构化」,系统会自动提取文字并整理章节(扫描件自动 OCR);再著录,查看结果满意后点「入库」,即可在探索中检索。</p>
      <button type="button" class="mt-4 h-9 rounded-md bg-stone-800 px-4 text-[13px] text-stone-50 hover:bg-stone-900" @click="pickFile">上传文件</button>
    </div>

    <template v-else>
      <!-- ② 文件条:一部资料的几册几卷。单文件时不出现。 -->
      <div v-if="files.length > 1" class="shrink-0 border-b border-stone-200 bg-white px-5">
        <div class="flex items-center gap-1 overflow-x-auto py-1.5">
          <div
            v-for="file in files"
            :key="file.id"
            class="group flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1.5 transition-colors"
            :class="file.id === selectedFile.id ? 'border-stone-300 bg-[#fbfaf7] text-stone-900' : 'border-transparent text-stone-500 hover:bg-stone-50'"
            :title="`${file.name} · ${fileStatusLabel[file.status ?? 'uploaded']}`"
            @click="requestSelectFile(file.id)"
          >
            <input
              type="checkbox"
              class="h-3 w-3 shrink-0 accent-[#9c2b1f] transition-opacity"
              :class="checkedCount > 0 || checkedFileIds.has(file.id) ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'"
              :checked="checkedFileIds.has(file.id)"
              aria-label="选择文件"
              @click.stop
              @change="toggleFileChecked(file.id)"
            />
            <span class="h-1.5 w-1.5 shrink-0 rounded-full" :class="fileDotClass(file)"></span>
            <span class="max-w-[180px] truncate text-[12.5px]">{{ file.name }}</span>
          </div>
          <div v-if="checkedCount > 0" class="ml-auto flex shrink-0 items-center gap-2 pl-3 text-[12px]">
            <span class="text-stone-500">已选 {{ checkedCount }}</span>
            <button type="button" class="rounded-md border border-rose-200 px-2 py-1 text-rose-600 transition-colors hover:bg-rose-50" @click="deleteChecked">删除所选</button>
            <button type="button" class="text-stone-400 transition-colors hover:text-stone-700" @click="checkedFileIds = new Set()">取消</button>
          </div>
        </div>
      </div>

      <!-- ③ 状态带:当前文件走到哪、现在该干嘛。文件状态只在这一条里说话。 -->
      <div class="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-stone-200 bg-white px-5 py-2">
        <span class="flex min-w-0 max-w-[240px] items-center gap-1.5 text-[12px] text-stone-500">
          <MaterialFileIcon class="h-3.5 w-3.5 shrink-0 text-stone-400" :type="item?.type ?? 'document'" />
          <span class="truncate" :title="selectedFile.name">{{ selectedFile.name }}</span>
        </span>
        <PipelineStatusBar
          class="shrink-0"
          :ocr-status="selectedFile.status"
          :condition="selectedFile.condition"
          :cataloged="!catalogIsEmpty"
          :cataloging-active="recatalogBusy"
          :structuring="pipelineByFile[selectedFile.id]?.structuring"
          :embedding="pipelineByFile[selectedFile.id]?.embedding"
        />
        <span
          v-if="fileAction?.message"
          class="flex min-w-0 items-center gap-1.5 text-[12.5px] leading-5"
          :class="ACTION_TONE[fileAction.tone]"
        >
          <svg v-if="fileAction.spin" class="h-3.5 w-3.5 shrink-0 animate-spin text-stone-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12a9 9 0 1 1-6.2-8.6" /></svg>
          <span class="min-w-0">{{ fileAction.message }}</span>
        </span>
        <div class="ml-auto flex shrink-0 items-center gap-2">
          <!-- 一个文件当前可做的动作:著录 / 结构化 / 自动 / 入库 …… 全在这里。 -->
          <button
            v-for="(act, i) in fileAction?.actions ?? []"
            :key="`${act.label}-${i}`"
            type="button"
            class="h-8 px-3.5 text-[12.5px] transition-colors disabled:opacity-50"
            :class="act.kind === 'solid'
              ? 'rounded-md bg-stone-800 text-stone-50 hover:bg-stone-900'
              : 'rounded-md border border-stone-200 bg-white text-stone-600 hover:bg-stone-50'"
            :disabled="actionBusy"
            @click="act.run"
          >{{ act.label }}</button>
          <button
            type="button"
            class="grid h-8 w-8 place-items-center rounded-md text-stone-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
            title="删除文件"
            @click="removeFile(selectedFile)"
          >
            <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
          </button>
        </div>
      </div>

      <!-- ④ 内容区:一条文献的三个面向 —— 正文(结构) / 原件 / 著录。
           一次显示一个,面板头切换;右侧动作跟随当前视图。占满剩余高度,唯一滚动在内部。 -->
      <div class="min-h-0 flex-1 px-5 py-4">
        <div class="flex h-full min-h-0 flex-col overflow-hidden rounded-md border border-stone-200 bg-white">
          <!-- 视图切换 + 随视图的动作 -->
          <div class="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-stone-200 px-3.5 py-1.5">
            <nav class="flex items-center gap-1" aria-label="内容视图">
              <button
                type="button"
                class="rounded-md px-2.5 py-1.5 text-[12.5px] transition-colors"
                :class="contentView === 'catalog' ? 'bg-stone-100 font-medium text-stone-900' : 'text-stone-500 hover:text-stone-800'"
                @click="contentView = 'catalog'"
              >著录</button>
              <button
                type="button"
                class="rounded-md px-2.5 py-1.5 text-[12.5px] transition-colors disabled:cursor-not-allowed disabled:text-stone-300"
                :class="contentView === 'text' ? 'bg-stone-100 font-medium text-stone-900' : 'text-stone-500 hover:text-stone-800'"
                :disabled="selectedStage !== 'text_ready'"
                :title="selectedStage !== 'text_ready' ? '文字就绪后可读' : undefined"
                @click="contentView = 'text'"
              >正文<template v-if="readerChapters.length"> · {{ readerChapters.length }} 节</template></button>
              <button
                type="button"
                class="rounded-md px-2.5 py-1.5 text-[12.5px] transition-colors"
                :class="contentView === 'original' ? 'bg-stone-100 font-medium text-stone-900' : 'text-stone-500 hover:text-stone-800'"
                @click="contentView = 'original'"
              >原件</button>
            </nav>
            <span class="ml-auto flex items-center gap-2.5">
              <template v-if="contentView === 'text'">
                <button
                  v-if="selectedStage === 'text_ready'"
                  type="button"
                  class="h-7 rounded-md border border-stone-200 bg-white px-2.5 text-[12px] text-stone-600 transition-colors hover:bg-stone-50"
                  @click="openProofread"
                >{{ previewKind(selectedFile) === 'text' ? '编辑文本' : '校对文字' }}</button>
                <button
                  v-if="structuringDone"
                  type="button"
                  class="h-7 rounded-md border border-stone-200 bg-white px-2.5 text-[12px] text-stone-600 transition-colors hover:bg-stone-50 disabled:opacity-50"
                  :disabled="actionBusy"
                  @click="startStructuring(selectedFile)"
                >重新结构化</button>
                <!-- 入库:看过目录/正文、觉得合适后由用户主动提交检索库(review→commit)。 -->
                <button
                  v-if="canIndex"
                  type="button"
                  class="h-7 rounded-md bg-[#9c2b1f] px-3 text-[12px] text-stone-50 transition-colors hover:bg-[#86241a] disabled:opacity-50"
                  :disabled="actionBusy"
                  @click="startIndexing(selectedFile)"
                >{{ embedStatus === 'failed' ? '重试入库' : '入库' }}</button>
                <span
                  v-else-if="indexed"
                  class="inline-flex items-center gap-1 text-[12px] text-emerald-700"
                >
                  <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                  已入库
                </span>
              </template>
              <template v-else-if="contentView === 'original'">
                <a
                  :href="previewUrl"
                  :download="selectedFile.name"
                  class="inline-flex items-center gap-1 text-[11px] text-stone-400 transition-colors hover:text-stone-700"
                >
                  <svg class="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12" /><path d="m7 11 5 5 5-5" /><path d="M5 21h14" /></svg>
                  下载原件
                </a>
              </template>
              <template v-else>
                <template v-if="!catalogEditing">
                  <!-- 著录(AI)在状态带,这里只留人工「编辑」。 -->
                  <button
                    type="button"
                    class="h-7 rounded-md border border-stone-200 bg-white px-2.5 text-[12px] text-stone-600 transition-colors hover:bg-stone-50"
                    @click="catalogEditing = true"
                  >编辑</button>
                </template>
                <template v-else>
                  <button
                    type="button"
                    class="h-7 rounded-md border border-stone-200 bg-white px-2.5 text-[12px] text-stone-600 transition-colors hover:bg-stone-50"
                    @click="cancelCatalogEdit"
                  >取消</button>
                  <button
                    type="button"
                    class="h-7 rounded-md bg-stone-800 px-3 text-[12px] text-stone-50 transition-colors hover:bg-stone-900 disabled:opacity-40"
                    :disabled="!metaDirty || metaSaving"
                    @click="saveMeta"
                  >{{ metaSaving ? "保存中…" : "保存" }}</button>
                </template>
              </template>
            </span>
          </div>

          <!-- 正文:结构化后按目录读;未结构化读平文本 -->
          <template v-if="contentView === 'text'">
            <div v-if="proofLoadingFor === selectedFile.id || reader.loading" class="flex flex-1 items-center justify-center text-[12px] text-stone-400">载入正文…</div>
            <div v-else-if="readerChapters.length" class="flex min-h-0 flex-1">
              <nav class="w-[232px] shrink-0 overflow-y-auto border-r border-stone-200 bg-[#fbfaf7] py-1.5" aria-label="目录">
                <button
                  v-for="(node, i) in readerChapters"
                  :key="node.id"
                  type="button"
                  class="block w-full truncate px-3.5 py-1.5 text-left text-[12.5px] transition-colors"
                  :class="node.id === readerChapter?.id ? 'bg-white font-medium text-stone-900' : 'text-stone-500 hover:text-stone-800'"
                  :title="node.title || `第 ${i + 1} 节`"
                  @click="readerChapterId = node.id"
                >{{ node.title || `第 ${i + 1} 节` }}</button>
              </nav>
              <div class="min-h-0 flex-1 overflow-y-auto">
                <div class="mx-auto max-w-[46rem] px-6 py-6">
                  <h2 v-if="readerChapter?.title" class="mb-4 font-serif text-[17px] leading-snug text-stone-900" style="font-family: 'Songti SC', 'Noto Serif SC', serif;">{{ readerChapter.title }}</h2>
                  <div class="whitespace-pre-wrap font-serif text-[15px] leading-8 text-stone-800">{{ readerChapter?.text }}</div>
                  <div class="mt-8 flex items-center justify-between border-t border-stone-200 pt-4 text-[12.5px]">
                    <button
                      type="button"
                      class="max-w-[40%] truncate text-stone-500 transition-colors hover:text-stone-900 disabled:invisible"
                      :disabled="readerIndex <= 0"
                      @click="readerGo(-1)"
                    >‹ {{ readerChapters[readerIndex - 1]?.title || "上一节" }}</button>
                    <span class="tabular-nums text-stone-400">{{ readerIndex + 1 }} / {{ readerChapters.length }}</span>
                    <button
                      type="button"
                      class="max-w-[40%] truncate text-stone-500 transition-colors hover:text-stone-900 disabled:invisible"
                      :disabled="readerIndex >= readerChapters.length - 1"
                      @click="readerGo(1)"
                    >{{ readerChapters[readerIndex + 1]?.title || "下一节" }} ›</button>
                  </div>
                </div>
              </div>
            </div>
            <div v-else-if="proofreadText" class="min-h-0 flex-1 overflow-y-auto">
              <div class="mx-auto max-w-[46rem] whitespace-pre-wrap px-6 py-6 font-serif text-[15px] leading-8 text-stone-800">{{ flatReadText }}</div>
            </div>
            <div v-else class="flex flex-1 flex-col items-center justify-center gap-2 text-stone-400">
              <span class="text-[12px]">没有可显示的文本,可「重新结构化」后再试。</span>
            </div>
          </template>

          <!-- 原件:影像 / PDF / 文字原文 -->
          <div v-else-if="contentView === 'original'" class="flex min-h-0 flex-1 items-start justify-center overflow-auto bg-stone-50 p-3">
            <img v-if="previewKind(selectedFile) === 'image'" :src="previewUrl" :alt="selectedFile.name" class="max-w-full rounded object-contain" />
            <iframe v-else-if="previewKind(selectedFile) === 'pdf'" :src="previewUrl" class="h-full w-full rounded border-0" title="原件预览"></iframe>
            <pre v-else-if="previewKind(selectedFile) === 'text'" class="h-full w-full overflow-auto whitespace-pre-wrap rounded bg-white p-3 font-serif text-[13px] leading-6 text-stone-700">{{ textPreviewLoading ? "载入中…" : (textPreview ?? "预览载入失败，可下载原件查看") }}</pre>
            <div v-else class="flex h-full flex-col items-center justify-center gap-2 text-stone-400">
              <MaterialFileIcon class="h-5 w-5" :type="item?.type ?? 'document'" />
              <span class="text-[12px]">此类型暂不支持预览，可下载原件查看</span>
            </div>
          </div>

          <!-- 著录:整份资料的书目卡与编辑 -->
          <div v-else class="min-h-0 flex-1 overflow-y-auto p-4">
            <div class="mx-auto max-w-[46rem]">
              <!-- 著录:展示与编辑同一张字段列表、同一布局——编辑只是把值换成输入框。
                   题名/类型也在其中(页头大标题是门面,这里是完整记录)。 -->
              <dl class="divide-y divide-stone-100">
                <div
                  v-for="f in catalogFields"
                  :key="f.key"
                  v-show="catalogEditing || catalogDisplayValue(f.key) || ALWAYS_SHOW_CATALOG.has(f.key)"
                  class="flex gap-4 py-2"
                >
                  <dt class="w-24 shrink-0 pt-0.5 text-[12.5px] leading-6 text-stone-400">{{ f.label }}</dt>
                  <dd class="min-w-0 flex-1">
                    <template v-if="!catalogEditing">
                      <!-- 空值:朝代/年代这类始终显示的字段给灰色「未著录」占位,其余隐藏 -->
                      <span
                        v-if="catalogDisplayValue(f.key)"
                        class="text-[13.5px] leading-6 text-stone-800"
                        :class="f.key === 'abstract' ? 'whitespace-pre-wrap leading-7 text-stone-700' : ''"
                      >{{ catalogDisplayValue(f.key) }}</span>
                      <span v-else class="text-[13.5px] leading-6 text-stone-300">未著录</span>
                    </template>
                    <template v-else>
                      <!-- 年代:朝代纪年级联 / 公元年份 / 自由填写,统一归一化成公元年 -->
                      <ChineseDatePicker
                        v-if="f.kind === 'date'"
                        v-model:text="metaForm.date"
                        v-model:ranges="metaForm.dateRanges"
                        :dynasties="metaForm.dynasties"
                      />
                      <!-- 朝代:两级选择。大朝代平铺(可展开▾选小朝代);大小都可多选打标签 -->
                      <div v-else-if="f.kind === 'dynasties'" class="space-y-1.5 pt-0.5">
                        <!-- 大朝代 -->
                        <div class="flex flex-wrap items-center gap-1.5">
                          <span
                            v-for="d in META_DYNASTIES"
                            :key="d"
                            class="inline-flex h-6 items-stretch overflow-hidden rounded-md border transition-colors"
                            :class="
                              metaForm.dynasties.includes(d)
                                ? 'border-stone-800 bg-stone-800 text-white'
                                : 'border-stone-200 text-stone-500'
                            "
                          >
                            <button
                              type="button"
                              class="px-2 text-[12px]"
                              :class="metaForm.dynasties.includes(d) ? '' : 'hover:text-stone-700'"
                              @click="toggleDynasty(d)"
                            >{{ d }}</button>
                            <button
                              v-if="hasFine(d)"
                              type="button"
                              class="border-l px-1 text-[10px] leading-none"
                              :class="
                                metaForm.dynasties.includes(d)
                                  ? 'border-white/30 hover:bg-white/10'
                                  : 'border-stone-200 hover:bg-stone-100'
                              "
                              :title="expandedBuckets.has(d) ? '收起小朝代' : '展开小朝代'"
                              @click="toggleBucketExpand(d)"
                            >{{ expandedBuckets.has(d) ? "▴" : "▾" }}</button>
                          </span>
                          <button
                            v-if="metaForm.dynasties.length > 0"
                            type="button"
                            class="ml-1 inline-flex h-6 items-center rounded-md px-1.5 text-[12px] text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700"
                            @click="metaForm.dynasties = []"
                          >清空</button>
                        </div>
                        <!-- 展开的大朝代 → 其小朝代 -->
                        <div
                          v-for="bucket in META_DYNASTIES.filter((b) => expandedBuckets.has(b) && hasFine(b))"
                          :key="`fine-${bucket}`"
                          class="flex flex-wrap items-center gap-1.5 rounded-md bg-stone-50 px-2 py-1.5"
                        >
                          <span class="text-[11.5px] text-stone-400">{{ bucket }}·</span>
                          <button
                            v-for="fd in fineOf(bucket)"
                            :key="fd"
                            type="button"
                            class="h-5 rounded border px-1.5 text-[11.5px] transition-colors"
                            :class="
                              metaForm.dynasties.includes(fd)
                                ? 'border-stone-700 bg-stone-700 text-white'
                                : 'border-stone-200 bg-white text-stone-500 hover:border-stone-300 hover:text-stone-700'
                            "
                            @click="toggleDynasty(fd)"
                          >{{ fd }}</button>
                        </div>
                        <!-- 词表外的历史/回灌值,保留可删 -->
                        <div v-if="customDynastyTags.length" class="flex flex-wrap items-center gap-1.5">
                          <span class="text-[11.5px] text-stone-400">其他·</span>
                          <button
                            v-for="d in customDynastyTags"
                            :key="d"
                            type="button"
                            class="h-5 rounded border border-stone-700 bg-stone-700 px-1.5 text-[11.5px] text-white"
                            title="点击移除"
                            @click="toggleDynasty(d)"
                          >{{ d }} ×</button>
                        </div>
                      </div>
                      <input
                        v-else-if="f.kind === 'text'"
                        v-model="metaForm[f.key]"
                        type="text"
                        :placeholder="f.placeholder"
                        class="h-7 w-full rounded-md border border-stone-200 px-2 text-[13px] text-stone-800 outline-none focus:border-stone-300"
                      />
                      <select
                        v-else-if="f.kind === 'select'"
                        v-model="metaForm[f.key]"
                        class="h-7 w-full rounded-md border border-stone-200 bg-white px-1.5 text-[13px] text-stone-800 outline-none focus:border-stone-300"
                      >
                        <option v-for="opt in f.options" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
                      </select>
                      <textarea
                        v-else
                        v-model="metaForm[f.key]"
                        rows="3"
                        placeholder="文献内容提要"
                        class="w-full rounded-md border border-stone-200 px-2 py-1 text-[13px] leading-5 text-stone-800 outline-none focus:border-stone-300"
                      ></textarea>
                    </template>
                  </dd>
                </div>
                <!-- 来源:系统溯源,只读 -->
                <div v-if="item?.source" class="flex gap-4 py-2">
                  <dt class="w-24 shrink-0 text-[12.5px] leading-6 text-stone-400">来源</dt>
                  <dd class="min-w-0 flex-1 text-[13.5px] leading-6 text-stone-800">{{ item.source }}</dd>
                </div>
                <!-- 所属集合:即改即存(与其他字段的「保存」无关) -->
                <div v-show="catalogEditing || collectionSelect" class="flex gap-4 py-2">
                  <dt class="w-24 shrink-0 pt-0.5 text-[12.5px] leading-6 text-stone-400">所属集合</dt>
                  <dd class="min-w-0 flex-1">
                    <span v-if="!catalogEditing" class="text-[13.5px] leading-6 text-stone-800">
                      {{ mineCollections.find((c) => c.id === collectionSelect)?.name ?? "" }}
                    </span>
                    <select
                      v-else
                      v-model="collectionSelect"
                      class="h-7 w-full rounded-md border border-stone-200 bg-white px-1.5 text-[13px] text-stone-800 outline-none focus:border-stone-300"
                      @change="changeCollection"
                    >
                      <option value="">未归入集合</option>
                      <option v-for="c in mineCollections" :key="c.id" :value="c.id">{{ c.name }}</option>
                    </select>
                  </dd>
                </div>
              </dl>
              <p v-if="!catalogEditing && catalogIsEmpty" class="pt-4 text-[12.5px] leading-6 text-stone-400">
                这部文献还没有著录信息。
                <button type="button" class="text-stone-600 underline underline-offset-2 transition-colors hover:text-stone-900" @click="catalogEditing = true">补全著者、年代、分类</button>
              </p>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- 校对/编辑屏:全屏独立界面。想校对的进来,不想的永远不会见到编辑框。 -->
    <div v-if="proofreadOpen && selectedFile" class="fixed inset-0 z-[60] flex flex-col bg-[#f7f5f1]" role="dialog" aria-modal="true">
      <div class="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-stone-200 bg-white px-5 py-2.5">
        <button
          type="button"
          class="grid h-7 w-7 place-items-center rounded-md text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700"
          title="返回工作台"
          @click="closeProofread"
        >
          <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6" /></svg>
        </button>
        <span class="text-[13.5px] font-medium text-stone-800">{{ previewKind(selectedFile) === 'text' ? '编辑文本' : '校对识别文本' }}</span>
        <span class="max-w-[260px] truncate text-[12px] text-stone-400" :title="selectedFile.name">{{ selectedFile.name }}</span>
        <span v-if="proofDirty" class="text-[11px] text-amber-600">有未保存的修改</span>
        <div class="ml-auto flex items-center gap-2">
          <template v-if="previewKind(selectedFile) === 'text'">
            <button
              type="button"
              class="h-8 rounded-md bg-stone-800 px-3.5 text-[12.5px] text-stone-50 transition-colors hover:bg-stone-900 disabled:opacity-50"
              :disabled="proofSaving || !proofDirty"
              @click="saveProof(true)"
            >{{ proofSaving ? "保存中…" : "保存修改" }}</button>
          </template>
          <template v-else>
            <button
              type="button"
              class="h-8 rounded-md border border-stone-200 bg-white px-3 text-[12.5px] text-stone-600 transition-colors hover:bg-stone-50 disabled:opacity-50"
              :disabled="proofSaving"
              @click="saveProof(false)"
            >保存草稿</button>
            <button
              type="button"
              class="h-8 rounded-md bg-[#9c2b1f] px-3.5 text-[12.5px] text-stone-50 transition-colors hover:bg-[#86241a] disabled:opacity-50"
              :disabled="proofSaving"
              @click="saveProof(true)"
            >{{ proofSaving ? "保存中…" : "完成校对" }}</button>
          </template>
        </div>
      </div>
      <div class="min-h-0 flex-1 px-5 py-4">
        <div class="grid h-full min-h-0 grid-cols-1 gap-4" :class="previewKind(selectedFile) === 'text' ? '' : 'lg:grid-cols-2'">
          <div v-if="previewKind(selectedFile) !== 'text'" class="flex min-h-0 flex-col overflow-hidden rounded-md border border-stone-200 bg-white">
            <div class="flex shrink-0 items-center justify-between border-b border-stone-200 px-3.5 py-2">
              <span class="text-[12px] text-stone-500">原件影像</span>
              <a :href="previewUrl" :download="selectedFile.name" class="text-[11px] text-stone-400 transition-colors hover:text-stone-700">下载原件</a>
            </div>
            <div class="flex min-h-0 flex-1 items-start justify-center overflow-auto bg-stone-100 p-3">
              <img v-if="previewKind(selectedFile) === 'image'" :src="previewUrl" :alt="selectedFile.name" class="max-w-full rounded object-contain" />
              <iframe v-else-if="previewKind(selectedFile) === 'pdf'" :src="previewUrl" class="h-full w-full rounded border-0" title="原件预览"></iframe>
              <div v-else class="flex h-full flex-col items-center justify-center gap-2 text-stone-400">
                <MaterialFileIcon class="h-5 w-5" :type="item?.type ?? 'document'" />
                <span class="text-[12px]">此类型暂不支持预览，可下载原件查看</span>
              </div>
            </div>
          </div>
          <div class="flex min-h-0 flex-col overflow-hidden rounded-md border border-stone-200 bg-white">
            <div v-if="proofLoadingFor === selectedFile.id" class="flex flex-1 items-center justify-center text-[12px] text-stone-400">载入文本…</div>
            <textarea
              v-else
              v-model="proofreadText"
              class="min-h-0 w-full flex-1 resize-none border-0 bg-white p-4 font-serif text-[14px] leading-7 text-stone-800 outline-none"
              :placeholder="previewKind(selectedFile) === 'text' ? '文本内容' : '识别文本将载入此处,可对照左侧原件直接修改。'"
              @input="proofDirty = true"
            ></textarea>
          </div>
        </div>
      </div>
    </div>

    <!-- 未保存校对确认:保存并继续 / 放弃修改 / 留在本页 -->
    <div v-if="unsavedDialogOpen" class="fixed inset-0 z-[70] grid place-items-center bg-stone-950/30 px-4" role="dialog" aria-modal="true">
      <div class="w-full max-w-md rounded-md border border-stone-200 bg-[#fbfaf7] p-6 shadow-xl">
        <h2 class="font-serif text-xl leading-tight text-stone-950">校对内容尚未保存</h2>
        <p class="mt-3 text-sm leading-6 text-stone-500">你在识别文本里的修改还没有保存。离开前要先保存为草稿吗？</p>
        <div class="mt-6 flex flex-wrap justify-end gap-2">
          <button class="h-9 rounded-md border border-stone-200 bg-white px-3 text-sm text-stone-700 transition-colors hover:bg-stone-50" type="button" @click="unsavedStay">留在本页</button>
          <button class="h-9 rounded-md border border-rose-200 bg-white px-3 text-sm text-rose-700 transition-colors hover:bg-rose-50" type="button" @click="unsavedDiscard">放弃修改</button>
          <button class="h-9 rounded-md bg-stone-800 px-3 text-sm text-stone-50 transition-colors hover:bg-stone-900 disabled:opacity-50" type="button" :disabled="proofSaving" @click="unsavedSaveAndContinue">{{ proofSaving ? "保存中…" : "保存并继续" }}</button>
        </div>
      </div>
    </div>
  </div>
</template>
