import { onUnmounted, watch } from "vue";
import { storeToRefs } from "pinia";
import { useLibraryArchiveStore as useArchiveStore } from "../stores/library";

export function useLibraryArchive() {
  const store = useArchiveStore();
  const { collections, items, collectionsLoading, itemsLoading, lastError, pipelineByFile } =
    storeToRefs(store);

  return {
    collections,
    items,
    collectionsLoading,
    itemsLoading,
    lastError,
    pipelineByFile,
    loadItemPipeline: store.loadItemPipeline,
    triggerStructuring: store.triggerStructuring,
    triggerEmbedding: store.triggerEmbedding,
    cancelStructuring: store.cancelStructuring,
    cancelEmbeddingJob: store.cancelEmbeddingJob,
    syncItemPipeline: store.syncItemPipeline,
    loadFileText: store.loadFileText,
    saveProofread: store.saveProofread,
    updateItemMeta: store.updateItemMeta,
    recatalogItem: store.recatalogItem,
    autoProcessItems: store.autoProcessItems,
    ensureMineCollectionsLoaded: store.ensureMineCollectionsLoaded,
    ensureItemsLoaded: store.ensureItemsLoaded,
    loadCollections: store.loadCollections,
    createCollection: store.createCollection,
    updateCollection: store.updateCollection,
    deleteCollection: store.deleteCollection,
    deleteItemFile: store.deleteItemFile,
    batchDeleteItemFiles: store.batchDeleteItemFiles,
    uploadItem: store.uploadItem,
    precheckUpload: store.precheckUpload,
    createReference: store.createReference,
    processItemFiles: store.processItemFiles,
    syncItemProcessing: store.syncItemProcessing,
    cancelFileProcessing: store.cancelFileProcessing,
    abortStuckProcessing: store.abortStuckProcessing,
    refreshItemsIfStale: store.refreshItemsIfStale,
    moveItemsToCollection: store.moveItemsToCollection,
    deleteItems: store.deleteItems
  };
}

/**
 * 列表里有"处理中"的文献时每 8s 刷一次,全部落定自动停。列表页挂上它,
 * 状态点(处理中→已入库)就会自己走完,不用手动刷新。
 */
export function useItemsAutoRefresh() {
  const store = useArchiveStore();
  const { items } = storeToRefs(store);
  let timer: ReturnType<typeof setInterval> | null = null;
  const stop = () => {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  };
  watch(
    () => items.value.some((item) => item.pipelineActive || item.status === "processing"),
    (active) => {
      if (active && !timer) {
        timer = setInterval(() => {
          void store.ensureItemsLoaded({ force: true });
        }, 8000);
      } else if (!active) {
        stop();
      }
    },
    { immediate: true }
  );
  onUnmounted(stop);
}
