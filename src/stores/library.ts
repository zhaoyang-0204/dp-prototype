import { defineStore } from "pinia";
import {
  startItemAutoPipeline,
  batchDeleteLibraryItemFiles as requestBatchDeleteLibraryItemFiles,
  cancelLibraryFileProcessing as requestCancelLibraryFileProcessing,
  abortStuckProcessing as requestAbortStuckProcessing,
  createLibraryCollection as requestCreateLibraryCollection,
  deleteLibraryCollection as requestDeleteLibraryCollection,
  deleteLibraryItemFile as requestDeleteLibraryItemFile,
  deleteLibraryItems as requestDeleteLibraryItems,
  fetchLibraryCollections,
  fetchLibraryItems,
  moveLibraryItems as requestMoveLibraryItems,
  processLibraryFiles as requestProcessLibraryFiles,
  syncLibraryItemProcessing as requestSyncLibraryItemProcessing,
  uploadLibraryItem as requestUploadLibraryItem,
  precheckLibraryUpload as requestPrecheckLibraryUpload,
  createLibraryReference as requestCreateLibraryReference,
  updateLibraryCollection as requestUpdateLibraryCollection,
  triggerDataProcessing as requestTriggerDataProcessing,
  triggerEmbedding as requestTriggerEmbedding,
  syncDataProcessing as requestSyncDataProcessing,
  syncEmbedding as requestSyncEmbedding,
  cancelDataProcessing as requestCancelDataProcessing,
  cancelEmbedding as requestCancelEmbedding,
  fetchItemPipeline,
  fetchFileText as requestFetchFileText,
  saveFileText as requestSaveFileText,
  recatalogLibraryItem,
  updateLibraryItem as requestUpdateLibraryItem,
  type UpdateLibraryItemMetadataRequest,
  type CancelLibraryFileProcessingResponse,
  type ProcessLibraryFilesRequest,
  type ProcessLibraryFilesResponse,
  type SyncLibraryItemProcessingResponse,
  type PipelineCancelResponse
} from "../api/library";
import type { BatchDeleteLibraryItemFilesResponse, FilePipelineStatus } from "@ai4humanities/shared";
import type { LibraryCollection, LibraryItem, LibraryScope, LibraryVisibility } from "../types/library";

type CollectionDraft = {
  name: string;
  description: string;
  tags: string[];
  visibility: LibraryVisibility;
};

// 服务器是唯一事实源。此前这里有一层 localStorage 持久化 + API 失败时静默
// 写本地的「前端缓存」兜底(local- 假集合、本地删除/移动、favorite 幻觉),
// 用户以为保存成功、换设备即丢 —— 2026-07 走查后整层拆除:写操作失败一律
// 向上抛错,由视图明确报错。
type LoadState = {
  collections: LibraryCollection[];
  items: LibraryItem[];
  loadedScopes: LibraryScope[];
  itemsLoaded: boolean;
  collectionsLoading: boolean;
  itemsLoading: boolean;
  lastError: string | null;
  /**
   * Latest structuring + embedding status per file (OCR status lives on the
   * file itself). Keyed by globally-unique fileId; populated by
   * `loadItemPipeline` and refreshed on trigger / poll. Transient — not
   * persisted, the server is the source of truth.
   */
  pipelineByFile: Record<string, FilePipelineStatus>;
  // 刚提交自动处理、服务端还没建出任务行的条目:60s 宽限内标"处理中"。
  pipelinePending: Record<string, number>;
};

function cloneItem(item: LibraryItem): LibraryItem {
  return {
    ...item,
    collectionId: item.collectionId ?? null,
    tags: [...item.tags],
    ...(item.files ? { files: item.files.map((file) => ({ ...file })) } : {})
  };
}

function normalizeCollection(collection: LibraryCollection): LibraryCollection {
  return {
    ...collection,
    description: collection.description ?? "",
    tags: Array.isArray(collection.tags) ? [...collection.tags] : []
  };
}

function sortCollections(list: LibraryCollection[]): LibraryCollection[] {
  return [...list].sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
}

