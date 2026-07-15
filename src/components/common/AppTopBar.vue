<script setup lang="ts">
// 平台全局顶栏：品牌 + 四个模式页签 + 右侧「资料台 / 收集箱 / 研究助手 / 用户菜单」。
// 工坊各模式与资料台共用同一条顶栏，差异只走两个 props：
//   · libraryActive —— 当前在资料台：右侧「资料台」入口呈选中态，四个模式页签均不高亮；
//   · showAssistant —— 「研究助手」按钮是否出现（探索模式与资料台都不挂助手）。
import { computed, onMounted } from "vue";
import { useRoute } from "vue-router";
import { useCollectionStore } from "../../stores/collection";
import { useAssistantStore } from "../../stores/assistant";
import AppUserMenu from "./AppUserMenu.vue";

const props = withDefaults(defineProps<{
  /** 当前是否在资料台：「资料台」入口呈选中态、模式页签不高亮。 */
  libraryActive?: boolean;
  /** 是否显示「研究助手」按钮（探索是检索界面、资料台是整理界面，都不挂助手）。 */
  showAssistant?: boolean;
}>(), {
  libraryActive: false,
  showAssistant: false
});

const collection = useCollectionStore();
const assistant = useAssistantStore();
const route = useRoute();

// 四个模式是平级工作台（设计评审 §A2）：探索（RAG 检索对话）/ 笔记（思考）/ 论证 / 写作。
const modes = [
  { name: "workshop-literature", label: "探索", to: { name: "workshop-literature" } },
  { name: "workshop-notes", label: "笔记", to: { name: "workshop-notes" } },
  { name: "workshop-arguments", label: "论证", to: { name: "workshop-arguments" } },
  { name: "workshop-writing", label: "写作", to: { name: "workshop-writing" } }
] as const;

// 在资料台时人不在工坊的任一模式里，页签一律不高亮。
const activeMode = computed(() => {
  if (props.libraryActive) return null;
  const name = String(route.name ?? "");
  if (name.startsWith("workshop-note")) return "workshop-notes";
  if (name.startsWith("workshop-argument")) return "workshop-arguments";
  if (name.startsWith("workshop-writing") || name.startsWith("workshop-manuscript")) return "workshop-writing";
  return "workshop-literature";
});

// 顶栏的收集箱计数要读剪藏列表，随顶栏挂载拉一次（幂等，面板打开时也会自取）。
onMounted(() => {
  void collection.ensureLoaded();
});
</script>

<template>
  <header class="flex h-14 shrink-0 items-center justify-between border-b border-stone-200/80 bg-[#fbfaf7] px-4">
    <div class="flex items-center gap-3">
      <div class="flex items-center gap-2">
        <span class="grid h-6 w-6 place-items-center rounded-sm bg-stone-800 text-stone-100" aria-hidden="true">
          <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="9" />
            <path d="m15.5 8.5-2 5-5 2 2-5Z" />
          </svg>
        </span>
        <div class="text-[14px] font-medium text-stone-900">学术工坊</div>
      </div>

      <div class="h-5 w-px bg-stone-200"></div>

      <!-- 栏目式墨线页签：选中=墨黑加粗+底部墨条，其余灰字。见设计评审 §A2。 -->
      <nav class="flex items-center gap-1">
        <RouterLink
          v-for="mode in modes"
          :key="mode.name"
          :to="mode.to"
          class="flex h-8 items-center border-b-2 px-2.5 text-[13px] leading-none transition-colors"
          :class="activeMode === mode.name
            ? 'border-stone-800 font-medium text-stone-900'
            : 'border-transparent text-stone-400 hover:text-stone-700'"
        >{{ mode.label }}</RouterLink>
      </nav>
    </div>

    <!-- 右侧：资料台(①原料侧门) → 收集箱(②料盒) → 研究助手(全局对话)，都是跨模式的
         个人常驻件，故并列在顶栏、点开各自的右侧停靠面板。左右顺序对应 ①→②→你。 -->
    <div class="flex items-center gap-2.5">
      <RouterLink
        to="/library"
        class="flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[12px] transition-colors"
        :class="libraryActive
          ? 'border-stone-300 bg-stone-100 text-stone-900'
          : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300 hover:text-stone-900'"
        title="资料台 · 你的史料在这里整理入库"
      >
        <svg class="h-3.5 w-3.5 text-stone-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4H20v15H6.5A2.5 2.5 0 0 0 4 21.5v-15Z" />
          <path d="M4 6.5A2.5 2.5 0 0 0 6.5 9H20" />
        </svg>
        资料台
      </RouterLink>

      <!-- 收集箱：第②层料盒，个人、跨所有模式（含探索与资料台）。 -->
      <button
        type="button"
        class="flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[12px] transition-colors"
        :class="assistant.panel === 'collection'
          ? 'border-stone-300 bg-stone-100 text-stone-900'
          : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300 hover:text-stone-900'"
        title="收集箱 · 你剪藏的片段"
        @click="assistant.toggle('collection')"
      >
        <svg class="h-3.5 w-3.5 text-stone-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <path d="M22 12h-6l-2 3h-4l-2-3H2" />
          <path d="M5.5 6.5 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-5.5A2 2 0 0 0 16.8 5H7.2a2 2 0 0 0-1.7 1.5Z" />
        </svg>
        收集箱
        <span v-if="collection.count" class="grid h-4 min-w-4 place-items-center rounded-full bg-stone-800 px-1 text-[9px] font-medium text-stone-50">{{ collection.count }}</span>
      </button>

      <!-- 研究助手：全局对话层；仅 showAssistant 的界面出现（探索/资料台不挂）。 -->
      <button
        v-if="showAssistant"
        type="button"
        class="flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[12px] transition-colors"
        :class="assistant.panel === 'assistant'
          ? 'border-violet-200 bg-violet-50 text-violet-700'
          : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300 hover:text-stone-900'"
        title="研究助手"
        @click="assistant.toggle('assistant')"
      >
        <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" />
          <circle cx="12" cy="12" r="3.5" />
        </svg>
        研究助手
      </button>

      <div class="h-4 w-px bg-stone-200"></div>

      <AppUserMenu />
    </div>
  </header>
</template>
