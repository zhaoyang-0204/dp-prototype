/**
 * 引文体例格式化（确定性程序，非 LLM）——前后端共用的唯一实现。
 *
 * 两类条目：
 *   - formatCitationNote      注释条目（脚注/尾注），带卷次、页码
 *   - formatBibliographyEntry 参考文献条目，不带页码
 *
 * 样式：
 *   - "gbt7714" 中文史学体例：按条目性质确定性分流 —— 有朝代著者前缀或卷次
 *     的走**古籍体例**（（清）张廷玉：《明史》卷一，中华书局，第X页。），
 *     其余走 **GB/T 7714**（王国维. 观堂集林[M]. 中华书局, 1959: 25.）。
 *     一篇史学论文里古籍与今著体例并存是通行做法，用户无需逐条挑体例。
 *   - "chicago" / "mla" 保留原有简化式（正式西文体例随导出后端落地）。
 *
 * 缺字段一律优雅省略（史学要求的“不注版本不合格”靠资料著录补齐来达标，
 * 格式化器不造假数据）。
 */
import type { CitationStyle, ClippingSource } from "./index.js";

/**
 * 从章节路径标签里抽出卷次（“卷三 · 与友人书” → “卷三”）。
 * 只认**路径段开头**的“卷/册N”——章节标题正文里提到的别书卷次
 * （“《永乐大典》卷二二七五辑校”）不算，否则今著会被误排成古籍。
 */
export function extractVolumeFromSection(section: string | null | undefined): string | null {
  if (!section) return null;
  // 章节路径段用 “·” 拼接（explorationMapping.hitSection）——只按它切段。
  for (const rawSegment of section.split("·")) {
    const match = rawSegment.trim().match(/^[卷册][〇一二三四五六七八九十百千两上下首末0-9]+/u);
    if (match) return match[0];
  }
  return null;
}

/** 著者字段里按史学惯例自带的朝代前缀：“（清）张廷玉” / "(清)张廷玉"。 */
const AUTHOR_DYNASTY_PREFIX = /^[（(][^）)]{1,4}[）)]/u;

/**
 * 古籍判定（清晰规则）：出处带著者朝代（dynasty 字段，或著者字段自带
 * “（清）”式前缀）或卷次，即按古籍体例排。判不中的按今著排，不猜。
 */
function isClassicalSource(source: ClippingSource): boolean {
  return Boolean(
    source.dynasty || source.volume || (source.author && AUTHOR_DYNASTY_PREFIX.test(source.author.trim()))
  );
}

/** 页码已带“第/页/叶”的原样用，否则包成“第X页”。 */
function pageLabel(page: string): string {
  return /[页叶]/.test(page) ? page : `第${page}页`;
}

/** （清）张廷玉：《明史》卷一 —— 古籍条目的“著者：《题名》卷次”头部。 */
function classicalHead(source: ClippingSource, locator: string | null): string {
  const author = source.author?.trim();
  const dynasty = source.dynasty?.trim();
  // 著者字段已自带“（清）”式前缀时不再重复加 dynasty。
  const prefix = dynasty && author && !AUTHOR_DYNASTY_PREFIX.test(author) ? `（${dynasty}）` : "";
  const authorPart = author ? `${prefix}${author}：` : "";
  return `${authorPart}《${source.itemTitle}》${locator ?? ""}`;
}

/** 古籍条目的版本/出版位：版本（底本）优先，其次出版者，再补出版年。 */
function classicalImprint(source: ClippingSource): string[] {
  const parts: string[] = [];
  const imprint = source.edition?.trim() || source.publisher?.trim();
  if (imprint) parts.push(imprint);
  const year = source.publicationYear?.trim();
  if (year) parts.push(/[年版]$/.test(year) ? year : `${year}年`);
  return parts;
}

/** 王国维. 观堂集林[M]. 中华书局, 1959 —— GB/T 7714 专著条目（无页码）。 */
function gbtModernBody(source: ClippingSource): string {
  const segments: string[] = [];
  const author = source.author?.trim();
  if (author) segments.push(author);
  segments.push(`${source.itemTitle}[M]`);
  const edition = source.edition?.trim();
  if (edition) segments.push(edition);
  const publisher = source.publisher?.trim();
  const year = source.publicationYear?.trim();
  if (publisher && year) segments.push(`${publisher}, ${year}`);
  else if (publisher) segments.push(publisher);
  else if (year) segments.push(year);
  return segments.join(". ");
}

/** 注释条目（脚注/尾注）：带卷次与页码。source 为空给占位提示。 */
export function formatCitationNote(source: ClippingSource | null, style: CitationStyle): string {
  if (!source) return "出处缺失。";
  if (style === "gbt7714") {
    if (isClassicalSource(source)) {
      // 篇名信息比卷次多时优先用章节标签（“卷三 · 与友人书”），否则用卷次。
      const locator = source.section?.trim() || source.volume?.trim() || null;
      const parts = [classicalHead(source, locator), ...classicalImprint(source)];
      if (source.page) parts.push(pageLabel(source.page));
      return `${parts.join("，")}。`;
    }
    const body = gbtModernBody(source);
    return source.page ? `${body}: ${source.page}.` : `${body}.`;
  }
  const author = source.author?.trim();
  const parts = [author || null, `《${source.itemTitle}》`, source.section?.trim() || null];
  if (style === "chicago") {
    return [...parts, source.page ? pageLabel(source.page) : null].filter(Boolean).join("，") + "。";
  }
  return [...parts, source.page ? `p.${source.page}` : null].filter(Boolean).join(", ") + ".";
}

/** 参考文献条目：不带页码（卷次页码属注释，不进书目）。 */
export function formatBibliographyEntry(source: ClippingSource, style: CitationStyle): string {
  if (style === "gbt7714") {
    if (isClassicalSource(source)) {
      const parts = [classicalHead(source, null), ...classicalImprint(source)];
      return `${parts.join("，")}。`;
    }
    return `${gbtModernBody(source)}.`;
  }
  const author = source.author?.trim();
  const parts = [author || null, `《${source.itemTitle}》`].filter(Boolean);
  return style === "chicago" ? parts.join("，") + "。" : parts.join(", ") + ".";
}
