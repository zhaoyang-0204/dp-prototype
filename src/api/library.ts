// ─────────────────────────────────────────────────────────────────────────────
// MOCK 版 api/library —— 独立原型专用。
//
// 真实应用里本文件是薄 HTTP 包装（requestJson → BFF）。这里换成**纯内存实现**：
// 种子数据 + 定时器模拟异步流水线（取文本 / 结构化 / 入库），无需后端、无需登录。
// 类型签名与真实版保持一致，store 与组件原样运行、无需改动。
// 想接真后端时，把这一个文件换回真实版即可。
// ─────────────────────────────────────────────────────────────────────────────
import type {
  LibraryCollection,
  LibraryItem,
  LibraryItemFile,
  LibraryItemType,
  LibraryScope,
  LibraryFileProcessingStatus,
  FilePipelineStatus,
  PipelinePhase,
  ResolvedYearRange,
  LibraryCollectionsResponse,
  LibraryItemsResponse,
  SystemLibraryDocumentsResponse,
  UploadLibraryItemResponse,
  CreateLibraryCollectionRequest,
  CreateLibraryCollectionResponse,
  UpdateLibraryCollectionRequest,
  UpdateLibraryCollectionResponse,
  CreateLibraryReferenceRequest,
  UploadPrecheckResponse,
  MoveLibraryItemsRequest,
  MoveLibraryItemsResponse,
  DeleteLibraryItemsRequest,
  DeleteLibraryItemsResponse,
  DeleteLibraryItemFileResponse,
  BatchDeleteLibraryItemFilesRequest,
  BatchDeleteLibraryItemFilesResponse,
  ItemPipelineResponse,
  FileCatalogResponse
} from "@ai4humanities/shared";

// ── 与真实 api/library.ts 一致的本地类型（store / 视图按这些名字 import）──────────
export interface UpdateLibraryItemMetadataRequest {
  title?: string;
  type?: LibraryItemType;
  author?: string | null;
  date?: string | null;
  dateRanges?: ResolvedYearRange[] | null;
  source?: string | null;
  tags?: string[];
  dynasties?: string[];
  category?: string | null;
  docType?: string | null;
  abstract?: string | null;
  keywords?: string[];
  publicationYear?: string | null;
  publisher?: string | null;
  edition?: string | null;
}

export type WorkbenchProcessingMethod = "auto" | "ocr_light" | "ocr_standard" | "ocr_heavy" | "skip";
export type ProcessLibraryFilesMode = "process" | "rerun";

export interface ProcessLibraryFilesRequest {
  fileIds?: string[];
  methodOverrides?: Record<string, WorkbenchProcessingMethod>;
  mode?: ProcessLibraryFilesMode;
}
export interface ProcessLibraryFilesResult {
  fileId: string;
  fileName: string;
  outcome: "queued" | "completed" | "skipped" | "failed";
  jobId?: string;
  profile?: "light" | "standard" | "heavy";
  reason: string;
}
export interface ProcessLibraryFilesResponse {
  item: LibraryItem | null;
  summary: string;
  results: ProcessLibraryFilesResult[];
  queuedCount: number;
  completedCount?: number;
  skippedCount: number;
  failedCount: number;
}

export interface SyncLibraryItemProcessingTransition {
  fileId: string;
  from: "processing";
  to: string;
  reason: string;
}
export interface SyncLibraryItemProcessingResponse {
  item: LibraryItem | null;
  inFlightCount: number;
  transitions: SyncLibraryItemProcessingTransition[];
}
export interface CancelLibraryFileProcessingResponse {
  item: LibraryItem | null;
  cancelled: boolean;
  ocrAcknowledged?: boolean;
  ocrMissing?: boolean;
  reason?: string;
}
export interface PipelineSyncResponse {
  reconciled: Array<{ dpJobId: string; outcome: string; reason: string }>;
  stillProcessing: number;
}
export interface PipelineCancelResponse {
  cancelled: boolean;
  reason?: string;
  jobs: Array<{ dpJobId: string; cancelled: boolean; reason: string }>;
}
export interface StructureNode {
  id: string;
  parentId: string | null;
  level: number;
  orderIndex: number;
  title: string;
  text: string;
  isLeaf: boolean;
}
export interface FileStructureResponse {
  status: string;
  nodes: StructureNode[];
}
export interface CollectionShareEntry {
  granteeUserId: string;
  createdAt: string;
}

// ── 小工具 ──────────────────────────────────────────────────────────────────
const OWNER = "local";
let seq = 100;
const uid = (p: string) => `${p}-${(seq += 1).toString(36)}`;
const iso = (daysAgo: number) => new Date(Date.now() - daysAgo * 86_400_000).toISOString();
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const delay = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

