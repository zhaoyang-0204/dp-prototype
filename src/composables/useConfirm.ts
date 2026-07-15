import { h } from "vue";
import { useDialog } from "naive-ui";
import type { DialogOptions } from "naive-ui";

/**
 * Project-wide confirm dialog. Replaces native `window.confirm` with a styled,
 * awaitable Naive UI dialog so every "are you sure?" looks the same.
 *
 * Requires an `<n-dialog-provider>` in the tree (mounted once at the app root).
 * Call `useConfirm()` in a component's `setup`, then `await confirm({...})`:
 *
 * ```ts
 * const confirm = useConfirm();
 * if (!(await confirm({ title: "删除文件", content: "此操作不可撤销。", danger: true }))) return;
 * ```
 *
 * Resolves `true` on the positive button, `false` on cancel / dismiss (esc /
 * mask / close). `content` honours `\n` as line breaks.
 */
export type ConfirmKind = "warning" | "error" | "info" | "success";

export interface ConfirmOptions {
  title: string;
  content?: string;
  positiveText?: string;
  negativeText?: string;
  /** Dialog accent + icon. Defaults to "warning". */
  kind?: ConfirmKind;
  /** Render the confirm button as destructive (red). */
  danger?: boolean;
}

export function useConfirm() {
  const dialog = useDialog();

  return function confirm(options: ConfirmOptions): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
      let settled = false;
      const settle = (value: boolean) => {
        if (settled) return;
        settled = true;
        resolve(value);
      };

      const dialogOptions: DialogOptions = {
        title: options.title,
        positiveText: options.positiveText ?? "确定",
        negativeText: options.negativeText ?? "取消",
        onPositiveClick: () => settle(true),
        onNegativeClick: () => settle(false),
        // Catch-all: fires after the dialog leaves by ANY route (esc, mask,
        // close icon, programmatic). The `settled` guard keeps an earlier
        // button result from being overwritten.
        onAfterLeave: () => settle(false)
      };

      if (options.content) {
        const text = options.content;
        dialogOptions.content = () =>
          h("div", { style: "white-space: pre-line; line-height: 1.6" }, text);
      }
      if (options.danger) {
        dialogOptions.positiveButtonProps = { type: "error" };
      }

      dialog[options.kind ?? "warning"](dialogOptions);
    });
  };
}
