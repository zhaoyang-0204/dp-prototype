<script setup lang="ts">
import { computed } from "vue";
import { useSystemNotifications, type SystemNotificationTone } from "../../composables/useSystemNotifications";

const { notifications, dismissNotification } = useSystemNotifications();

const visibleNotifications = computed(() => notifications.value);

function toneClasses(tone: SystemNotificationTone) {
  switch (tone) {
    case "success":
      return {
        container: "border-emerald-200 bg-emerald-50/95 text-emerald-950 shadow-emerald-100/70",
        badge: "bg-emerald-600 text-white",
        icon: "text-emerald-700",
        close: "text-emerald-700/70 hover:bg-emerald-100 hover:text-emerald-900"
      };
    case "warning":
      return {
        container: "border-amber-200 bg-amber-50/95 text-amber-950 shadow-amber-100/70",
        badge: "bg-amber-600 text-white",
        icon: "text-amber-700",
        close: "text-amber-700/70 hover:bg-amber-100 hover:text-amber-900"
      };
    case "error":
      return {
        container: "border-rose-200 bg-rose-50/95 text-rose-950 shadow-rose-100/70",
        badge: "bg-rose-600 text-white",
        icon: "text-rose-700",
        close: "text-rose-700/70 hover:bg-rose-100 hover:text-rose-900"
      };
    default:
      return {
        container: "border-sky-200 bg-sky-50/95 text-sky-950 shadow-sky-100/70",
        badge: "bg-sky-600 text-white",
        icon: "text-sky-700",
        close: "text-sky-700/70 hover:bg-sky-100 hover:text-sky-900"
      };
  }
}

function iconPaths(tone: SystemNotificationTone) {
  switch (tone) {
    case "success":
      return ["M20 6 9 17l-5-5"];
    case "warning":
      return ["M12 9v4", "M12 17h.01", "m10.3 3.9-8 14A1.5 1.5 0 0 0 3.6 20h16.8a1.5 1.5 0 0 0 1.3-2.1l-8-14a1.5 1.5 0 0 0-2.6 0Z"];
    case "error":
      return ["M12 8v5", "M12 16h.01", "M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"];
    default:
      return ["M12 8h.01", "M11 12h1v4h1", "M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Z"];
  }
}
</script>

<template>
  <div class="pointer-events-none fixed right-4 top-4 z-50 flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2">
    <TransitionGroup
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="translate-y-2 opacity-0"
      enter-to-class="translate-y-0 opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="translate-y-0 opacity-100"
      leave-to-class="translate-y-1 opacity-0"
      move-class="transition duration-200 ease-in-out"
      tag="div"
      class="contents"
    >
      <section
        v-for="notification in visibleNotifications"
        :key="notification.id"
        class="pointer-events-auto overflow-hidden rounded-lg border p-3 shadow-md backdrop-blur"
        :class="toneClasses(notification.tone).container"
        role="status"
        aria-live="polite"
      >
        <div class="flex items-start gap-2.5">
          <div class="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full" :class="toneClasses(notification.tone).badge">
            <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <path v-for="path in iconPaths(notification.tone)" :key="path" :d="path" />
            </svg>
          </div>

          <div class="min-w-0 flex-1">
            <div class="flex items-start justify-between gap-2">
              <div>
                <h2 class="text-[13px] font-medium tracking-[0.01em]">{{ notification.title }}</h2>
                <p class="mt-0.5 text-xs leading-5 opacity-90">{{ notification.message }}</p>
              </div>

              <button
                class="-mr-1 -mt-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors"
                :class="toneClasses(notification.tone).close"
                type="button"
                aria-label="关闭通知"
                @click="dismissNotification(notification.id)"
              >
                <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </section>
    </TransitionGroup>
  </div>
</template>