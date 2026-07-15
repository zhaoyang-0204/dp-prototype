import type { ResolvedYearRange } from "./chronology.js";

export interface AuthUser {
  id: string;
  username?: string;
  email?: string;
  emailVerified?: boolean;
  displayName?: string;
  roles: string[];
}

export interface AuthMeResponse {
  authenticated: boolean;
  user: AuthUser | null;
}

export type LibraryScope = "mine" | "shared" | "system";

export type LibraryVisibility = "private" | "shared";

export type LibraryItemType = "document" | "image" | "audio" | "video" | "data" | "note" | "archive" | "web";

export type LibraryItemStatus = "empty" | "uploaded" | "processing" | "pending_review" | "ready" | "failed";

export const LIBRARY_FILE_CONDITIONS = [
  "可直接读取",
  "需要 OCR",
  "需要语音转写",
  "需要视频转写",
  "需要表格读取",
  "仅保存原件",
  "格式不支持",
  "文件损坏",
  "疑似重复",
  "缺页 / 分辨率较低"
] as const;

export type LibraryFileCondition = (typeof LIBRARY_FILE_CONDITIONS)[number];

export const LIBRARY_FILE_PROCESSING_STATUSES = [
  "uploaded",
  "processing",
  "pending_review",
  "ready",
  "skipped",
  "failed",
  "cancelled"
] as const;

export type LibraryFileProcessingStatus = (typeof LIBRARY_FILE_PROCESSING_STATUSES)[number];

export const LIBRARY_FILE_PROCESSING_METHODS = [
  "text_parse",
  "ocr",
  "structured_parse",
  "speech_to_text",
  "video_transcript",
  "preserve_original",
  "unsupported"
] as const;

export type LibraryFileProcessingMethod = (typeof LIBRARY_FILE_PROCESSING_METHODS)[number];

export const LIBRARY_FILE_NEXT_ACTIONS = ["start_processing", "proofread", "review_file", "none"] as const;

export type LibraryFileNextAction = (typeof LIBRARY_FILE_NEXT_ACTIONS)[number];

export interface LibraryItemFile {
  id: string;
  name: string;
  mimeType?: string;
  size?: string;
  condition?: LibraryFileCondition;
  role?: string;
  status?: LibraryFileProcessingStatus;
  method?: LibraryFileProcessingMethod;
  /** Profile used by the running OCR job (light/standard/heavy). Surfaced as a string to keep the shared type lightweight. */
  processingProfile?: string;
  /** OCR service jobId for the active task. Present when status === "processing". */
  processingJobId?: string;
  /** ISO timestamp the job started. Used by the UI to compute elapsed time. */
  processingStartedAt?: string;
  /** ISO timestamp the job ended (success, failure, or cancellation). */
  processingFinishedAt?: string;
  /** Short error message when status === "failed" or "cancelled". */
  processingError?: string;
  /** Pointer to the persisted result (text.json from direct extraction or result.json from OCR). */
  processingResultBucket?: string;
  processingResultKey?: string;
  /** Short text preview for the file list / sidebar. */
  processingTextExcerpt?: string;
  nextAction?: LibraryFileNextAction;
  /**
   * Pure-pointer reference: this file reuses a content-addressed document
   * already processed in the system shelf or the user's own library — no own
   * bytes, no re-processing, retrievable via the referenced library's vectors.
   */
  isReference?: boolean;
  /**
   * True when this file can be found by exploration retrieval right now:
   * it has a live succeeded embedding (non-superseded `library_embedding_jobs`
   * row), or is a reference to an already-retrievable document. Server-computed
   * on every item response; auto-reverts after an OCR rerun until re-embedded.
   */
  retrievable?: boolean;
  /** 该文件有在跑的结构化/入库任务(列表"处理中"状态点用)。 */
  pipelineActive?: boolean;
  createdAt: string;
}

/** Upload precheck: does this content already exist (processed) somewhere reusable? */
export interface UploadPrecheckMatch {
  /** Where the reusable copy lives. */
  source: "system" | "mine";
  /** The data-processing document id (content-addressed). */
  documentId: string;
  /** The data-processing library the reusable copy lives in. */
  libraryId: string;
  /** A human title for the dialog ("与《X》相同"). */
  title: string;
}

export interface UploadPrecheckResponse {
  match: UploadPrecheckMatch | null;
}

export interface CreateLibraryReferenceRequest {
  documentId: string;
  libraryId: string;
  collectionId?: string | null;
  /** Original filename, kept for display + type inference. */
  fileName: string;
  mimeType?: string;
  sizeBytes?: number;
  sha256?: string;
  title?: string;
}

export interface LibraryCollection {
  id: string;
  name: string;
  description: string;
  count: number;
  tags: string[];
  scope: LibraryScope;
  visibility: LibraryVisibility;
  ownerUserId: string;
  createdAt: string;
  updatedAt: string;
  favorite?: boolean;
}

export interface LibraryItem {
  id: string;
  collectionId: string | null;
  ownerUserId: string;
  title: string;
  type: LibraryItemType;
  status: LibraryItemStatus;
  tags: string[];
  author?: string;
  date?: string;
  /**
   * 「年代」的结构化值：一个或多个公元年区间（负=公元前）。连续/重叠的合并成
   * 一段，不连续的分开——如「先秦+明」= [公元前2070..前221, 1368..1644]。date
   * 是其展示文本。dateYearStart/End 是服务端从这些区间取的整体最早/最晚年，作为
   * 按时间排序的排序键。
   */
  dateRanges?: ResolvedYearRange[];
  dateYearStart?: number;
  dateYearEnd?: number;
  source?: string;
  // ── 富著录 (rich catalog) ────────────────────────────────────────────────
  // 结构化著录字段。dp 结构化成功后自动回灌（只填空、不覆盖用户已填），
  // 工作台表单可编辑。引用信息 (publicationYear/publisher/edition) 是
  // 引文体例（GB/T 7714·古籍）的上游数据，dp 无产出、以手工著录为主。
  /**
   * 朝代标签（多选；先秦…现当代受控词表，与 dp DYNASTY_PERIODS 一致）。
   * 跨朝代文献打多个标签，不再有「跨多个朝代」这种占位选项。dp 回灌
   * (doc_meta.historical_period) 只在为空时填单个。
   */
  dynasties?: string[];
  /** 四部分类（经/史/子/集/丛书部/近现代研究）。 */
  category?: string;
  /** 文献性质（史料/学术专著/学术论文…，一手/二手判定的上游）。 */
  docType?: string;
  /** 著录摘要。 */
  abstract?: string;
  /** 著录关键词（区别于用户自定义 tags）。 */
  keywords?: string[];
  /** 出版年（版本年，区别于 date=成书年代）。 */
  publicationYear?: string;
  /** 出版者，如「中华书局」。 */
  publisher?: string;
  /** 版本 / 底本，如「中华书局点校本」。史学引用不注版本即不合格。 */
  edition?: string;
  fileName?: string;
  fileSize?: string;
  files?: LibraryItemFile[];
  currentStep?: string;
  /** Any file of the item is retrievable in exploration (see LibraryItemFile.retrievable). */
  retrievable?: boolean;
  /** 任一文件有在跑的结构化/入库任务。 */
  pipelineActive?: boolean;
  createdAt: string;
  updatedAt: string;
  favorite?: boolean;
}

export interface CreateLibraryCollectionRequest {
  name: string;
  description?: string;
  tags?: string[];
  visibility?: LibraryVisibility;
}

export interface LibraryCollectionsResponse {
  collections: LibraryCollection[];
}

/**
 * 系统文献编目中的一部文献：dp 系统库里被管理员「上架」的文档。
 * 编目实时来自 data-processing，BFF 不落库。
 */
