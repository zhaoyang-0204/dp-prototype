import { defineStore } from "pinia";

// 原型桩：真实应用里这是全局助手/收集箱的右侧停靠面板状态。
// 资料台预览只用到 panel / toggle（顶栏两个按钮切换），不接任何后端。
type Panel = null | "collection" | "assistant";

export const useAssistantStore = defineStore("assistant", {
  state: () => ({
    panel: null as Panel
  }),
  actions: {
    toggle(name: Exclude<Panel, null>): void {
      this.panel = this.panel === name ? null : name;
    }
  }
});
