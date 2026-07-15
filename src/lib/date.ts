/** 把后端的 ISO 时间戳(或已是日期的字符串)统一显示为 YYYY-MM-DD。 */
export function formatDate(value: string | null | undefined): string {
  if (!value) return "";
  return value.includes("T") ? value.slice(0, 10) : value;
}
