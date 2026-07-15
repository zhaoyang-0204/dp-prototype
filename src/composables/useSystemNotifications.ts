import { readonly, ref } from "vue";

export type SystemNotificationTone = "info" | "success" | "warning" | "error";

export interface SystemNotification {
  id: string;
  title: string;
  message: string;
  tone: SystemNotificationTone;
  duration: number;
}

type NotifyInput = {
  title?: string;
  message: string;
  tone?: SystemNotificationTone;
  duration?: number;
};

const DEFAULT_TITLES: Record<SystemNotificationTone, string> = {
  info: "系统提示",
  success: "操作完成",
  warning: "请注意",
  error: "操作失败"
};

const DEFAULT_DURATIONS: Record<SystemNotificationTone, number> = {
  info: 3600,
  success: 3200,
  warning: 4200,
  error: 5200
};

const notifications = ref<SystemNotification[]>([]);
const timers = new Map<string, number>();
let notificationSeed = 0;

function dismissNotification(id: string) {
  const timer = timers.get(id);
  if (timer) {
    window.clearTimeout(timer);
    timers.delete(id);
  }

  notifications.value = notifications.value.filter((notification) => notification.id !== id);
}

function notify(input: NotifyInput) {
  const tone = input.tone ?? "info";
  const id = `system-notification-${notificationSeed += 1}`;
  const notification: SystemNotification = {
    id,
    title: input.title ?? DEFAULT_TITLES[tone],
    message: input.message,
    tone,
    duration: input.duration ?? DEFAULT_DURATIONS[tone]
  };

  notifications.value = [...notifications.value, notification];

  if (notification.duration > 0 && typeof window !== "undefined") {
    const timer = window.setTimeout(() => {
      dismissNotification(id);
    }, notification.duration);
    timers.set(id, timer);
  }

  return id;
}

export function useSystemNotifications() {
  return {
    notifications: readonly(notifications),
    notify,
    notifyInfo: (message: string, overrides?: Omit<NotifyInput, "message" | "tone">) => notify({ ...overrides, message, tone: "info" }),
    notifySuccess: (message: string, overrides?: Omit<NotifyInput, "message" | "tone">) => notify({ ...overrides, message, tone: "success" }),
    notifyWarning: (message: string, overrides?: Omit<NotifyInput, "message" | "tone">) => notify({ ...overrides, message, tone: "warning" }),
    notifyError: (message: string, overrides?: Omit<NotifyInput, "message" | "tone">) => notify({ ...overrides, message, tone: "error" }),
    dismissNotification
  };
}