export interface SystemLibraryDocument {
  /** dp document id —— 也是 "system_document" 检索范围的 id。 */
  id: string;
  /** 展示标题（上传时的标题，缺省回退原始文件名 / id）。 */
  title: string;
  /**
   * 四部分类（经部/史部/子部/集部/丛书部/近现代研究/其他），来自采纳的
   * 结构化结果的 document_meta.category。null = 未分类（书架归入「未分类」组）。
   */
  category: string | null;
  publishedAt: string;
}

export interface SystemLibraryDocumentsResponse {
  documents: SystemLibraryDocument[];
}

/**
 * Per-file status of the post-OCR pipeline steps (structuring + embedding),
 * powering the workbench's pipeline rail. OCR status is not here — the
 * frontend already has it on `LibraryItemFile`. `"none"` = the step was
 * never run for this file.
 */
export type PipelineStepStatus = "none" | "processing" | "succeeded" | "failed" | "cancelled";

/**
 * Macro-phase of the data-processing pipeline. The structuring run internally
 * runs `extract`(取文本) → `catalog`(著录) → `structure`(结构化); `embed`(向量化)
 * is a separate run. Surfaced live so the UI can mirror DP's actual progress.
 */
export type PipelinePhase = "extract" | "catalog" | "structure" | "embed";

/** One row in the processing-detail timeline (a real DP step). */
export interface ProcessingLogStep {
  phase: PipelinePhase;
  /** Clean Chinese substep label, e.g. "解析 PDF（较慢）" / "切分章节/段落". */
  label: string;
  /** ISO timestamp of the step's first event ("" if unknown). */
  ts: string;
  /** "active" = the step DP is currently on; otherwise "done". */
  state: "done" | "active";
}

/** 著录 (catalog) metadata for a file, surfaced from data-processing. */
export interface FileCatalogMetadata {
  title?: string;
  author?: string;
  documentType?: string;
  abstract?: string;
  keywords?: string[];
  historicalPeriod?: string;
  historicalPeriodDetail?: string;
  category?: string;
  categoryDetail?: string;
  languageRegister?: string;
}

export interface FileCatalogResponse {
  fileId: string;
  /** null when the file hasn't been 著录'd yet (no DP doc / not processed). */
  metadata: FileCatalogMetadata | null;
}

/** Live processing log for one file — drives the 处理详情 timeline. */
export interface FileProcessingLogResponse {
  fileId: string;
  isReference?: boolean;
  structuring: {
    status: PipelineStepStatus;
    dpStatus?: string | null;
    steps: ProcessingLogStep[];
    error?: string | null;
  };
  embedding: {
    status: PipelineStepStatus;
    error?: string | null;
  };
}

export interface FilePipelineStatus {
  fileId: string;
  structuring: {
    status: PipelineStepStatus;
    chapterCount?: number | null;
    passageCount?: number | null;
    error?: string | null;
    /** Raw DP run status (`CREATED`…`STRUCTURED`) while in flight. */
    dpStatus?: string | null;
    /** Current macro-phase derived from DP's live step (in-flight only). */
    phase?: PipelinePhase | null;
    /** Short human label for the current step, e.g. "解析 PDF（较慢）". */
    phaseLabel?: string | null;
  };
  embedding: {
    status: PipelineStepStatus;
    modelName?: string | null;
    chunkCount?: number | null;
    error?: string | null;
    /** How many embedder-model slots exist for this file (≥1 when not "none"). */
    jobCount?: number;
  };
}

export interface ItemPipelineResponse {
  files: FilePipelineStatus[];
}

export interface CreateLibraryCollectionResponse {
  collection: LibraryCollection;
}

export interface UpdateLibraryCollectionRequest {
  name: string;
  description?: string;
  tags?: string[];
  visibility?: LibraryVisibility;
}

export interface UpdateLibraryCollectionResponse {
  collection: LibraryCollection;
}

export interface LibraryItemsResponse {
  items: LibraryItem[];
}

export interface UploadLibraryItemResponse {
  item: LibraryItem;
  collections: LibraryCollection[];
}

export interface DeleteLibraryItemFileResponse {
  item: LibraryItem;
  collections: LibraryCollection[];
}

export interface MoveLibraryItemsRequest {
  itemIds: string[];
  collectionId: string | null;
}

export interface MoveLibraryItemsResponse {
  items: LibraryItem[];
  collections: LibraryCollection[];
}

export interface DeleteLibraryItemsRequest {
  itemIds: string[];
}

export interface DeleteLibraryItemsResponse {
  deletedItemIds: string[];
  collections: LibraryCollection[];
}

export interface BatchDeleteLibraryItemFilesRequest {
  /** File IDs to delete; must all belong to the parent item. */
  fileIds: string[];
}

export interface BatchDeleteLibraryItemFilesResultEntry {
  fileId: string;
  /**
   * - deleted: row removed; object queued for async removal from MinIO
   * - cancelled_then_deleted: was in `processing`; OCR cancel issued before deletion
   * - skipped: file id was not eligible (foreign to item, or transient state)
   */
  outcome: "deleted" | "cancelled_then_deleted" | "skipped";
  /** Short, user-facing explanation. */
  reason: string;
}