// ── 种子内容 ────────────────────────────────────────────────────────────────
const SHIJI_CHAPTERS: Array<{ title: string; text: string }> = [
  {
    title: "五帝本纪",
    text:
      "黄帝者，少典之子，姓公孙，名曰轩辕。生而神灵，弱而能言，幼而徇齐，长而敦敏，成而聪明。\n\n" +
      "轩辕之时，神农氏世衰。诸侯相侵伐，暴虐百姓，而神农氏弗能征。于是轩辕乃习用干戈，以征不享，诸侯咸来宾从。\n\n" +
      "而蚩尤最为暴，莫能伐。炎帝欲侵陵诸侯，诸侯咸归轩辕。轩辕乃修德振兵，治五气，蓺五种，抚万民，度四方。"
  },
  { title: "夏本纪", text: "夏禹，名曰文命。禹之父曰鲧，鲧之父曰帝颛顼。当帝尧之时，鸿水滔天，浩浩怀山襄陵，下民其忧。" },
  { title: "殷本纪", text: "殷契，母曰简狄，有娀氏之女，为帝喾次妃。三人行浴，见玄鸟堕其卵，简狄取吞之，因孕生契。" },
  { title: "周本纪", text: "周后稷，名弃。其母有邰氏女，曰姜原。姜原为帝喾元妃。姜原出野，见巨人迹，心忻然说，欲践之。" },
  { title: "秦本纪", text: "秦之先，帝颛顼之苗裔孙曰女修。女修织，玄鸟陨卵，女修吞之，生子大业。大业取少典之子，曰女华。" }
];

const SAMPLE_FLAT_TEXT =
  "太史公曰：先人有言，自周公卒五百岁而有孔子。孔子卒后至于今五百岁，有能绍明世，正易传，继春秋，本诗书礼乐之际？意在斯乎！小子何敢让焉。\n\n" +
  "上大夫壶遂曰：昔孔子何为而作春秋哉？太史公曰：余闻董生曰：周道衰废，孔子为鲁司寇，诸侯害之，大夫壅之。\n\n" +
  "孔子知言之不用，道之不行也，是非二百四十二年之中，以为天下仪表，贬天子，退诸侯，讨大夫，以达王事而已矣。";

// ── 内存库 ──────────────────────────────────────────────────────────────────
interface Db {
  collections: LibraryCollection[];
  items: LibraryItem[];
  pipe: Record<string, FilePipelineStatus>;
  structures: Record<string, StructureNode[]>;
  texts: Record<string, string>;
}

function coll(id: string, name: string, description: string, tags: string[], count: number, days: number): LibraryCollection {
  return {
    id,
    name,
    description,
    count,
    tags,
    scope: "mine",
    visibility: "private",
    ownerUserId: OWNER,
    createdAt: iso(days + 30),
    updatedAt: iso(days)
  };
}

function file(
  id: string,
  name: string,
  status: LibraryFileProcessingStatus,
  opts: Partial<LibraryItemFile> = {}
): LibraryItemFile {
  const isPdf = /\.pdf$/i.test(name);
  return {
    id,
    name,
    mimeType: opts.mimeType ?? (isPdf ? "application/pdf" : "text/plain"),
    size: opts.size ?? "1.2 MB",
    condition: opts.condition ?? (isPdf ? "需要 OCR" : "可直接读取"),
    status,
    createdAt: iso(20),
    ...opts
  };
}

function pipeDone(fileId: string, chapters = 5, embedded = true): FilePipelineStatus {
  return {
    fileId,
    structuring: { status: "succeeded", chapterCount: chapters, passageCount: chapters, dpStatus: "STRUCTURED" },
    embedding: embedded
      ? { status: "succeeded", modelName: "BAAI/bge-small-zh-v1.5", chunkCount: 42, jobCount: 1 }
      : { status: "none", jobCount: 0 }
  };
}
function pipeNone(fileId: string): FilePipelineStatus {
  return { fileId, structuring: { status: "none" }, embedding: { status: "none", jobCount: 0 } };
}

function structureFrom(fileId: string, chapters: Array<{ title: string; text: string }>): StructureNode[] {
  return chapters.map((c, i) => ({
    id: `${fileId}-n${i}`,
    parentId: null,
    level: 1,
    orderIndex: i,
    title: c.title,
    text: c.text,
    isLeaf: true
  }));
}

