import { createRouter, createWebHistory } from "vue-router";
import type { RouteRecordRaw } from "vue-router";

// 原型：只保留资料台一条线（工坊 / 探索等其余板块不在此仓库）。
// 打开即落到「全部文献」列表。顶栏的「探索/笔记/论证/写作」页签在本仓库没有对应
// 页面，注册成同名占位路由（重定向回资料台），既让 RouterLink 正常解析、不报警告，
// 点了也不会白屏。
const workshopStubNames = [
  "workshop-literature",
  "workshop-notes",
  "workshop-arguments",
  "workshop-writing"
] as const;

const workshopStubRoutes: RouteRecordRaw[] = workshopStubNames.map((name) => ({
  path: `/${name}`,
  name,
  redirect: { name: "library-all-items" }
}));

const routes: RouteRecordRaw[] = [
  {
    path: "/",
    redirect: { name: "library-all-items" }
  },
  {
    path: "/library",
    component: () => import("../layouts/LibraryLayout.vue"),
    children: [
      {
        path: "",
        name: "library",
        component: () => import("../views/library/LibraryHome.vue")
      },
      {
        path: "my",
        name: "library-my",
        component: () => import("../views/library/MyLibrary.vue")
      },
      {
        path: "items",
        name: "library-all-items",
        component: () => import("../views/library/AllItems.vue")
      },
      {
        path: "material/:itemId?",
        name: "library-material",
        component: () => import("../views/library/LibraryWorkbench.vue")
      },
      {
        path: "collections/:collectionId",
        name: "library-collection-detail",
        component: () => import("../views/library/CollectionDetail.vue")
      },
      {
        path: "shared",
        name: "library-shared",
        component: () => import("../views/library/SharedLibrary.vue")
      },
      {
        path: "system",
        name: "library-system",
        component: () => import("../views/library/SystemLibrary.vue")
      }
    ]
  },
  ...workshopStubRoutes,
  {
    path: "/:pathMatch(.*)*",
    redirect: { name: "library-all-items" }
  }
];

export const router = createRouter({
  history: createWebHistory(),
  routes
});