export interface BatchDeleteLibraryItemFilesResponse {
  /** Refreshed parent item (or null if every file was deleted and the item became empty / not found). */
  item: LibraryItem | null;
  collections: LibraryCollection[];
  results: BatchDeleteLibraryItemFilesResultEntry[];
  deletedCount: number;
  skippedCount: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Exploration (RAG retrieval) + Collection (收集箱) — contract shared with the BFF.
//
// These power the 探索 module: conversational retrieval over the library and the
// global clipping pool. The web app builds against these today with a mock engine
// (apps/web/src/mocks/exploration.ts); the BFF will implement the matching
// endpoints reserved in apps/web/src/api/exploration.ts. Keep fields lean — only
// add what a real consumer renders.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Which slice of the resource libraries a retrieval runs against
 * (资源库架构重设计 §5):
 * - "auto"            — 不指定范围，交助手编排判断（默认）。orchestration 落地前，
 *                       前端发送时按 "all" 直接检索（见 stores/exploration.ts）
 * - "all"             — 系统资源库 + 我的自建库 + 共享给我的集合
 * - "mine"            — 仅我的自建库
 * - "system"          — 仅系统资源库
 * - "collection"      — 某个集合（我的，或共享给我的）
 * - "item"            — 我的某个条目
 * - "system_document" — 系统资源库中已上架的某部文献（id = dp document id）
 * - "custom"          — 自定义书单：任意混选若干系统文献 / 集合 / 条目
 *                       （范围配置弹窗的产物；明细在 `selections`）
 */
export type RetrievalScopeKind =
  | "auto"
  | "all"
  | "mine"
  | "collection"
  | "item"
  | "system"
  | "system_document"
  | "custom";

/** Primary sources (一手) vs secondary literature (二手). "all" = no filter. */
export type SourceTier = "primary" | "secondary" | "all";

/** One entry of a "custom" scope's 书单. */
export interface RetrievalScopeSelection {
  type: "system_document" | "collection" | "item";
  id: string;
  /** Display label persisted with the turn so replay can show the 书单. */
  label: string;
}

export interface RetrievalScope {
  kind: RetrievalScopeKind;
  /**
   * collection id / item id / dp document id when kind is
   * "collection" | "item" | "system_document"; null otherwise.
   */
  id?: string | null;
  /** Human label shown in the scope chip (e.g. "全部资料" or a collection name). */
  label: string;
  /** Filter by 一手/二手; defaults to "all". */
  tier?: SourceTier;
  /** The 书单 when kind = "custom"; non-empty, capped at 30 entries. */
  selections?: RetrievalScopeSelection[];
}

/** One retrieved passage, traceable to its source location. */
export interface RagSourceRef {
  id: string;
  itemId: string;
  itemTitle: string;
  collectionId?: string | null;
  collectionName?: string | null;
  /** Chapter / section path label, e.g. "卷三 · 与友人书". */
  section?: string | null;
  /** Page or locator within the source. */
  page?: string | null;
  tier?: SourceTier;
  /** Semantic similarity 0..1. NOT a measure of correctness or authority. */
  relevance: number;
  /** The matched passage text. */
  snippet: string;
}

/**
 * Summary of the full recall behind an assistant turn. The turn's `sources` are
 * only the few passages woven into the answer; the complete recall is fetched
 * lazily (查看全部命中) and this overview tells the UI whether that is worth
 * surfacing and how to suggest narrowing.
 */
export interface RetrievalOverview {
  /** Total recalled passages, including the cited ones. */
  totalHits: number;
  /** Distinct documents (library items) the hits come from. */
  documentCount: number;
  /** Hit counts per relevance band (strong ≥ 0.8, medium ≥ 0.6, weak < 0.6). */
  strong: number;
  medium: number;
  weak: number;
  /** Dominant theme labels of the recall, shown in the "命中较多" hint. */
  themes?: string[];
  /** Collection contributing most hits — offered as a one-click narrower. */
  focusCollection?: { id: string; name: string; hits: number } | null;
}

export type RagTurnRole = "user" | "assistant";

/** 探索回答的赞 / 踩评价档位。 */
export type RagAnswerRating = "up" | "down";

/**
 * 点踩原因分类（受控词表；点赞时无）。面向历史学检索的回答质量维度，供
 * 「哪里不好」弹窗勾选。BFF 落库前按这张表过滤，越界值丢弃。
 */
export const RAG_FEEDBACK_REASONS = [
  "not_grounded", // 与检索到的原文不符 / 有出入
  "citation", // 引用出处缺失或不当
  "off_topic", // 答非所问 / 偏离问题
  "too_shallow", // 太笼统、不够深入
  "missing", // 遗漏了重要内容
  "other" // 其他（见 comment）
] as const;
export type RagFeedbackReason = (typeof RAG_FEEDBACK_REASONS)[number];

/** 读者对某个回答版本的评价（赞 / 踩 + 为什么）。存在该版本记录里，随 ‹n/m› 翻页各自独立。 */
export interface RagAnswerFeedback {
  rating: RagAnswerRating;
  /** 点踩原因（点赞时为空）。 */
  reasons?: RagFeedbackReason[];
  /** 自由补充说明（点踩时可选）。 */
  comment?: string | null;
  at: string;
}

/**
 * One regenerated answer for an assistant turn. The question stays fixed; each
 * "重新作答" appends a version (GPT-style ‹n/m› paging). The answer/sources/
 * retrieval on the parent RagTurn mirror the LATEST version.
 */
export interface RagAnswerVersion {
  answer: string;
  sources: RagSourceRef[];
  retrieval?: RetrievalOverview | null;
  appliedPeriods?: string[];
  /** 这一版的有序「思考」轨迹（思考模型：reasoning 与检索步交错）；无思维链时为空。历史回放用。 */
  thinking?: ThinkingStep[];
  /** 用户中途「停止」了生成：answer 是已流出的半截，UI 标「已停止」。正常答完时为空/false。 */
  stopped?: boolean;
  /** 读者对这个版本的赞 / 踩评价（未评价时为空）。 */
  feedback?: RagAnswerFeedback | null;
  /**
   * Client-only：GPT/Claude 式分支。重新作答会分叉对话——本版本是当时展示的答案时，
   * 它「下面的」后续 turns（追问 + 回答）属于这一支。重跑另一版本时把它们暂存在这里、
   * 从画面隐去；用 ‹n/m› 翻回本版本再取回。仅活在内存（服务端不落库、reload 后展平）。
   */
  branchTail?: RagTurn[];
  createdAt: string;
}

/** One turn in a retrieval conversation. */
export interface RagTurn {
  id: string;
  role: RagTurnRole;
  /** Present on user turns. */
  question?: string;
  /** Present on assistant turns: the synthesized answer carrying [n] markers. */
  answer?: string;
  /** Sources backing an assistant answer, indexed by the [n] markers (1-based). */
  sources?: RagSourceRef[];
  /** Present on assistant turns: summary of the full recall behind `sources`. */
  retrieval?: RetrievalOverview | null;
  /**
   * Assistant turns: the current version's ordered「思考」trace (思考模型产出 —
   * reasoning interleaved with the retrieval steps it triggered), so a reloaded
   * turn replays the real trace instead of collapsing to the derived summary.
   * Mirrors the latest version; repointed by the ‹n/m› pager. Empty/absent when
   * the model produced no reasoning (then the UI falls back to the derived steps).
   */
  thinking?: ThinkingStep[];
  /**
   * Assistant turns that wrote a note this turn (draftNoteFromConversation /
   * createNote / draftNoteFromMaterial): the note the answer produced, so the UI
   * can offer a「打开笔记」jump. Null when the turn created no note. Derived from
   * the turn's note effect.
   */
  createdNote?: { noteId: string; title: string } | null;
  /** The scope this turn was retrieved under. */
  scope: RetrievalScope;
  /**
   * 朝代 buckets auto-inferred from the question and actually applied to
   * this turn's retrieval (empty when none / dropped by the recall
   * fallback). Surfaced so the UI can show "已按朝代 …" transparently —
   * the filter is the system's inference, not a user setting.
   */
  appliedPeriods?: string[];
  /**
   * Assistant turns: every answer version (regenerations), oldest first. Always
   * has ≥1 entry; answer/sources/retrieval above mirror the last. The web app
   * keeps a client-side cursor for ‹n/m› paging and defaults to the latest.
   */
  versions?: RagAnswerVersion[];
  /**
   * Assistant turns whose (currently shown) answer was stopped mid-generation:
   * mirrors the current version's `stopped`, repointed by the ‹n/m› pager. The
   * UI shows a「已停止」marker. Empty/false on a normally-completed answer.
   */
  stopped?: boolean;
  /**
   * Client-only display cursor: which entry of `versions` the ‹n/m› pager is
   * showing (defaults to the latest). The backend never sets this — on the wire
   * answer/sources/retrieval always mirror the latest version.
   */
  currentVersionIndex?: number;
  createdAt: string;
}

/**
 * Concrete dynasty buckets a document can be tagged with (mirrors the
 * data-processing `DYNASTY_PERIODS` controlled vocabulary). The 朝代 facet's
 * options + the allowlist the BFF validates filter values against. Order is
 * chronological for display.
 */
export const HISTORICAL_DYNASTIES = [
  "先秦",
  "秦汉",
  "魏晋南北朝",
  "隋唐五代",
  "宋辽金",
  "元",
  "明",
  "清",
  "民国",
  "现当代"
] as const;

export type HistoricalDynasty = (typeof HISTORICAL_DYNASTIES)[number];

/** One selectable answer-synthesis model (label only; endpoint/keys stay server-side). */
export interface LlmModelOption {
  id: string;
  label: string;
}

export interface LlmModelsResponse {
  models: LlmModelOption[];
  /** Preset id used when the user picks nothing. */
  defaultModel: string;
}

export interface AskResearchQuestionRequest {
  question: string;
  scope: RetrievalScope;
  /** LLM preset id to answer with; omitted = the service default. */
  model?: string | null;
  /** Continues an existing conversation when present. */
  conversationId?: string | null;
}

export interface AskResearchQuestionResponse {
  conversationId: string;
  /** The assistant turn (answer + sources). */
  turn: RagTurn;
}

/** One entry in the user's conversation history rail. */
export interface ConversationSummary {
  id: string;
  /** First question of the conversation — the display title. */
  title: string;
  /** Number of asks (= assistant answers) in the conversation. */
  turnCount: number;
  createdAt: string;
  lastActiveAt: string;
}

export interface ConversationListResponse {
  conversations: ConversationSummary[];
}

/** Full conversation replay: alternating user/assistant turns, oldest first. */
export interface ConversationDetailResponse {
  id: string;
  turns: RagTurn[];
}

export interface DeleteConversationResponse {
  removedId: string;
}

/**
 * 提交 / 更新 / 清除某个回答版本的赞踩评价。`rating: null` 清除评价（取消赞或踩）。
 * `reasons` / `comment` 仅在 `rating === "down"` 时有意义；`at` 由服务端盖章。
 */
export interface SubmitAnswerFeedbackRequest {
  versionIndex: number;
  rating: RagAnswerRating | null;
  reasons?: RagFeedbackReason[];
  comment?: string | null;
}

export interface SubmitAnswerFeedbackResponse {
  ok: true;
}

/** Full recall of one assistant turn (查看全部命中), sorted by relevance desc. */
export interface RetrievalHitsResponse {
  hits: RagSourceRef[];
}

/** Full text of a source passage with the matched span highlighted (查看原文). */
export interface RagSourcePassageResponse {
  itemId: string;
  itemTitle: string;
  section?: string | null;
  page?: string | null;
  /** Surrounding context text. */
  text: string;
  /** [start, end] character offsets into `text` to highlight; null if unknown. */
  highlight?: [number, number] | null;
}

/**
 * Reader target for jumping from a retrieval hit into the full-book view
 * (命中 → 全书原位定位). Resolved against the document's newest embedding
 * run — chunk ids are only stable within one chunking run, so for hits
 * restored from old conversations `chunkText` may be a different passage
 * than the hit's snippet; callers should cross-check against the snippet
 * before trusting `structureNodeId`/offsets (the web falls back to
 * snippet-text anchoring on mismatch).
 */
export interface RagSourceLocateResponse {
  itemId: string;
  /** The library file whose embedded document produced the hit. */
  fileId: string;
  /**
   * Structure leaf node the chunk was cut from (chapter-aware chunking);
   * null for flat fixed-window chunks — anchor by `chunkText` instead.
   */
  structureNodeId: string | null;
  /** Chunk char offsets into the embedded text (clean text when structured). */
  startChar: number;
  endChar: number;
  /** The chunk's exact text, for substring anchoring in the reader. */
  chunkText: string;
}

// ── 收集箱 (global clipping pool) ─────────────────────────────────────────────

/** quote = 一手引文; insight = AI 洞察; source = 文献指针. */
export type ClippingType = "quote" | "insight" | "source";

/** Where a clipping has been used — powers "我在哪用过它". */
export type ClippingUsageContext = "retrieval" | "thinking" | "argument" | "writing";

export interface ClippingUsage {
  context: ClippingUsageContext;
  /** Short label of the place it was used, e.g. a note title or argument name. */
  label: string;
  /** Id of the consuming object (note / argument / writing) when applicable. */
  refId?: string | null;
  at: string;
}

/** Provenance pointer back to the library source a clipping came from. */
export interface ClippingSource {
  itemId: string;
  itemTitle: string;
  collectionId?: string | null;
  collectionName?: string | null;
  section?: string | null;
  page?: string | null;
  tier?: SourceTier;
  // ── 引用学字段（08 第 3 步）──────────────────────────────────────────────
  // 剪藏落库时由 BFF 从资料著录自动补齐（CollectionStore.add），随引文块
  // 逐字冻结进文稿；参考文献体例（citation.ts）据此成条。全部可缺省。
  /** 著者。 */
  author?: string | null;
  /** 著者朝代（古籍体例的“（清）”前缀）。 */
  dynasty?: string | null;
  /** 出版年。 */
  publicationYear?: string | null;
  /** 出版者。 */
  publisher?: string | null;
  /** 版本 / 底本，如“中华书局点校本”。 */
  edition?: string | null;
  /** 卷次（“卷三”），落库时从章节标签解析。 */
  volume?: string | null;
}

export interface Clipping {
  id: string;
  type: ClippingType;
  /** Short title / heading for the clipping. */
  title: string;
  /** The clipped text (a quote, an insight, or a source description). */
  content: string;
  /** The user's own note attached to this clipping. */
  note?: string | null;
  source?: ClippingSource | null;
  /** Course/project this clipping is referenced by; null = 未归类 (global only). */
  projectId?: string | null;
  usages: ClippingUsage[];
  createdAt: string;
  updatedAt: string;
}

export interface CollectionListResponse {
  clippings: Clipping[];
}

export interface AddClippingRequest {
  type: ClippingType;
  title: string;
  content: string;
  note?: string | null;
  source?: ClippingSource | null;
  projectId?: string | null;
}

export interface AddClippingResponse {
  clipping: Clipping;
}

export interface UpdateClippingRequest {
  title?: string;
  type?: ClippingType;
  note?: string | null;
  projectId?: string | null;
}

export interface UpdateClippingResponse {
  clipping: Clipping;
}

export interface RemoveClippingResponse {
  removedId: string;
}

// ── 思考 (笔记 — free-form notes, 第③层) ─────────────────────────────────────
//
// Note bodies are TipTap (ProseMirror) documents — the same editor engine the
// 写作 module will use. Stored as JSON; the BFF treats it as opaque and only
// traverses it for derived data (citations). Custom node types beyond the
// TipTap defaults: "citationBlock" (attrs = CitationBlockAttrs, material from
// the 收集箱, 第②层).

/** One ProseMirror node in a rich document (structural subset of TipTap JSON). */
export interface RichDocNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: RichDocNode[];
  marks?: Array<{ type: string; attrs?: Record<string, unknown> }>;
  text?: string;
}