function seed(): Db {
  const collections = [
    coll("col-24shi", "二十四史", "历代正史合集，纪传体。", ["正史", "纪传体"], 1, 2),
    coll("col-biannian", "编年史", "编年体史书。", ["编年"], 1, 5),
    coll("col-xiaoxue", "小学", "文字、音韵、训诂之学。", ["文字学"], 1, 9),
    coll("col-leishu", "类书", "分类汇辑资料的工具书。", ["类书"], 1, 14)
  ];

  const fShiji = file("f-shiji", "史记·卷一.pdf", "ready", { condition: "可直接读取", retrievable: true });
  const fZizhi = file("f-zizhi", "资治通鉴·卷一.pdf", "pending_review", { condition: "需要 OCR" });
  const fJiagu = file("f-jiagu", "甲骨文合集.pdf", "uploaded", { condition: "需要 OCR" });
  const fShuowen = file("f-shuowen", "说文解字.txt", "ready", { condition: "可直接读取" });
  const fYongle = file("f-yongle", "永乐大典·残卷.pdf", "failed", {
    condition: "需要 OCR",
    processingError: "识别失败：页面过暗，建议改用精细识别。"
  });

  const items: LibraryItem[] = [
    {
      id: "it-shiji",
      collectionId: "col-24shi",
      ownerUserId: OWNER,
      title: "史记",
      type: "document",
      status: "ready",
      tags: ["纪传体", "通史"],
      author: "［汉］司马迁",
      date: "公元前 104 年 – 公元前 91 年",
      dateRanges: [{ yearStart: -104, yearEnd: -91 }],
      dynasties: ["西汉"],
      category: "史部",
      docType: "史料",
      abstract: "中国第一部纪传体通史，记事上起黄帝，下讫汉武帝太初年间，分本纪、表、书、世家、列传五体，共一百三十篇。",
      keywords: ["通史", "纪传体", "二十四史"],
      source: "中华书局点校本",
      files: [fShiji],
      retrievable: true,
      createdAt: iso(20),
      updatedAt: iso(1)
    },
    {
      id: "it-zizhi",
      collectionId: "col-biannian",
      ownerUserId: OWNER,
      title: "资治通鉴",
      type: "document",
      status: "pending_review",
      tags: ["编年体"],
      author: "［宋］司马光",
      dynasties: ["北宋"],
      date: "公元 1066 年 – 公元 1084 年",
      dateRanges: [{ yearStart: 1066, yearEnd: 1084 }],
      category: "史部",
      docType: "史料",
      abstract: "北宋司马光主编的编年体通史，上起周威烈王，下讫五代后周世宗，凡一千三百六十二年史事。",
      files: [fZizhi],
      createdAt: iso(18),
      updatedAt: iso(2)
    },
    {
      id: "it-jiagu",
      collectionId: null,
      ownerUserId: OWNER,
      title: "甲骨文合集",
      type: "image",
      status: "uploaded",
      tags: [],
      author: "",
      files: [fJiagu],
      createdAt: iso(10),
      updatedAt: iso(10)
    },
    {
      id: "it-shuowen",
      collectionId: "col-xiaoxue",
      ownerUserId: OWNER,
      title: "说文解字",
      type: "document",
      status: "ready",
      tags: ["字典"],
      author: "［汉］许慎",
      dynasties: ["东汉"],
      date: "公元 100 年 – 公元 121 年",
      dateRanges: [{ yearStart: 100, yearEnd: 121 }],
      category: "经部",
      docType: "工具书",
      abstract: "中国首部系统分析字形、考究字源的字典，首创部首编排法，收字九千余。",
      files: [fShuowen],
      createdAt: iso(8),
      updatedAt: iso(3)
    },
    {
      id: "it-yongle",
      collectionId: "col-leishu",
      ownerUserId: OWNER,
      title: "永乐大典 残卷",
      type: "document",
      status: "failed",
      tags: ["类书"],
      author: "［明］解缙 等",
      dynasties: ["明"],
      date: "公元 1403 年 – 公元 1408 年",
      dateRanges: [{ yearStart: 1403, yearEnd: 1408 }],
      category: "子部",
      docType: "资料汇编",
      abstract: "明成祖敕修的大型类书，汇集古今图书七八千种，正本已佚，今存残卷。",
      files: [fYongle],
      createdAt: iso(6),
      updatedAt: iso(4)
    }
  ];

  const pipe: Record<string, FilePipelineStatus> = {
    "f-shiji": pipeDone("f-shiji", 5, true),
    "f-zizhi": pipeNone("f-zizhi"),
    "f-jiagu": pipeNone("f-jiagu"),
    "f-shuowen": pipeNone("f-shuowen"),
    "f-yongle": pipeNone("f-yongle")
  };
  const structures: Record<string, StructureNode[]> = {
    "f-shiji": structureFrom("f-shiji", SHIJI_CHAPTERS)
  };
  const texts: Record<string, string> = {
    "f-shiji": SHIJI_CHAPTERS.map((c) => `【${c.title}】\n${c.text}`).join("\n\n"),
    "f-zizhi": SAMPLE_FLAT_TEXT,
    "f-shuowen": "說文解字·敘：古者庖犠氏之王天下也，仰則觀象於天，俯則觀法於地……",
    "f-yongle": ""
  };
  return { collections, items, pipe, structures, texts };
}

