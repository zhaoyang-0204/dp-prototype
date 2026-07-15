// 资料台的权威词表与导航配置。全站唯一一份:状态、类型的中文叫法在这里
// 收敛(此前散在 mocks/ 与各视图里,同一状态出现过「待审阅/待校阅/待校对」
// 三种叫法)。导航项只放有真实后端数据支撑的入口。
import type { LibraryFileProcessingStatus, LibraryItemStatus, LibraryItemType } from "../types/library";
import type { LibrarySidebarLink } from "../types/library";

export const typeLabel: Record<LibraryItemType, string> = {
  document: "文档",
  image: "图像",
  audio: "音频",
  video: "视频",
  data: "数据表",
  note: "笔记",
  archive: "档案",
  web: "网页"
};

/** 资料(条目)级状态。pending_review 与 ready 对用户是同一件事(文本就绪,
 * 可结构化入库);内部区分仅用于校对流转,不进入用户词表。 */
export const statusLabel: Record<LibraryItemStatus, string> = {
  empty: "待补充",
  uploaded: "待处理",
  processing: "处理中",
  pending_review: "文本就绪",
  ready: "文本就绪",
  failed: "失败"
};

/** 文件级处理状态(工作台文件列表、流水线用)。 */
export const fileStatusLabel: Record<LibraryFileProcessingStatus, string> = {
  uploaded: "待处理",
  processing: "处理中",
  pending_review: "文本就绪",
  ready: "文本就绪",
  skipped: "已跳过",
  failed: "失败",
  cancelled: "已取消"
};

/**
 * 列表行的统一状态点:每条文献都亮出它走到哪了。颜色即状态——
 * 已入库(绿) / 未入库(文本就绪待结构化) / 处理中(琥珀) / 待处理 / 失败(红)。
 */
export function itemPipelineState(item: {
  retrievable?: boolean;
  status: LibraryItemStatus;
  pipelineActive?: boolean;
}): {
  label: string;
  dot: string;
  text: string;
  title?: string;
} {
  // 结构化/入库在跑时 item.status 仍是 ready——用 pipelineActive 亮"处理中",
  // 否则自动处理提交后列表看起来毫无动静。
  if (item.pipelineActive || item.status === "processing") {
    return { label: "处理中", dot: "bg-amber-400 animate-pulse", text: "text-amber-700" };
  }
  if (item.retrievable) {
    return {
      label: "已入库",
      dot: "bg-emerald-500",
      text: "text-emerald-700/90",
      title: "已建立检索索引，可在探索中搜到"
    };
  }
  switch (item.status) {
    case "failed":
      return { label: "失败", dot: "bg-rose-500", text: "text-rose-600" };
    case "uploaded":
      return { label: "待处理", dot: "bg-stone-300", text: "text-stone-500" };
    case "empty":
      return { label: "待补充", dot: "bg-stone-300", text: "text-stone-500" };
    default:
      // pending_review / ready:文字有了,还没结构化入库。
      return {
        label: "未入库",
        dot: "bg-stone-400",
        text: "text-stone-500",
        title: "文本已就绪，可著录、结构化，确认后入库"
      };
  }
}

export const mineLibraryLinks: LibrarySidebarLink[] = [
  {
    key: "all-items",
    label: "全部文献",
    icon: "layers",
    routeName: "library-all-items"
  },
  {
    key: "my-collections",
    label: "资料集合",
    icon: "folder-open",
    routeName: "library-my"
  }
];

export const librarySpaceLinks: LibrarySidebarLink[] = [
  {
    key: "shared",
    label: "共享资料库",
    icon: "share",
    routeName: "library-shared"
  },
  {
    key: "system",
    label: "系统资料库",
    icon: "database",
    routeName: "library-system"
  }
];

// 「最近阅读」「我的收藏」两个旧入口已撤:前者是假数据(永远显示前 4 条,
// 后端没有任何阅读记录),后者只写 localStorage、全站无收藏入口。等有真实
// 后端支撑再恢复。
export const quickLibraryLinks: LibrarySidebarLink[] = [
  {
    key: "recent-added",
    label: "最近入藏",
    icon: "clock",
    routeName: "library",
    routeQuery: { quick: "recent-added" }
  }
];
