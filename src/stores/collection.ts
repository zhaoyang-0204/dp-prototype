import { defineStore } from "pinia";

// 原型桩：真实应用里「收集箱」是探索模块的剪藏池（stores/collection → api/exploration）。
// 资料台预览用不到它，只保留顶栏读取的 count / ensureLoaded 以免报错。
export const useCollectionStore = defineStore("collection", {
  state: () => ({
    count: 0,
    items: [] as unknown[]
  }),
  actions: {
    async ensureLoaded(): Promise<void> {
      // mock：无剪藏数据。
    }
  }
});