const db: Db = seed();

// ── 内部帮助：查找 / 派生 ─────────────────────────────────────────────────────
function findItem(id: string): LibraryItem | undefined {
  return db.items.find((i) => i.id === id);
}
function findFile(itemId: string, fileId: string): LibraryItemFile | undefined {
  return findItem(itemId)?.files?.find((f) => f.id === fileId);
}
function recomputeCounts() {
  for (const c of db.collections) {
    c.count = db.items.filter((i) => i.collectionId === c.id).length;
  }
}
function itemsResp(): LibraryItem[] {
  return clone(db.items);
}
function collectionsResp(scope: LibraryScope): LibraryCollection[] {
  recomputeCounts();
  return clone(db.collections.filter((c) => c.scope === scope));
}

// 派生 item.status / retrievable / pipelineActive（列表状态点靠它）。
function refreshItemDerived(item: LibraryItem) {
  const files = item.files ?? [];
  const anyProcessing = files.some(
    (f) =>
      f.status === "processing" ||
      db.pipe[f.id]?.structuring.status === "processing" ||
      db.pipe[f.id]?.embedding.status === "processing"
  );
  const anyFailed = files.some((f) => f.status === "failed");
  const anyRetrievable = files.some((f) => f.retrievable);
  item.pipelineActive = anyProcessing;
  item.retrievable = anyRetrievable;
  if (anyProcessing) item.status = "processing";
  else if (anyFailed) item.status = "failed";
  else if (files.some((f) => f.status === "ready" || f.status === "pending_review")) item.status = "ready";
  else if (files.some((f) => f.status === "uploaded")) item.status = "uploaded";
}

function inferType(name: string, mime: string): LibraryItemType {
  const m = mime.toLowerCase();
  if (m.startsWith("image/") || /\.(png|jpe?g|gif|webp|bmp)$/i.test(name)) return "image";
  if (m.startsWith("audio/")) return "audio";
  if (m.startsWith("video/")) return "video";
  return "document";
}

// ─────────────────────────── 读取 ───────────────────────────
export function fetchLibraryCollections(scope: LibraryScope = "mine"): Promise<LibraryCollectionsResponse> {
  return delay(120).then(() => ({ collections: collectionsResp(scope) }));
}
export function fetchSystemLibraryDocuments(): Promise<SystemLibraryDocumentsResponse> {
  return delay(120).then(() => ({
    documents: [
      { id: "sys-1", title: "十三经注疏（系统库示例）", category: "经部", publishedAt: iso(40) },
      { id: "sys-2", title: "全唐诗（系统库示例）", category: "集部", publishedAt: iso(30) }
    ]
  }));
}
export function fetchLibraryItems(): Promise<LibraryItemsResponse> {
  db.items.forEach(refreshItemDerived);
  return delay(140).then(() => ({ items: itemsResp() }));
}
export function fetchCollectionItems(collectionId: string): Promise<{ items: LibraryItem[] }> {
  return delay(120).then(() => ({ items: clone(db.items.filter((i) => i.collectionId === collectionId)) }));
}
export function fetchItemPipeline(itemId: string): Promise<ItemPipelineResponse> {
  const item = findItem(itemId);
  const files = (item?.files ?? []).map((f) => clone(db.pipe[f.id] ?? pipeNone(f.id)));
  return delay(80).then(() => ({ files }));
}
export function fetchFileStructure(itemId: string, fileId: string): Promise<FileStructureResponse> {
  const status = db.pipe[fileId]?.structuring.status ?? "none";
  const nodes = clone(db.structures[fileId] ?? []);
  return delay(120).then(() => ({ status, nodes }));
}
export function fetchFileText(itemId: string, fileId: string): Promise<{ text: string }> {
  return delay(140).then(() => ({ text: db.texts[fileId] ?? "" }));
}
export function fetchFileCatalog(itemId: string, fileId: string): Promise<FileCatalogResponse> {
  return delay(80).then(() => ({ fileId, metadata: null }));
}