/** A full document: a RichDocNode with type "doc" at the root. */
export type NoteDocument = RichDocNode;

/**
 * Node/mark types the note engine produces (apps/web/src/components/editor/
 * useDocumentEditor.ts — StarterKit config + custom extensions). The BFF
 * validates incoming documents against these lists so the table never holds
 * content the editor can't render. Extend BOTH places together.
 */
export const NOTE_DOC_NODE_TYPES = [
  "doc",
  "paragraph",
  "heading",
  "text",
  "blockquote",
  "bulletList",
  "orderedList",
  "listItem",
  "horizontalRule",
  "hardBreak",
  "citationBlock"
] as const;
export type NoteDocNodeType = (typeof NOTE_DOC_NODE_TYPES)[number];

export const NOTE_DOC_MARK_TYPES = ["bold", "italic", "strike", "underline", "link"] as const;
export type NoteDocMarkType = (typeof NOTE_DOC_MARK_TYPES)[number];

/**
 * Attrs of a "citationBlock" node: material inserted from the 收集箱 (or an
 * adopted AI candidate). Kept as an atomic node so 原料 (第②层) never blends
 * into the user's prose (第③层).
 */
export interface CitationBlockAttrs {
  /** Backing clipping id when inserted from the 收集箱; null for adopted AI candidates. */
  clippingId: string | null;
  clippingType: ClippingType;
  content: string;
  source: ClippingSource | null;
  /** 你的看法 attached to this material — encouraged so notes don't collapse into quote piles. */
  comment: string | null;
}

/**
 * A note is `final` (the author's) by default. AI-generated note bodies land as
 * `draft` (+「待确认」) — the constitution's enforcement point: the assistant can
 * only ever write `draft`, and only the author's explicit confirm flips it to
 * `final` (POST /api/notes/:id/confirm). Existing rows default to `final`.
 */