export const useLibraryArchiveStore = defineStore("libraryArchive", {
  state: (): LoadState => ({
    collections: [],
    items: [],
    loadedScopes: [],
    itemsLoaded: false,
    collectionsLoading: false,
    itemsLoading: false,
    lastError: null,
    pipelineByFile: {},
    pipelinePending: {}
  }),
  actions: {
    replaceCollection(nextCollection: LibraryCollection) {
      this.collections = sortCollections([
        normalizeCollection(nextCollection),
        ...this.collections.filter((collection) => collection.id !== nextCollection.id)
      ]);
    },
    replaceItem(nextItem: LibraryItem) {
      this.items = [cloneItem(nextItem), ...this.items.filter((item) => item.id !== nextItem.id)];
    },
    replaceCollectionsForScope(scope: LibraryScope, nextCollections: LibraryCollection[]) {
      const otherCollections = this.collections.filter((collection) => collection.scope !== scope);
      this.collections = sortCollections([...nextCollections.map(normalizeCollection), ...otherCollections]);
    },
    replaceItems(nextItems: LibraryItem[]) {
      this.items = nextItems.map(cloneItem);
    },
    applyCollections(nextCollections: LibraryCollection[]) {
      for (const collection of nextCollections) {
        this.replaceCollection(collection);
      }
    },
    async loadCollections(scope: LibraryScope = "mine", options: { force?: boolean } = {}) {
      if (!options.force && this.loadedScopes.includes(scope)) {
        return;
      }

      this.collectionsLoading = true;
      try {
        const result = await fetchLibraryCollections(scope);
        this.replaceCollectionsForScope(scope, result.collections);
        this.loadedScopes = Array.from(new Set([...this.loadedScopes, scope]));
        this.lastError = null;
      } catch (error) {
        this.lastError = error instanceof Error ? error.message : "Load library collections failed";
        throw error;
      } finally {
        this.collectionsLoading = false;
      }
    },
    async ensureItemsLoaded(options: { force?: boolean } = {}) {
      if (!options.force && this.itemsLoaded) {
        return;
      }

      this.itemsLoading = true;
      try {
        const result = await fetchLibraryItems();
        this.replaceItems(result.items);
        this.applyPipelinePending();
        this.itemsLoaded = true;
        this.lastError = null;
      } catch (error) {
        this.lastError = error instanceof Error ? error.message : "Load library items failed";
        throw error;
      } finally {
        this.itemsLoading = false;
      }
    },
    async ensureMineCollectionsLoaded() {
      await Promise.all([this.loadCollections("mine"), this.ensureItemsLoaded()]);
    },
    async createCollection(input: CollectionDraft): Promise<{ collection: LibraryCollection }> {
      const result = await requestCreateLibraryCollection({
        name: input.name,
        description: input.description,
        tags: input.tags,
        visibility: input.visibility
      });

      this.replaceCollection(result.collection);
      this.loadedScopes = Array.from(new Set([...this.loadedScopes, "mine"]));
      return { collection: result.collection };
    },
    async updateCollection(id: string, input: CollectionDraft): Promise<{ collection: LibraryCollection }> {
      const result = await requestUpdateLibraryCollection(id, {
        name: input.name,
        description: input.description,
        tags: input.tags,
        visibility: input.visibility
      });

      this.replaceCollection(result.collection);
      return { collection: result.collection };
    },
    async deleteCollection(id: string): Promise<void> {
      await requestDeleteLibraryCollection(id);
      this.collections = this.collections.filter((collection) => collection.id !== id);
      this.items = this.items.filter((item) => item.collectionId !== id);
    },
    async moveItemsToCollection(ids: string[], collectionId: string | null): Promise<void> {
      const result = await requestMoveLibraryItems({ itemIds: ids, collectionId });
      for (const item of result.items) {
        this.replaceItem(item);
      }
      this.applyCollections(result.collections);
    },
    async uploadItem(
      file: File,
      collectionId: string | null,
      itemId?: string | null,
      onProgress?: (progress: number) => void,
      options?: { autoProcess?: boolean; structuringModel?: string | null }
    ) {
      const result = await requestUploadLibraryItem(
        {
          file,
          collectionId,
          ...(itemId !== undefined ? { itemId } : {}),
          ...(options?.autoProcess ? { autoProcess: true } : {}),
          ...(options?.structuringModel ? { structuringModel: options.structuringModel } : {})
        },
        onProgress
      );
      this.replaceItem(result.item);
      this.applyCollections(result.collections);
      this.itemsLoaded = true;
      this.lastError = null;

      return result;
    },
    /** Precheck a file's SHA-256 against reusable (system / own-library) copies. */
    async precheckUpload(sha256: string, fileName: string) {
      return requestPrecheckLibraryUpload(sha256, fileName);
    },
    /** Create a pure-pointer reference item (reuse an already-processed doc). */
    async createReference(input: Parameters<typeof requestCreateLibraryReference>[0]) {
      const result = await requestCreateLibraryReference(input);
      this.replaceItem(result.item);
      this.applyCollections(result.collections);
      this.itemsLoaded = true;
      this.lastError = null;
      return result;
    },
    async deleteItems(ids: string[]): Promise<void> {
      const result = await requestDeleteLibraryItems({ itemIds: ids });
      const deletedIds = new Set(result.deletedItemIds);
      this.items = this.items.filter((item) => !deletedIds.has(item.id));
      this.applyCollections(result.collections);
    },
    async processItemFiles(itemId: string, input: ProcessLibraryFilesRequest): Promise<ProcessLibraryFilesResponse> {
      const result = await requestProcessLibraryFiles(itemId, input);
      if (result.item) {
        this.replaceItem(result.item);
      }
      this.lastError = null;
      return result;
    },
    async syncItemProcessing(itemId: string): Promise<SyncLibraryItemProcessingResponse> {
      // Lightweight reconciliation: ask the BFF to check the OCR service for
      // every in-flight file on this item and apply any settled state. This is
      // what the workbench polls while there are running tasks — it's the path
      // that catches missed callbacks.
      const result = await requestSyncLibraryItemProcessing(itemId);
      if (result.item) {
        this.replaceItem(result.item);
      }
      return result;
    },
    async cancelFileProcessing(itemId: string, fileId: string): Promise<CancelLibraryFileProcessingResponse> {
      const result = await requestCancelLibraryFileProcessing(itemId, fileId);
      if (result.item) {
        this.replaceItem(result.item);
      }
      return result;
    },

    /** Clear files stuck at `uploaded` with no job (the "停止" fallback). */
    async abortStuckProcessing(itemId: string): Promise<void> {
      const result = await requestAbortStuckProcessing(itemId);
      if (result.item) {
        this.replaceItem(result.item);
      }
    },

    // ───────── post-OCR 流水线:结构化 / 向量化 ─────────

    /** Pull every file's structuring + embedding status for an item into `pipelineByFile`. */
    async loadItemPipeline(itemId: string): Promise<void> {
      try {
        const result = await fetchItemPipeline(itemId);
        const next = { ...this.pipelineByFile };
        for (const file of result.files) {
          next[file.fileId] = file;
        }
        this.pipelineByFile = next;
      } catch (error) {
        // Non-fatal: the rail just shows the last-known / "未做" state.
        this.lastError = error instanceof Error ? error.message : "读取处理状态失败";
      }
    },

    async triggerStructuring(itemId: string, fileId: string): Promise<void> {
      await requestTriggerDataProcessing(itemId, fileId);
      await this.loadItemPipeline(itemId);
    },

    async triggerEmbedding(itemId: string, fileId: string): Promise<void> {
      await requestTriggerEmbedding(itemId, fileId);
      await this.loadItemPipeline(itemId);
    },

    async cancelStructuring(itemId: string, fileId: string): Promise<PipelineCancelResponse> {
      const result = await requestCancelDataProcessing(itemId, fileId);
      await this.loadItemPipeline(itemId);
      return result;
    },

    async cancelEmbeddingJob(itemId: string, fileId: string): Promise<PipelineCancelResponse> {
      const result = await requestCancelEmbedding(itemId, fileId);
      await this.loadItemPipeline(itemId);
      return result;
    },

    /** Patch an item's basic metadata (title/type/author/date/source/tags). */
    async updateItemMeta(itemId: string, patch: UpdateLibraryItemMetadataRequest): Promise<void> {
      const result = await requestUpdateLibraryItem(itemId, patch);
      this.replaceItem(result.item);
      this.lastError = null;
    },

    /**
     * 批量「开始自动处理」:每部文献标记自动接力 + 已有文字的立即续跑,
     * 还没取文/失败的文件提交处理。服务端接管后续,浏览器可关。
     */
    /**
     * 提交是发射后不管的:接口返回时服务端还没建出 processing 任务行,
     * 立即刷新会拿到一张"没人在跑"的快照,列表停在未入库、轮询也不会启动。
     * 所以提交后先把条目乐观标成"处理中"(60s 宽限),轮询由此启动,
     * 服务端真状态(pipelineActive/status)一出现就接管并清掉宽限。
     */
    applyPipelinePending() {
      const now = Date.now();
      for (const item of this.items) {
        const expiresAt = this.pipelinePending[item.id];
        if (!expiresAt) continue;
        if (expiresAt <= now || item.pipelineActive || item.status === "processing") {
          delete this.pipelinePending[item.id];
          continue;
        }
        item.pipelineActive = true;
      }
    },

    async autoProcessItems(entries: Array<{ id: string; redo?: boolean }>): Promise<void> {
      // 全自动 = 标记文件为 auto-pipeline + 交给 DP-native 接力(结构化→自动入库)。
      // DP 自己取文本+OCR,不再需要 BFF 的 files/process 取文本步骤。
      for (const { id: itemId, redo } of entries) {
        await startItemAutoPipeline(itemId, { redo: redo === true });
        this.pipelinePending[itemId] = Date.now() + 60_000;
      }
      await this.ensureItemsLoaded({ force: true });
    },

    /** 重新著录(AI 覆盖著录的 AI 可产字段)。 */
    async recatalogItem(itemId: string, fileId: string): Promise<void> {
      const result = await recatalogLibraryItem(itemId, fileId);
      this.replaceItem(result.item);
      this.lastError = null;
    },

    // ───────── 校对 ─────────

    async loadFileText(itemId: string, fileId: string): Promise<string> {
      const result = await requestFetchFileText(itemId, fileId);
      return result.text;
    },

    /** Save corrected text; `markProofread` flips the file to 已校对(ready). */
    async saveProofread(
      itemId: string,
      fileId: string,
      text: string,
      markProofread: boolean
    ): Promise<void> {
      const result = await requestSaveFileText(itemId, fileId, { text, markProofread });
      if (result.item) {
        this.replaceItem(result.item);
      }
      this.lastError = null;
    },

    /**
     * Reconcile any in-flight structuring + embedding jobs of the item (recovers
     * dropped callbacks), then refresh the rail. Polled by the workbench
     * alongside OCR sync while anything is running. Returns whether anything is
     * still in flight, so the poller knows to keep going.
     */
    async syncItemPipeline(itemId: string): Promise<{ stillProcessing: number; ok: boolean }> {
      let stillProcessing = 0;
      let ok = true;
      try {
        const [s, e] = await Promise.all([
          requestSyncDataProcessing(itemId),
          requestSyncEmbedding(itemId)
        ]);
        stillProcessing = s.stillProcessing + e.stillProcessing;
      } catch {
        // dp unreachable this tick — the server-side reconciler will still make
        // progress; report ok=false so the poller can back off + surface a
        // "temporarily unavailable" notice instead of hammering silently.
        ok = false;
      }
      await this.loadItemPipeline(itemId);
      return { stillProcessing, ok };
    },
    async refreshItemsIfStale(): Promise<void> {
      // Force a fresh fetch — used by the workbench while files are still
      // processing so the UI picks up new statuses from server callbacks.
      try {
        await this.ensureItemsLoaded({ force: true });
      } catch (error) {
        this.lastError = error instanceof Error ? error.message : "刷新资料库失败";
      }
    },
    async deleteItemFile(itemId: string, fileId: string): Promise<void> {
      const result = await requestDeleteLibraryItemFile(itemId, fileId);
      this.replaceItem(result.item);
      this.applyCollections(result.collections);
      this.itemsLoaded = true;
      this.lastError = null;
    },
    async batchDeleteItemFiles(itemId: string, fileIds: string[]): Promise<BatchDeleteLibraryItemFilesResponse> {
      const result = await requestBatchDeleteLibraryItemFiles(itemId, { fileIds });
      if (result.item) {
        this.replaceItem(result.item);
      }
      this.applyCollections(result.collections);
      this.itemsLoaded = true;
      this.lastError = null;
      return result;
    }
  }
});