// 原件预览：返回一个 data: URL 占位（原型不含真实二进制）。文本类返回可解码的纯文本，
// 其余返回一页 HTML 说明，避免 fetch 报错。
export function libraryFilePreviewUrl(itemId: string, fileId: string): string {
  const f = findFile(itemId, fileId);
  const kind = (f?.mimeType ?? "").toLowerCase();
  if (kind.startsWith("text/")) {
    const t = db.texts[fileId] || "（原型预览：该文件为 mock，未包含真实内容。）";
    return `data:text/plain;charset=utf-8,${encodeURIComponent(t)}`;
  }
  const html =
    "<!doctype html><meta charset=utf-8><body style=\"margin:0;display:grid;place-items:center;height:100vh;font-family:system-ui;color:#78716c;background:#fafaf9\">" +
    "<div style=\"text-align:center\"><div style=\"font-size:15px\">原件预览占位</div>" +
    "<div style=\"font-size:12px;margin-top:6px\">此原型不含真实原件二进制</div></div></body>";
  return `data:text/html;charset=utf-8,${encodeURIComponent(html)}`;
}

// ─────────────────────────── 集合 CRUD ───────────────────────────
export function createLibraryCollection(input: CreateLibraryCollectionRequest): Promise<CreateLibraryCollectionResponse> {
  const c = coll(uid("col"), input.name, input.description ?? "", input.tags ?? [], 0, 0);
  c.visibility = input.visibility ?? "private";
  db.collections.unshift(c);
  return delay(120).then(() => ({ collection: clone(c) }));
}
export function updateLibraryCollection(collectionId: string, input: UpdateLibraryCollectionRequest): Promise<UpdateLibraryCollectionResponse> {
  const c = db.collections.find((x) => x.id === collectionId);
  if (c) {
    c.name = input.name;
    c.description = input.description ?? "";
    c.tags = input.tags ?? [];
    if (input.visibility) c.visibility = input.visibility;
    c.updatedAt = new Date().toISOString();
  }
  return delay(120).then(() => ({ collection: clone(c ?? db.collections[0]) }));
}
export function deleteLibraryCollection(collectionId: string): Promise<void> {
  db.collections = db.collections.filter((c) => c.id !== collectionId);
  for (const it of db.items) if (it.collectionId === collectionId) it.collectionId = null;
  return delay(120).then(() => undefined);
}