export const NOTE_STATUSES = ["draft", "final"] as const;
export type NoteStatus = (typeof NOTE_STATUSES)[number];

/**
 * Where an AI `draft` note came from — set only by the assistant's
 * draftNoteFromMaterial, surfaced in the draft banner for 溯源 ("这不是 AI 瞎编的").
 * Absent/null on author-written and empty notes.
 */
export interface NoteDraftOrigin {
  kind: "material";
  /** How many 收集箱 clippings fed the draft (0 = drafted from the instruction alone). */
  clippingCount: number;
  /** A few clipping refs for display / trace (capped server-side). */
  clippings: { id: string; label: string }[];
}

export interface Note {
  id: string;
  title: string;
  content: NoteDocument;
  status: NoteStatus;
  /** Set on AI drafts (draftNoteFromMaterial) for 溯源; null otherwise. */
  draftOrigin?: NoteDraftOrigin | null;
  /** Course/project this note belongs to; null = 未归类. */
  projectId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NoteListResponse {
  notes: Note[];
}

/** Both fields optional: the server creates an empty untitled note by default. */
export interface CreateNoteRequest {
  title?: string;
  content?: NoteDocument;
}

export interface CreateNoteResponse {
  note: Note;
}

export interface UpdateNoteRequest {
  title?: string;
  content?: NoteDocument;
}

export interface UpdateNoteResponse {
  note: Note;
}

export interface RemoveNoteResponse {
  removedId: string;
}

export interface ConfirmNoteResponse {
  note: Note;
}

// ── 研究助手 agent (B, v1: 笔记层) ────────────────────────────────────────────
//
// One natural-language turn → the BFF agent loop (apps/api/src/modules/assistant)
// runs tools (建/读/起草笔记) and returns the final answer + the side effects it
// produced. The deterministic `/` commands are a separate, LLM-free path.

/**
 * proposeNoteEdit only: a material block the rewrite wants woven into the new body.
 * The AI only emits a `[[CITE:n]]` / `[[KEEP:k]]` marker inside `proposedText`; the
 * verbatim bytes (`attrs.content`, source) are carried here, read from the real 剪藏
 * / the note's existing block — never authored by the LLM. On 采纳, the editor swaps
 * each marker for a citationBlock built from these attrs (宪法: 原料逐字、采纳才落).
 */
export interface ProposedMaterial {
  /** The token inside the marker in `proposedText`, e.g. "CITE:1" (new 收集箱料) or "KEEP:1" (already-inserted block). */
  marker: string;
  /** Short label for the review chip (剪藏标题 / 出处 / 首句). */
  label: string;
  /** The verbatim material to expand into a citationBlock. */
  attrs: CitationBlockAttrs;
}

/**
 * A state change / proposal the agent made, for the web to act on (navigate /
 * surface a candidate). Discriminated union: note effects target the 笔记 editor,
 * argument effects surface candidates into the 论证 panel. All propose-only ones
 * write nothing until the user 采纳 (propose→adopt 宪法).
 */
export type AssistantAgentEffect = AssistantNoteEffect | AssistantArgumentEffect | AssistantWritingEffect;

/** Effects targeting the notes editor (创建/起草/改写建议). */
export interface AssistantNoteEffect {
  type: "createdNote" | "draftNote" | "proposeNoteEdit" | "rewriteSpan";
  noteId: string;
  title: string;
  /**
   * proposeNoteEdit only: the AI-proposed new body. Plain prose split by blank lines,
   * but it may also contain own-line markers `[[CITE:n]]` (weave in 收集箱料 #n) and
   * `[[KEEP:k]]` (keep the note's k-th existing material block) — resolved against
   * `materials` on 采纳. Nothing is written until then (propose→adopt 宪法).
   */
  proposedText?: string;
  /** proposeNoteEdit only: the materials its `[[CITE:n]]`/`[[KEEP:k]]` markers expand to. */
  materials?: ProposedMaterial[];
  /**
   * rewriteSpan only: a verbatim substring of the note to locate (`anchor`) and the
   * AI-proposed replacement for it. The editor finds the anchor's range and renders an
   * in-place red/green diff over just that span — same propose→adopt; nothing is
   * written until 采纳.
   */
  anchor?: string;
  replacement?: string;
}

/**
 * Effects that stage a CANDIDATE into the 论证 panel — the assistant only ever
 * proposes; the user adopts in the panel (never writes layer ③ directly). Each
 * carries the payload the panel's existing adopt UI already consumes.
 */
export interface AssistantArgumentEffect {
  type:
    | "proposeArgumentClaims"
    | "proposeReasoningChain"
    | "proposeArgumentViewpoints"
    | "proposeArgumentEdit";
  argumentId: string;
  /** The argument's research question — label for the "去论证看《…》" chip. */
  question: string;
  /** proposeArgumentClaims: candidate 子论点 (each with an optional grounded 推理链). */
  claims?: ProposedClaim[];
  /** proposeReasoningChain: the 子论点 the steps are for + the candidate steps. */
  chainClaimId?: string;
  steps?: ProposedStep[];
  /** proposeArgumentViewpoints: candidate 学术对话 (attribution grounded in real sources). */
  viewpoints?: ProposedViewpoint[];
  /** proposeArgumentEdit: which text to reword + the AI-proposed replacement. */
  target?: { kind: "question" } | { kind: "thesis" } | { kind: "claim"; claimId: string };
  proposedText?: string;
}

/**
 * Effects that stage a CANDIDATE into the 写作 (manuscript) editor — the assistant
 * only ever proposes; the user adopts in the editor (绿色 ghost / 就地 diff / ✓✗),
 * never writing layer ③ directly. Grounded in the manuscript's linked 论证 / 收集箱 /
 * its own cited provenance — citation bytes verbatim, never authored by the LLM.
 */
export interface AssistantWritingEffect {
  type:
    | "proposeWritingOutline"
    | "proposeWritingSection"
    | "proposeWritingEdit"
    | "rewriteWritingSpan"
    | "insertWritingCitation"
    | "proposeWritingBibliography"
    | "proposeWritingTitle"
    | "proposeWritingAbstract"
    | "proposeWritingKeywords";
  manuscriptId: string;
  /** The manuscript title — label for the "去写作看《…》" chip. */
  title: string;
  /** proposeWritingTitle: the proposed title (adopted into the 题目 field via the pill). */
  proposedTitle?: string;
  /** proposeWritingOutline: candidate 分节 headings (引言 → 各分论点 → 结论). */
  outline?: string[];
  /** proposeWritingSection / proposeWritingEdit: the target section heading its draft lands under. */
  sectionHeading?: string;
  /** proposeWritingSection / proposeWritingEdit: the drafted section body (prose + inline citation footnotes). */
  paragraphs?: WritingDraftParagraph[];
  /** rewriteWritingSpan: a verbatim substring of the manuscript to locate + the AI-proposed replacement. */
  anchor?: string;
  replacement?: string;
  /** insertWritingCitation: the verbatim 收集箱 clipping to append (as a citation footnote). */
  citation?: CitationBlockAttrs;
  /** proposeWritingBibliography: the deterministically compiled 参考文献 entries (from the doc's cited 出处). */
  bibliography?: string[];
  /** proposeWritingAbstract: the drafted 摘要 paragraph (adopted as a front-matter 「摘要」 section). */
  abstract?: string;
  /** proposeWritingKeywords: the extracted 关键字 (adopted as a front-matter 「关键字」 section). */
  keywords?: string[];
}

/** One tool round, surfaced for transparency ("它做了哪几步"). */
export interface AssistantAgentStep {
  tool: string;
  summary: string;
}

/**
 * 出结果前的「思考」轨迹里的一步（GPT/Claude 式）——工具调用 / 检索阶段 / 推理。
 * 流式时由两条流在客户端合成（探索从检索分步事件 + 检索概览，助手从工具步骤）；
 * 思考模型的回合还会落库一条**有序**轨迹（reasoning 与它引出的工具步交错），
 * 好让历史回合原样回放，而不是塌成派生总结。折叠只显示最后一步，展开看全程。
 */
export type ThinkingStepKind = "reasoning" | "tool" | "retrieval";
export interface ThinkingStep {
  kind: ThinkingStepKind;
  /** 人话标签，如「检索资料库」「分析问题」「思考」。 */
  label: string;
  /** 结果/明细（如「命中 12 段」）或 reasoning 文本；可无。 */
  detail?: string | null;
  /** 工具名（kind = "tool" 时），给〔工具〕标签。 */
  tool?: string | null;
}

/**
 * 助手工具 → 「思考」轨迹里的中文标签。探索 live/历史轨迹与工坊 dock 共用同一张表，
 * 轨迹里一律显示中文说法、不露工具英文名。未收录的工具回退到「处理中」（见下方 helper）。
 */
export const ASSISTANT_TOOL_TRACE_LABELS: Record<string, string> = {
  // 检索 / 读取
  searchLibrary: "检索资料库",
  readDocument: "通读文献",
  findCounterEvidence: "查找反证",
  findNotes: "检索笔记",
  readNote: "读取笔记",
  findArguments: "检索论证",
  readArgument: "读取论证",
  readManuscript: "读取文稿",
  citeToCollection: "存入收集箱",
  // 笔记
  createNote: "新建笔记",
  draftNoteFromMaterial: "起草笔记草稿",
  draftNoteFromConversation: "整理对话成笔记",
  proposeNoteEdit: "生成整篇改写",
  proposeSpanRewrite: "生成片段改写",
  // 论证
  suggestQuestion: "提研究问题",
  checkArgument: "论证体检",
  extractClaims: "提子论点候选",
  proposeReasoningChain: "拟推理链",
  proposeViewpoints: "抽学术观点",
  proposeArgumentEdit: "改论证措辞",
  // 写作
  outlineFromArgument: "生成大纲",
  draftSection: "起草章节",
  proposeWritingEdit: "润色章节",
  proposeWritingSpanRewrite: "改写片段",
  insertCitation: "插入引文",
  buildBibliography: "汇编参考文献",
  proposeWritingTitle: "拟标题",
  proposeWritingAbstract: "写摘要",
  proposeWritingKeywords: "抽关键字"
};

/** 工具名 → 轨迹标签；未收录的工具回退到中文「处理中」，绝不显示英文工具名。 */
export function assistantToolTraceLabel(tool: string): string {
  return ASSISTANT_TOOL_TRACE_LABELS[tool] ?? "处理中";
}

// 思考模型的思维链(reasoning_content)是模型自己的原文，常直接写工具英文代号
// （"我需要调用 searchLibrary…"）。把这些代号替换成中文说法，思考轨迹里就不再露英文。
// 名字按长度降序，避免有前缀重叠时先匹配到短的。\b 在 camelCase 名与中文/空白间成立。
const TOOL_NAME_PATTERN = new RegExp(
  `\\b(${Object.keys(ASSISTANT_TOOL_TRACE_LABELS)
    .sort((a, b) => b.length - a.length)
    .join("|")})\\b`,
  "g"
);

/** 把一段文本里出现的工具英文名替换成中文说法（思维链正文用）。 */
export function humanizeToolNames(text: string): string {
  return text.replace(TOOL_NAME_PATTERN, (name) => ASSISTANT_TOOL_TRACE_LABELS[name] ?? name);
}

/** A library passage searchLibrary surfaced this turn — the readable material behind a [n] citation. */
export interface AssistantAgentSource {
  /** The [n] marker it backs in the reply (1-based). */
  ref: number;
  /** 《文献》·章节 provenance label. */
  label: string;
  /** The retrieved passage text (capped for display). */
  text: string;
  /** Structured provenance, so "加入收集箱" saves a traceable clipping. */
  source?: ClippingSource | null;
  // ── 强检索链补充的富字段（统一编排 阶段1；升级版 searchLibrary 填充）────────
  // 全部可选：旧回合/薄检索工具（findCounterEvidence）产出的来源没有它们。
  // 有它们时，文献页级富渲染（相关度徽章、查看原文、全书定位）才可用。
  /** Chunk 引用 id（`<dpDocumentId>:<chunkId>`）——查看原文 / 全书定位的寻址键。 */
  refId?: string;
  /** Library item uuid（系统库命中为 `public:<documentId>` 伪 id）。 */
  itemId?: string;
  itemTitle?: string;
  section?: string | null;
  page?: string | null;
  tier?: SourceTier;
  /** Semantic relevance 0..1（rerank 分优先于 cosine）。 */
  relevance?: number;
  /** 完整命中文本（`text` 是截断的显示文本）。 */
  snippet?: string;
}

/** Lightweight handle to what the user is currently looking at. */
export interface AssistantAgentContext {
  currentNote?: { id: string; title: string };
  /** The argument the user is viewing (论证板块) — "这个/当前/我的论证" refers to it. */
  currentArgument?: { id: string; question: string };
  /** The manuscript the user is viewing (写作板块) — "这篇文稿/当前稿子" refers to it. */
  currentManuscript?: { id: string; title: string };
  /** Text the user has highlighted in the note — a question usually targets it. */
  selection?: { text: string };
}

/**
 * 哪个面在跟助手说话（统一编排：一个口子、surface 分流 prompt 前言与作答风格）。
 * - "workshop"    — 工坊 dock（笔记/论证/写作 copilot，默认）
 * - "exploration" — 文献页（研究式检索发现；带 [n] 句级引用契约）
 */
export type AssistantSurface = "workshop" | "exploration";

export interface AssistantAgentRequest {
  message: string;
  context?: AssistantAgentContext;
  /** Continue an existing conversation; null/omitted = start a new one. */
  conversationId?: string | null;
  /** 全局「生成模型」选择的 id；null/缺省 = 跟随默认。 */
  model?: string | null;
  /** 提问来自哪个面；缺省 = "workshop"。 */
  surface?: AssistantSurface;
  /**
   * 检索范围（exploration 面传；缺省 = 全部资料）。`auto` 由服务端解析
   * （v1 映射为 all；编排自选收窄上线后升级）。
   */
  scope?: RetrievalScope | null;
}

export interface AssistantAgentResponse {
  conversationId: string;
  /** The persisted turn id — the handle 重新作答 (regenerate) targets. */
  turnId: string;
  reply: string;
  effects: AssistantAgentEffect[];
  steps: AssistantAgentStep[];
  /** Library passages retrieved this turn (searchLibrary), so [n] citations are readable. */
  sources: AssistantAgentSource[];
  /** 有序「思考」轨迹（思考模型：reasoning 与检索步交错）；无思维链时为空。落库供历史回放。 */
  thinking?: ThinkingStep[];
  createdAt: string;
}

/**
 * One regenerated answer for an assistant turn. Unlike exploration, the
 * assistant regenerate is ANSWER-ONLY: it re-runs the loop with the committing
 * tools (createNote/draftNoteFromMaterial/citeToCollection) removed, so a
 * version never creates new artifacts — effects here are propose-only at most.
 */
export interface AssistantAnswerVersion {
  answer: string;
  effects: AssistantAgentEffect[];
  steps: AssistantAgentStep[];
  sources: AssistantAgentSource[];
  /** 本版本的有序「思考」轨迹（思考模型：reasoning 与检索步交错）；无思维链时为空。历史回放用。 */
  thinking?: ThinkingStep[];
  /** 本版本的检索概览（这轮跑过强检索链时有；与探索 RagAnswerVersion 对齐）。 */
  retrieval?: RetrievalOverview | null;
  /** 用户中途「停止」了生成：answer 是已流出的半截。正常答完时为空/false。 */
  stopped?: boolean;
  /** 实际应用的朝代收窄（空 = 无 / 被软回退丢弃）。 */
  appliedPeriods?: string[];
  /** 读者对这个版本的赞 / 踩评价（未评价时为空）。与探索回答同一套（复用 RagAnswerFeedback）。 */
  feedback?: RagAnswerFeedback | null;
  createdAt: string;
}

/** SSE `done` frame of the regenerate stream — a fresh version of an existing turn. */
export interface AssistantRegenerateResponse {
  conversationId: string;
  turnId: string;
  reply: string;
  effects: AssistantAgentEffect[];
  steps: AssistantAgentStep[];
  sources: AssistantAgentSource[];
  /** 这一版的有序「思考」轨迹（思考模型：reasoning 与检索步交错）；无思维链时为空。 */
  thinking?: ThinkingStep[];
  createdAt: string;
}

// 助手对话的持久化与历史（与探索的对话独立——共享 LLM，不共享历史）。

export interface AssistantConversationSummary {
  id: string;
  /** First user message of the conversation. */
  title: string;
  /** 回合数（一行 = 一问一答）。可选：老客户端构造的本地摘要没有。 */
  turnCount?: number;
  createdAt?: string;
  lastActiveAt: string;
}

export interface AssistantConversationListResponse {
  conversations: AssistantConversationSummary[];
}

/** One stored turn = a user message + the assistant's reply + its side effects. */
export interface AssistantConversationTurn {
  id: string;
  question: string;
  answer: string;
  effects: AssistantAgentEffect[];
  steps: AssistantAgentStep[];
  sources: AssistantAgentSource[];
  /** 这一轮检索所用的范围（exploration 面的回合有；纯工坊回合为 null）。 */
  scope?: RetrievalScope | null;
  /**
   * 分支树：这一回合从**哪个回合的哪个回答版本**续下来（GPT/Claude 式分支）。
   * 根回合（对话首问）为 null。重新作答不改父子——只给父回合追加版本；追问才建
   * 子回合、其父指向当时展示的那一版。前端据此在加载时重建当前路径 + 各版本的续话。
   */
  parentTurnId?: string | null;
  parentVersionIndex?: number | null;
  /** 最新版本的有序「思考」轨迹（思考模型产出）；历史回合据它回放，无思维链时为空。 */
  thinking?: ThinkingStep[];
  /** 最新版本的检索概览（这轮跑过强检索链时有）——「查看全部命中」入口据它显隐。 */
  retrieval?: RetrievalOverview | null;
  /** 最新版本是否被中途「停止」（answer 是半截）；历史回放据它标「已停止」。 */
  stopped?: boolean;
  /**
   * Every answer version (regenerations), oldest first. Always has ≥1 entry;
   * answer/effects/steps/sources above mirror the last. Drives ‹n/m› paging.
   */
  versions?: AssistantAnswerVersion[];
  createdAt: string;
}

export interface AssistantConversationDetailResponse {
  id: string;
  turns: AssistantConversationTurn[];
}

export interface AssistantRemoveConversationResponse {
  removedId: string;
}

// ── 论证 (argument — 面向一个具体研究问题、结构化, 第③层) ─────────────────────
//
// An argument answers one research question: a 观点空间 of existing scholarly
// positions, your 核心论点 (with marked relations to those positions), and
// 子论点 each backed by evidence drawn from the 收集箱. The web app builds
// against these today with a localStorage store (apps/web/src/stores/
// arguments.ts); the BFF will own them later.

/** 用状态,不用进度百分比 (平台核心理念 §9). */
export const ARGUMENT_STATUSES = ["draft", "in_progress", "complete"] as const;
export type ArgumentStatus = (typeof ARGUMENT_STATUSES)[number];

/** An existing scholarly position your thesis responds to (观点空间). */
/** The document a viewpoint's scholar is cited from (关联文献). */
export interface ViewpointSource {
  /** Library item id / dp document id; "" for a drag-uploaded placeholder. */
  itemId: string;
  /** Display title / file name. */
  fileName: string;
  /** Optional 页/章 locator (kept in the model; may be ""). */
  locator: string;
}

export interface ArgumentViewpoint {
  id: string;
  summary: string;
  scholar: string;
  work: string;
  year?: string | null;
  /** 关联文献（出处）；null / 缺省 = 未关联。 */
  source?: ViewpointSource | null;
}

/** How your thesis relates to an existing viewpoint. */
export type ViewpointRelationType = "support" | "refute" | "revise";

// ── 论证里引用的史料 (argument-scoped, 第③层) ────────────────────────────────
//
// A 史料 is a source document cited by an argument, plus the specific passages
// the researcher 划选 from it and an optional 角色 (新见/核心/对读). Stored with
// the argument (jsonb), replaced wholesale like viewpoints/claims.

export type ArgumentShiliaoRole = "novel" | "core" | "collation";

/** One passage the researcher picked from a 史料 (id from the structure node / clipping). */
export interface ArgumentShiliaoPassage {
  id: string;
  text: string;
}

export interface ArgumentShiliao {
  id: string;
  /** Source label (文献名 / 著作名). */
  title: string;
  /** Library item id / dp document id; null for a pure hand entry / clipping. */
  itemId: string | null;
  /** Library file id (for structure fetch); null for system-library / clipping sources. */
  fileId: string | null;
  /** Whether the source is a 系统库 document (structure fetched by document id). */
  systemDoc: boolean;
  fileName: string;
  /** Backing 收集箱 clipping id when dragged in; null otherwise. */
  clippingId: string | null;
  /** Passages the researcher 划选 from the source. */
  passages: ArgumentShiliaoPassage[];
  role: ArgumentShiliaoRole | null;
  /** For role='core': linked 学术对话 viewpoint ids (前人解读). */
  linkedViewpointIds: string[];
}

export interface ViewpointRelation {
  viewpointId: string;
  type: ViewpointRelationType;
}

/**
 * Evidence bound to a sub-claim — same provenance shape as a 收集箱 clipping
 * (self-contained; survives the clipping's deletion). 一手引文 (quote) 优先于
 * AI 洞察 (insight): 洞察只能帮你想,不能当最终证据 (设计评审 D4).
 */
export interface ArgumentEvidence {
  id: string;
  /** Backing clipping id when taken from the 收集箱; null when added by hand. */
  clippingId: string | null;
  clippingType: ClippingType;
  content: string;
  source: ClippingSource | null;
  comment: string | null;
}

/**
 * One step in a sub-claim's reasoning chain (A⇒B⇒C): a logical statement the
 * researcher writes, optionally annotated with one supporting citation (shown
 * on hover). The citation is a verbatim 收集箱 clipping — AI never fabricates it.
 */
export interface ArgumentStep {
  id: string;
  /** The logical statement of this step. */
  text: string;
  /** Optional supporting citation; null = an inference step with no source yet. */
  citation?: ArgumentEvidence | null;
}

/** A sub-claim (子论点) decomposing the thesis, supported by a reasoning chain. */
export interface ArgumentClaim {
  id: string;
  text: string;
  /** The reasoning chain that supports this sub-claim. */
  steps: ArgumentStep[];
}

export interface Argument {
  id: string;
  /** The research question this argument answers. */
  question: string;
  status: ArgumentStatus;
  viewpoints: ArgumentViewpoint[];
  /** Your thesis (核心论点) and its marked relations to the viewpoints. */
  thesisText: string;
  thesisRelations: ViewpointRelation[];
  claims: ArgumentClaim[];
  /** 史料 cited by this argument (源材料 + 划选片段 + 角色). */
  shiliao: ArgumentShiliao[];
  /** Notes the researcher linked to this argument (源材料 for thesis/claims). */
  linkedNoteIds: string[];
  /** Course/project this argument belongs to; null = 未归类. */
  projectId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ArgumentListResponse {
  arguments: Argument[];
}

// ── 论证助手候选 (assistant proposes → user adopts in the 论证 panel) ──────────
//
// The assistant NEVER writes the argument layer; it proposes these candidates
// (from the ✨ panel buttons OR the assistant conversation — one capability, two
// triggers) and the panel's existing adopt UI commits them. Evidence/attribution
// is always grounded in the user's real 剪藏/文献 — never fabricated.

/** A candidate reasoning step; `citation` is built verbatim from a real 剪藏 (or null). */
export interface ProposedStep {
  text: string;
  citation: ArgumentEvidence | null;
}

/** A candidate 子论点 with its (optional) grounded 推理链. */
export interface ProposedClaim {
  text: string;
  steps: ProposedStep[];
}

/** A candidate 学术对话 — scholar/work/year copied verbatim from a real source, never invented. */
export interface ProposedViewpoint {
  scholar: string;
  work: string;
  year: string;
  relation: ViewpointRelationType;
  summary: string;
}

export interface ArgumentClaimsResponse {
  claims: ProposedClaim[];
  /** User-facing note when nothing was proposed (材料不足 etc.). */
  notice?: string;
}

export interface ArgumentChainResponse {
  steps: ProposedStep[];
  notice?: string;
}

export interface ArgumentViewpointsResponse {
  viewpoints: ProposedViewpoint[];
  notice?: string;
}

/** The server creates an empty draft by default. */
export interface CreateArgumentRequest {
  question?: string;
}

export interface CreateArgumentResponse {
  argument: Argument;
}

/** Structured fields are replaced wholesale when present (document-style PATCH). */
export interface UpdateArgumentRequest {
  question?: string;
  status?: ArgumentStatus;
  viewpoints?: ArgumentViewpoint[];
  thesisText?: string;
  thesisRelations?: ViewpointRelation[];
  claims?: ArgumentClaim[];
  shiliao?: ArgumentShiliao[];
  linkedNoteIds?: string[];
}

export interface UpdateArgumentResponse {
  argument: Argument;
}

export interface RemoveArgumentResponse {
  removedId: string;
}

// ── 写作 (manuscript — 把你的话(主)和引文(证)编织成稿, 第③层) ────────────────
//
// A manuscript is a TipTap document on the same editor engine as 笔记
// (citation blocks carry provenance, so 引用自动成形 at export time). Its
// primary supply is the evidence chains of the arguments it links (设计评审
// E1). The web app builds against these today with a localStorage store
// (apps/web/src/stores/manuscripts.ts); the BFF will own them later.

export const MANUSCRIPT_STATUSES = ["drafting", "revising", "complete"] as const;
export type ManuscriptStatus = (typeof MANUSCRIPT_STATUSES)[number];

export interface Manuscript {
  id: string;
  title: string;
  /** Same rich-document JSON as notes — one text engine across 思考/写作.
   *  摘要/关键字 are front-matter **sections inside this doc** (recognized headings),
   *  not separate fields — the body owns them; the rail only mirrors + navigates. */
  content: NoteDocument;
  /** Arguments this manuscript draws on (供稿来源, E1). */
  argumentIds: string[];
  status: ManuscriptStatus;
  /** Course/project this manuscript belongs to; null = 未归类. */
  projectId?: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Citation style for insert/export formatting. "gbt7714" = 中文史学体例
 * （GB/T 7714 + 古籍体例按条目性质自动分流，见 citation.ts）。
 */
export type CitationStyle = "chicago" | "mla" | "gbt7714";
export type NotePlacement = "footnote" | "endnote";

export interface ManuscriptListResponse {
  manuscripts: Manuscript[];
}

/** The server creates an untitled manuscript with an empty document by default. */
export interface CreateManuscriptRequest {
  title?: string;
  content?: NoteDocument;
}

export interface CreateManuscriptResponse {
  manuscript: Manuscript;
}

export interface UpdateManuscriptRequest {
  title?: string;
  content?: NoteDocument;
  argumentIds?: string[];
  status?: ManuscriptStatus;
}

export interface UpdateManuscriptResponse {
  manuscript: Manuscript;
}

export interface RemoveManuscriptResponse {
  removedId: string;
}

// ── 写作助手候选 (assistant proposes → user works into the manuscript) ──────────
//
// One capability, two triggers (镜像论证): the 写作面板 ✨ direct endpoints
// (POST /api/assistant/writing/{outline,section}) and — later — the assistant
// conversation call the SAME backend generators (writingGeneration.ts). Output is
// always grounded in the manuscript's linked 论证 (its 子论点 + verbatim 证据链,
// 设计评审 E1); the LLM writes only the connective prose, never the 史料 bytes.

/**
 * One inline run of a drafted section: the researcher-voiced prose the AI組织,
 * or a verbatim citation footnote ([n]). Citation bytes come from a real
 * 论证证据 (ultimately a 收集箱剪藏) — never authored by the LLM (宪法).
 */
export type WritingDraftRun =
  | { kind: "text"; text: string }
  | { kind: "cite"; attrs: CitationBlockAttrs };

/** A drafted paragraph = a sequence of inline runs (prose + inline citation footnotes). */
export type WritingDraftParagraph = WritingDraftRun[];

/** POST /api/assistant/writing/outline — candidate 分节大纲 from the linked 论证. */
export interface WritingOutlineResponse {
  /** Section headings (引言 → 各分论点 → 结论), grounded in the linked 论证 skeleton. */
  outline: string[];
  /** User-facing note when nothing was proposed (没关联论证 / 论证还没立论点 etc.). */
  notice?: string;
}

/** POST /api/assistant/writing/section — a drafted section as paragraphs of inline runs. */
export interface WritingSectionResponse {
  paragraphs: WritingDraftParagraph[];
  notice?: string;
}

/** POST /api/assistant/writing/title — a proposed manuscript title from its content + linked 论证. */
export interface WritingTitleResponse {
  /** The proposed title (empty when nothing could be proposed — see notice). */
  title: string;
  notice?: string;
}

/** POST /api/assistant/writing/abstract — a proposed 摘要 from the manuscript's content + linked 论证. */
export interface WritingAbstractResponse {
  abstract: string;
  notice?: string;
}

/** POST /api/assistant/writing/keywords — proposed 关键字 extracted from the manuscript's content + linked 论证. */
export interface WritingKeywordsResponse {
  keywords: string[];
  notice?: string;
}

// ── 引文体例格式化（确定性程序，前后端共用）────────────────────────────────
export { extractVolumeFromSection, formatBibliographyEntry, formatCitationNote } from "./citation.js";

// ── 中国历史纪年（历法归一化：朝代-皇帝-年号 年表 + 换算/解析，前后端共用）──
export {
  CHRONOLOGY,
  DYNASTY_PERIOD_RANGES,
  DYNASTY_PERIOD_GROUPS,
  addYears,
  spanYears,
  findDynasty,
  dynastyPeriodRange,
  dynastyTagRange,
  findEraCluster,
  resolveDateSpec,
  parseChineseDate,
  parseRegnalYear,
  formatRegnalYear,
  formatYear,
  formatYearRange,
  formatYearRanges,
  mergeYearRanges,
  formatDateSpec
} from "./chronology.js";
export type {
  ChronologyDynasty,
  ChronologyEmperor,
  ChronologyEra,
  LibraryDateSpec,
  ResolvedYearRange
} from "./chronology.js";
