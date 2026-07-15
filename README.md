# 资料台 · 整理工作台原型（dp-prototype）

从 `ai4humanities` 抽取出来的**资料台前端**，独立成仓库：**真实的 Vue 组件**（`LibraryWorkbench.vue` 等原封不动）+ **纯内存 mock 的数据与接口**。无需后端、无需登录，`clone → install → dev` 即可运行、点击、修改。

因为界面用的就是产品里的真实组件，所以视觉与交互与线上完全一致——只是数据换成了本地假数据。

## 快速开始

```bash
pnpm install      # 或 npm install / yarn
pnpm dev          # 启动，默认 http://localhost:5173
```

打开后直接落到「全部文献」列表，点任一文献进入整理工作台。

> 用 Codex / Claude 接手改造：改组件在 `src/views|components/library`，改假数据/流程在 `src/api/library.ts`（见下）。

## 范围

只保留**资料台**一条线：

- 全部文献列表、资料集合、共享库、系统库、最近入藏
- **整理工作台**：取文本（OCR/直读）→ 校对 → 著录 → 结构化 → 入库检索
- 相关弹窗：录入文献、归入集合、删除、共享、重新著录/重新结构化 等

顶栏的「探索 / 笔记 / 论证 / 写作」四个页签、「收集箱」「研究助手」不在本仓库范围内——点了会回到资料台（占位）。

## Mock 说明（关键）

**唯一的 mock 边界是 `src/api/library.ts`**。真实应用里它是一层薄薄的 HTTP 封装（打到 BFF）；这里换成了纯内存实现：

- **种子数据**：5 部文献（史记=已入库、资治通鉴/说文解字=文本就绪、甲骨文合集=待 OCR、永乐大典=识别失败）+ 4 个集合。
- **定时器模拟异步流水线**（点了按钮真的会推进状态）：
  - 「开始处理」→ `processing`（识别中）→ ~1.9s 后 `pending_review`（文本就绪）
  - 「结构化」→ 逐阶段进度（读取原文→分析版面→…→落库，每 0.7s 一步）→ 生成章节树 → `succeeded`
  - 「入库」→ `processing` → ~1.9s 后 `succeeded`，文件变为可检索
- store（`stores/library.ts`）与所有组件**原样复用**，通过轮询这些 mock 接口拿到状态变化并渲染。

想接真后端时：把 `src/api/library.ts` 换回真实的 HTTP 版本（保持导出的函数签名不变）即可，其余代码无需改动。

## 与真实仓库的差异（打桩点）

| 文件 | 说明 |
|---|---|
| `src/api/library.ts` | 内存 mock（原为 BFF HTTP 调用） |
| `src/stores/auth.ts` | 桩：恒返回一个已登录用户，去掉登录跳转 |
| `src/stores/collection.ts`、`stores/assistant.ts` | 桩：仅保留顶栏读取的字段（收集箱计数等） |
| `src/layouts/LibraryLayout.vue` | 去掉探索模块的收集箱停靠面板 |
| `src/router/index.ts` | 只保留 `/library` 路由 |
| `src/shared/` | 内联自 `packages/shared`（别名 `@ai4humanities/shared`） |

其它取舍：原件预览为占位（不含真实文件二进制）；系统库/共享库为示例数据。

## 目录

```
src/
  api/library.ts          # ← mock 数据与接口（改这里调数据/流程）
  views/library/          # 列表、集合、工作台（真实组件）
  components/library/     # 侧栏、弹窗、PipelineStatusBar、著录日期选择器…
  components/common/      # 顶栏、用户菜单
  components/system/      # 通知中心（toast）
  stores/library.ts       # 资料台状态（真实）
  stores/{auth,collection,assistant}.ts   # 打桩
  constants/library.ts    # 状态/类型的中文词表与配色
  shared/                 # 内联的共享类型 + 朝代/年代工具
```

## 技术栈

Vue 3 + Vite 6 + Pinia + Vue Router 5 + Naive UI + Tailwind 3。与源仓库版本一致。