// ─────────────────────────── 条目：移动 / 删除 / 上传 ───────────────────────────
export function moveLibraryItems(input: MoveLibraryItemsRequest): Promise<MoveLibraryItemsResponse> {
  const moved: LibraryItem[] = [];
  for (const it of db.items) {
    if (input.itemIds.includes(it.id)) {
      it.collectionId = input.collectionId;
      it.updatedAt = new Date().toISOString();
      moved.push(it);
    }
  }
  recomputeCounts();
  return delay(120).then(() => ({ items: clone(moved), collections: clone(db.collections) }));
}
export function deleteLibraryItems(input: DeleteLibraryItemsRequest): Promise<DeleteLibraryItemsResponse> {
  const ids = new Set(input.itemIds);
  db.items = db.items.filter((i) => !ids.has(i.id));
  recomputeCounts();
  return delay(140).then(() => ({ deletedItemIds: [...ids], collections: clone(db.collections) }));
}
export function batchDeleteLibraryItemFiles(itemId: string, input: BatchDeleteLibraryItemFilesRequest): Promise<BatchDeleteLibraryItemFilesResponse> {
  const item = findItem(itemId);
  const del = new Set(input.fileIds);
  if (item) item.files = (item.files ?? []).filter((f) => !del.has(f.id));
  if (item) refreshItemDerived(item);
  return delay(120).then(() => ({
    item: item ? clone(item) : null,
    collections: clone(db.collections),
    results: input.fileIds.map((fileId) => ({ fileId, outcome: "deleted" as const, reason: "已删除" })),
    deletedCount: input.fileIds.length,
    skippedCount: 0
  }));
}
export function deleteLibraryItemFile(itemId: string, fileId: string): Promise<DeleteLibraryItemFileResponse> {
  const item = findItem(itemId);
  if (item) item.files = (item.files ?? []).filter((f) => f.id !== fileId);
  if (item) refreshItemDerived(item);
  return delay(120).then(() => ({ item: clone(item ?? db.items[0]), collections: clone(db.collections) }));
}
export function precheckLibraryUpload(_sha256: string, _fileName: string): Promise<UploadPrecheckResponse> {
  return delay(80).then(() => ({ match: null }));
}
export function createLibraryReference(input: CreateLibraryReferenceRequest): Promise<UploadLibraryItemResponse> {
  const id = uid("it");
  const fileId = uid("f");
  const item: LibraryItem = {
    id,
    collectionId: input.collectionId ?? null,
    ownerUserId: OWNER,
    title: input.title ?? input.fileName,
    type: "document",
    status: "ready",
    tags: [],
    files: [{ id: fileId, name: input.fileName, mimeType: input.mimeType, status: "ready", isReference: true, retrievable: true, createdAt: new Date().toISOString() }],
    retrievable: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  db.items.unshift(item);
  db.pipe[fileId] = pipeDone(fileId, 4, true);
  recomputeCounts();
  return delay(120).then(() => ({ item: clone(item), collections: clone(db.collections) }));
}
export async function uploadLibraryItem(
  input: { file: File; collectionId?: string | null; itemId?: string | null; autoProcess?: boolean; structuringModel?: string | null },
  onProgress?: (progress: number) => void
): Promise<UploadLibraryItemResponse> {
  // 模拟上传进度
  for (let p = 0; p <= 100; p += 20) {
    onProgress?.(p);
    await delay(90);
  }
  const name = input.file.name;
  const mime = input.file.type || (/\.pdf$/i.test(name) ? "application/pdf" : "text/plain");
  const needsOcr = mime.startsWith("image/") || mime === "application/pdf";
  const fileId = uid("f");
  const newFile: LibraryItemFile = {
    id: fileId,
    name,
    mimeType: mime,
    size: `${Math.max(1, Math.round(input.file.size / 1024))} KB`,
    condition: needsOcr ? "需要 OCR" : "可直接读取",
    status: "uploaded",
    createdAt: new Date().toISOString()
  };
  db.pipe[fileId] = pipeNone(fileId);
  db.texts[fileId] = needsOcr ? "" : "（原型：文本文件已直接读取，可在此校对。）";

  let item = input.itemId ? findItem(input.itemId) : undefined;
  if (item) {
    item.files = [...(item.files ?? []), newFile];
    item.updatedAt = new Date().toISOString();
  } else {
    item = {
      id: uid("it"),
      collectionId: input.collectionId ?? null,
      ownerUserId: OWNER,
      title: name.replace(/\.[^.]+$/, ""),
      type: inferType(name, mime),
      status: "uploaded",
      tags: [],
      files: [newFile],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    db.items.unshift(item);
  }
  refreshItemDerived(item);
  recomputeCounts();
  return { item: clone(item), collections: clone(db.collections) };
}

// ─────────────────────────── 取文本（OCR / 直读）───────────────────────────
export function processLibraryFiles(itemId: string, input: ProcessLibraryFilesRequest): Promise<ProcessLibraryFilesResponse> {
  const item = findItem(itemId);
  const files = (item?.files ?? []).filter((f) => !input.fileIds || input.fileIds.includes(f.id));
  const results: ProcessLibraryFilesResult[] = [];
  let queued = 0;
  let completed = 0;
  let skipped = 0;
  for (const f of files) {
    const method = input.methodOverrides?.[f.id] ?? "auto";
    if (method === "skip") {
      f.status = "skipped";
      f.processingError = "已按选择跳过，仅保存原件。";
      skipped += 1;
      results.push({ fileId: f.id, fileName: f.name, outcome: "skipped", reason: "仅保存原件" });
      continue;
    }
    const needsOcr = f.condition === "需要 OCR" || method.startsWith("ocr");
    if (needsOcr) {
      f.status = "processing";
      f.processingError = undefined;
      f.processingStartedAt = new Date().toISOString();
      queued += 1;
      results.push({ fileId: f.id, fileName: f.name, outcome: "queued", reason: "已提交识别" });
      // 定时结算：识别完成 → 文本就绪。
      window.setTimeout(() => {
        if (f.status === "processing") {
          f.status = "pending_review";
          f.processingFinishedAt = new Date().toISOString();
          if (!db.texts[f.id]) db.texts[f.id] = SAMPLE_FLAT_TEXT;
          if (item) refreshItemDerived(item);
        }
      }, 1900);
    } else {
      // 直接读取：立即就绪。
      f.status = "pending_review";
      if (!db.texts[f.id]) db.texts[f.id] = "（原型：文本文件已直接读取。）";
      completed += 1;
      results.push({ fileId: f.id, fileName: f.name, outcome: "completed", reason: "已直接读取" });
    }
  }
  if (item) refreshItemDerived(item);
  return delay(120).then(() => ({
    item: item ? clone(item) : null,
    summary: `已提交 ${files.length} 个文件`,
    results,
    queuedCount: queued,
    completedCount: completed,
    skippedCount: skipped,
    failedCount: 0
  }));
}
export function syncLibraryItemProcessing(itemId: string): Promise<SyncLibraryItemProcessingResponse> {
  const item = findItem(itemId);
  if (item) refreshItemDerived(item);
  const inFlight = (item?.files ?? []).filter((f) => f.status === "processing").length;
  return delay(60).then(() => ({ item: item ? clone(item) : null, inFlightCount: inFlight, transitions: [] }));
}
export function cancelLibraryFileProcessing(itemId: string, fileId: string): Promise<CancelLibraryFileProcessingResponse> {
  const f = findFile(itemId, fileId);
  if (f && f.status === "processing") f.status = "uploaded";
  const item = findItem(itemId);
  if (item) refreshItemDerived(item);
  return delay(80).then(() => ({ item: item ? clone(item) : null, cancelled: true }));
}
export function abortStuckProcessing(itemId: string): Promise<{ item: LibraryItem | null }> {
  const item = findItem(itemId);
  for (const f of item?.files ?? []) if (f.status === "uploaded") f.status = "cancelled";
  if (item) refreshItemDerived(item);
  return delay(80).then(() => ({ item: item ? clone(item) : null }));
}

// ─────────────────────────── 结构化 / 入库 ───────────────────────────
const PHASES: Array<{ phase: PipelinePhase; label: string }> = [
  { phase: "extract", label: "读取原文" },
  { phase: "structure", label: "分析版面" },
  { phase: "structure", label: "识别题名/作者/朝代…" },
  { phase: "structure", label: "分析结构" },
  { phase: "structure", label: "切分章节/段落" },
  { phase: "structure", label: "落库" }
];

export function triggerDataProcessing(itemId: string, fileId: string): Promise<{ status: string }> {
  const item = findItem(itemId);
  const p = (db.pipe[fileId] ??= pipeNone(fileId));
  p.structuring = { status: "processing", phase: "extract", phaseLabel: PHASES[0].label, dpStatus: "STRUCTURING" };
  if (item) refreshItemDerived(item);
  let i = 0;
  const timer = window.setInterval(() => {
    i += 1;
    if (i < PHASES.length) {
      p.structuring.phase = PHASES[i].phase;
      p.structuring.phaseLabel = PHASES[i].label;
    } else {
      window.clearInterval(timer);
      // 生成章节结构并结算。
      const titles = fileId === "f-shiji" ? SHIJI_CHAPTERS : genericChapters(item?.title ?? "文献");
      db.structures[fileId] = structureFrom(fileId, titles);
      p.structuring = { status: "succeeded", chapterCount: titles.length, passageCount: titles.length, dpStatus: "STRUCTURED" };
      if (item) refreshItemDerived(item);
    }
  }, 700);
  return delay(60).then(() => ({ status: "accepted" }));
}
function genericChapters(title: string): Array<{ title: string; text: string }> {
  return Array.from({ length: 5 }, (_, i) => ({
    title: `${title}·卷${["一", "二", "三", "四", "五"][i]}`,
    text: `（原型示例正文）${title}第${i + 1}卷。此处为结构化后按章节切分的正文占位，真实内容由 data-processing 产出。`
  }));
}
export function triggerEmbedding(itemId: string, fileId: string): Promise<{ status: string }> {
  const item = findItem(itemId);
  const p = (db.pipe[fileId] ??= pipeNone(fileId));
  p.embedding = { status: "processing", jobCount: 1 };
  if (item) refreshItemDerived(item);
  window.setTimeout(() => {
    p.embedding = { status: "succeeded", modelName: "BAAI/bge-small-zh-v1.5", chunkCount: 42, jobCount: 1 };
    const f = findFile(itemId, fileId);
    if (f) f.retrievable = true;
    if (item) refreshItemDerived(item);
  }, 1900);
  return delay(60).then(() => ({ status: "accepted" }));
}
export function syncDataProcessing(itemId: string): Promise<PipelineSyncResponse> {
  const item = findItem(itemId);
  const still = (item?.files ?? []).filter((f) => db.pipe[f.id]?.structuring.status === "processing").length;
  return delay(60).then(() => ({ reconciled: [], stillProcessing: still }));
}
export function syncEmbedding(itemId: string): Promise<PipelineSyncResponse> {
  const item = findItem(itemId);
  const still = (item?.files ?? []).filter((f) => db.pipe[f.id]?.embedding.status === "processing").length;
  return delay(60).then(() => ({ reconciled: [], stillProcessing: still }));
}
export function cancelDataProcessing(itemId: string, fileId: string): Promise<PipelineCancelResponse> {
  const p = db.pipe[fileId];
  if (p && p.structuring.status === "processing") p.structuring = { status: "none" };
  const item = findItem(itemId);
  if (item) refreshItemDerived(item);
  return delay(80).then(() => ({ cancelled: true, jobs: [] }));
}
export function cancelEmbedding(itemId: string, fileId: string): Promise<PipelineCancelResponse> {
  const p = db.pipe[fileId];
  if (p && p.embedding.status === "processing") p.embedding = { status: "none", jobCount: 0 };
  const item = findItem(itemId);
  if (item) refreshItemDerived(item);
  return delay(80).then(() => ({ cancelled: true, jobs: [] }));
}

// ─────────────────────────── 校对 / 著录 ───────────────────────────
export function saveFileText(
  itemId: string,
  fileId: string,
  input: { text: string; markProofread: boolean }
): Promise<{ item: LibraryItem | null; markedProofread: boolean }> {
  db.texts[fileId] = input.text;
  const f = findFile(itemId, fileId);
  if (f && input.markProofread) f.status = "ready";
  const item = findItem(itemId);
  if (item) refreshItemDerived(item);
  return delay(120).then(() => ({ item: item ? clone(item) : null, markedProofread: input.markProofread }));
}
export function recatalogLibraryItem(itemId: string, _fileId: string): Promise<{ item: LibraryItem }> {
  const item = findItem(itemId);
  if (item) {
    item.author = item.author || "［汉］司马迁";
    item.dynasties = item.dynasties?.length ? item.dynasties : ["西汉"];
    item.date = item.date || "公元前 104 年 – 公元前 91 年";
    item.category = item.category || "史部";
    item.docType = item.docType || "史料";
    item.abstract = item.abstract || "由 AI 重新判读生成的著录摘要（原型示例）。";
    item.keywords = item.keywords?.length ? item.keywords : ["通史", "纪传体"];
    item.updatedAt = new Date().toISOString();
  }
  return delay(1000).then(() => ({ item: clone(item ?? db.items[0]) }));
}
export function updateLibraryItem(itemId: string, patch: UpdateLibraryItemMetadataRequest): Promise<{ item: LibraryItem }> {
  const item = findItem(itemId);
  if (item) {
    if (patch.title !== undefined) item.title = patch.title;
    if (patch.type !== undefined) item.type = patch.type;
    if (patch.author !== undefined) item.author = patch.author ?? undefined;
    if (patch.date !== undefined) item.date = patch.date ?? undefined;
    if (patch.dateRanges !== undefined) item.dateRanges = patch.dateRanges ?? undefined;
    if (patch.source !== undefined) item.source = patch.source ?? undefined;
    if (patch.tags !== undefined) item.tags = patch.tags;
    if (patch.dynasties !== undefined) item.dynasties = patch.dynasties;
    if (patch.category !== undefined) item.category = patch.category ?? undefined;
    if (patch.docType !== undefined) item.docType = patch.docType ?? undefined;
    if (patch.abstract !== undefined) item.abstract = patch.abstract ?? undefined;
    if (patch.keywords !== undefined) item.keywords = patch.keywords;
    if (patch.publicationYear !== undefined) item.publicationYear = patch.publicationYear ?? undefined;
    if (patch.publisher !== undefined) item.publisher = patch.publisher ?? undefined;
    if (patch.edition !== undefined) item.edition = patch.edition ?? undefined;
    item.updatedAt = new Date().toISOString();
  }
  return delay(120).then(() => ({ item: clone(item ?? db.items[0]) }));
}
export function startItemAutoPipeline(itemId: string, _opts: { redo?: boolean } = {}): Promise<{ ok: boolean; files: number; relayed: number }> {
  const item = findItem(itemId);
  const files = item?.files ?? [];
  for (const f of files) {
    if (f.status === "uploaded" || f.status === "failed") {
      void processLibraryFiles(itemId, { fileIds: [f.id] });
    }
  }
  if (item) refreshItemDerived(item);
  return delay(120).then(() => ({ ok: true, files: files.length, relayed: files.length }));
}

// ─────────────────────────── 共享（占位）───────────────────────────
export function fetchCollectionShares(_collectionId: string): Promise<{ shares: CollectionShareEntry[] }> {
  return delay(80).then(() => ({ shares: [] }));
}
export async function addCollectionShare(_collectionId: string, _granteeUserId: string): Promise<void> {
  await delay(80);
}
export async function removeCollectionShare(_collectionId: string, _granteeUserId: string): Promise<void> {
  await delay(80);
}
