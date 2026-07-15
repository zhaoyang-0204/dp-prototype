// 中国历史纪年（历法归一化，年粒度）。
//
// 「年代」著录的结构化支撑：朝代→皇帝→年号 级联选择或公元年直填，统一归一
// 成公元年区间，供后续按时间先后排序。纪年→公元年是确定性的查表换算（数据
// 在 chronologyData.ts），不做任何模糊推断；解析函数只认严格格式，认不出就
// 返回 null，由人工著录兜底。
//
// 年份约定：公元前用负数，且**没有公元 0 年**（公元前 1 年 = -1，下一年是
// 公元 1 年 = 1）。负数直接可比较大小，排序不需要特殊处理；只有做年份加减
// 时要跳过 0（见 addYears）。年号起讫按中文维基「中国年号列表」体例——年中
// 改元时旧号末年与新号元年重叠一年是正常现象，归一化取年号的实际使用区间。

import { CHRONOLOGY } from "./chronologyData.js";

export interface ChronologyEra {
  /** 年号，如「贞观」。西汉文帝/景帝的「前元/中元/后元」纪年段也按年号收录。 */
  name: string;
  /** 该年号实际开始使用的公元年（改元当年）。 */
  startYear: number;
  /** 该年号使用的最后一个公元年（含）。 */
  endYear: number;
}

export interface ChronologyEmperor {
  /** 不带朝代前缀的常用称谓（汉用谥号「武帝」，唐以后用庙号「太宗」）。 */
  name: string;
  reignStart: number;
  reignEnd: number;
  /** 无年号的君主（先秦、汉初、蒙古时期等）为空数组。 */
  eras: ChronologyEra[];
}

export interface ChronologyDynasty {
  /** 展示名，同名政权已消歧（曹魏/刘宋/南齐…）。 */
  name: string;
  /** 常见别称，供纪年文本解析用（如 曹魏 ← 魏）。 */
  aliases?: string[];
  startYear: number;
  endYear: number;
  /** 断代口径等说明（不参与换算）。 */
  note?: string;
  emperors: ChronologyEmperor[];
}

/**
 * 「年代」的结构化著录值。era = 朝代纪年（级联选择，皇帝/年号/第几年逐级可
 * 缺省，缺省则归一化成上一级的整段区间）；year = 直填公元年（单年或区间）。
 * 归一化区间不存在这里——服务端用 resolveDateSpec 重新推导后落库，客户端
 * 传来的年份数字不作数。
 */
export type LibraryDateSpec =
  | {
      kind: "era";
      dynasty: string;
      emperor?: string | undefined;
      era?: string | undefined;
      /** 年号纪年第几年（1 起算，「贞观三年」= 3）。 */
      regnalYear?: number | undefined;
    }
  | {
      kind: "year";
      /** 公元年，负数=公元前。 */
      yearStart: number;
      /** 区间迄年（含），缺省 = 单年。 */
      yearEnd?: number | undefined;
    };

/** 归一化结果：公元年闭区间。 */
export interface ResolvedYearRange {
  yearStart: number;
  yearEnd: number;
}

/** 年份加减，跳过不存在的公元 0 年。 */
export function addYears(year: number, delta: number): number {
  let result = year + delta;
  if (year < 0 && result >= 0) result += 1;
  if (year > 0 && result <= 0) result -= 1;
  return result;
}

/** 闭区间 [start, end] 含多少个年份（跨公元前后时扣掉 0 年）。 */
export function spanYears(startYear: number, endYear: number): number {
  return endYear - startYear + 1 - (startYear < 0 && endYear > 0 ? 1 : 0);
}

const MAX_ABS_YEAR = 9999;

function isValidYear(year: number): boolean {
  return Number.isInteger(year) && year !== 0 && Math.abs(year) <= MAX_ABS_YEAR;
}

export function findDynasty(name: string): ChronologyDynasty | null {
  return (
    CHRONOLOGY.find((d) => d.name === name) ??
    CHRONOLOGY.find((d) => d.aliases?.includes(name)) ??
    null
  );
}

/**
 * 「朝代」标签用的 10 个粗分档（HISTORICAL_DYNASTIES / dp DYNASTY_PERIODS）各自
 * 的公元年区间（负=公元前）。著录时选了某个朝代档，年代就默认带出这个区间，
 * 用户可再自行改起讫年。注意这 10 档比 CHRONOLOGY 的细朝代名粗——先秦含夏商周
 * 秦汉含秦与两汉——所以年代跟随必须查这张表，不能拿细朝代名去 findDynasty。
 * 现当代无明确下限，取一个够用的上界，用户可改。
 */
export const DYNASTY_PERIOD_RANGES: Record<string, ResolvedYearRange> = {
  先秦: { yearStart: -2070, yearEnd: -221 },
  秦汉: { yearStart: -221, yearEnd: 220 },
  魏晋南北朝: { yearStart: 220, yearEnd: 589 },
  隋唐五代: { yearStart: 581, yearEnd: 960 },
  宋辽金: { yearStart: 960, yearEnd: 1279 },
  元: { yearStart: 1271, yearEnd: 1368 },
  明: { yearStart: 1368, yearEnd: 1644 },
  清: { yearStart: 1636, yearEnd: 1912 },
  民国: { yearStart: 1912, yearEnd: 1949 },
  现当代: { yearStart: 1949, yearEnd: 2025 }
};

/** 朝代档 → 公元年区间；不是这 10 档之一（自定义标签等）→ null。 */
export function dynastyPeriodRange(name: string): ResolvedYearRange | null {
  return DYNASTY_PERIOD_RANGES[name] ?? null;
}

/**
 * 每个大朝代档下的小朝代（具体朝代名，来自 CHRONOLOGY），按起年排列。著录时
 * 大朝代可展开选更细的小朝代（秦/西汉/唐/北宋…），大小都作为 dynasties 标签。
 * 元/明/清/民国 本身就是单一朝代，无更细分（空数组，不展开）。
 */
export const DYNASTY_PERIOD_GROUPS: Record<string, string[]> = {
  先秦: ["夏", "商", "西周", "东周"],
  秦汉: ["秦", "西汉", "新", "玄汉", "东汉"],
  魏晋南北朝: ["曹魏", "蜀汉", "吴", "西晋", "东晋", "北魏", "刘宋", "南齐", "梁", "东魏", "西魏", "北齐", "陈", "北周"],
  隋唐五代: ["隋", "唐", "武周", "后梁", "后唐", "后晋", "后汉", "后周"],
  宋辽金: ["辽", "北宋", "西夏", "金", "南宋"],
  元: [],
  明: [],
  清: [],
  民国: [],
  现当代: []
};

/**
 * 朝代标签 → 公元年区间，大朝代档（DYNASTY_PERIOD_RANGES）和小朝代（CHRONOLOGY
 * 细朝代名）都认；都查不到 → null。年代跟随朝代时用它，兼容大小两级标签。
 */
export function dynastyTagRange(name: string): ResolvedYearRange | null {
  const coarse = DYNASTY_PERIOD_RANGES[name];
  if (coarse) return coarse;
  const fine = findDynasty(name);
  return fine ? { yearStart: fine.startYear, yearEnd: fine.endYear } : null;
}

/**
 * 同名年号的「连续簇」。年表按维基体例把跨帝沿用的年号拆到各帝名下（后梁
 * 太祖乾化 911–912、末帝乾化 913–915），但史料纪年是连续的（乾化四年=914，
 * 自 911 改元起算）——所以第几年必须锚定到时间上相邻分段聚成的簇的起年。
 * 相隔超过 1 年的同名年号（元代两个「至元」相隔 40 年）是真正的不同年号，
 * 归入不同簇。
 */
interface EraCluster {
  startYear: number;
  endYear: number;
  segments: Array<{ emperor: string; era: ChronologyEra }>;
}

function eraClustersInDynasty(dynasty: ChronologyDynasty, eraName: string): EraCluster[] {
  const segments = dynasty.emperors
    .flatMap((e) => e.eras.filter((era) => era.name === eraName).map((era) => ({ emperor: e.name, era })))
    .sort((a, b) => a.era.startYear - b.era.startYear);
  const clusters: EraCluster[] = [];
  for (const segment of segments) {
    const last = clusters[clusters.length - 1];
    if (last && segment.era.startYear <= addYears(last.endYear, 1)) {
      last.endYear = Math.max(last.endYear, segment.era.endYear);
      last.segments.push(segment);
    } else {
      clusters.push({ startYear: segment.era.startYear, endYear: segment.era.endYear, segments: [segment] });
    }
  }
  return clusters;
}

/**
 * 定位一个年号的连续纪年区间（供第几年换算与 UI 的第几年上限用）。
 * 指定皇帝时取包含该帝分段的簇；不指定时要求全朝代同名年号恰为一簇，
 * 否则视为歧义返回 null。
 */
export function findEraCluster(
  dynastyName: string,
  eraName: string,
  emperorName?: string
): ResolvedYearRange | null {
  const dynasty = findDynasty(dynastyName);
  if (!dynasty) return null;
  const clusters = eraClustersInDynasty(dynasty, eraName);
  if (emperorName) {
    const cluster = clusters.find((c) => c.segments.some((s) => s.emperor === emperorName));
    return cluster ? { yearStart: cluster.startYear, yearEnd: cluster.endYear } : null;
  }
  if (clusters.length !== 1) return null;
  return { yearStart: clusters[0]!.startYear, yearEnd: clusters[0]!.endYear };
}

/**
 * 把结构化年代归一化成公元年区间。查不到（词表外朝代/皇帝/年号、第几年越界、
 * 同名年号歧义、非法年份）返回 null——调用方据此拒绝或放弃归一化，绝不猜。
 */
export function resolveDateSpec(spec: LibraryDateSpec): ResolvedYearRange | null {
  if (spec.kind === "year") {
    const yearStart = spec.yearStart;
    const yearEnd = spec.yearEnd ?? spec.yearStart;
    if (!isValidYear(yearStart) || !isValidYear(yearEnd) || yearEnd < yearStart) return null;
    return { yearStart, yearEnd };
  }

  const dynasty = findDynasty(spec.dynasty);
  if (!dynasty) return null;

  const emperor = spec.emperor ? dynasty.emperors.find((e) => e.name === spec.emperor) ?? null : null;
  if (spec.emperor && !emperor) return null;

  if (!spec.era) {
    if (spec.regnalYear !== undefined) return null;
    if (emperor) return { yearStart: emperor.reignStart, yearEnd: emperor.reignEnd };
    return { yearStart: dynasty.startYear, yearEnd: dynasty.endYear };
  }

  if (spec.regnalYear === undefined) {
    // 不折第几年：指定了皇帝就取该帝使用此年号的分段（更精确），
    // 否则取唯一簇的整段。
    if (emperor) {
      const segment = emperor.eras.find((era) => era.name === spec.era);
      return segment ? { yearStart: segment.startYear, yearEnd: segment.endYear } : null;
    }
    return findEraCluster(dynasty.name, spec.era);
  }

  // 第几年从簇的改元之年起算（跨帝沿用不重新计数），越界即拒绝。
  const cluster = findEraCluster(dynasty.name, spec.era, emperor?.name);
  if (!cluster) return null;
  if (
    !Number.isInteger(spec.regnalYear) ||
    spec.regnalYear < 1 ||
    spec.regnalYear > spanYears(cluster.yearStart, cluster.yearEnd)
  ) {
    return null;
  }
  const year = addYears(cluster.yearStart, spec.regnalYear - 1);
  return { yearStart: year, yearEnd: year };
}

// ── 展示格式化 ───────────────────────────────────────────────────────────────

const CN_DIGITS = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九"] as const;

/** 1→「元」，3→「三」，17→「十七」，48→「四十八」。仅用于年号纪年（≤99）。 */
export function formatRegnalYear(n: number): string {
  if (n === 1) return "元";
  if (n < 1 || n > 99) return String(n);
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  if (tens === 0) return CN_DIGITS[ones]!;
  return `${tens === 1 ? "" : CN_DIGITS[tens]}十${CN_DIGITS[ones]}`;
}

/** -104→「公元前104年」，1840→「1840年」。 */
export function formatYear(year: number): string {
  return year < 0 ? `公元前${-year}年` : `${year}年`;
}

export function formatYearRange(range: ResolvedYearRange): string {
  if (range.yearStart === range.yearEnd) return formatYear(range.yearStart);
  return `${formatYear(range.yearStart)}–${formatYear(range.yearEnd)}`;
}

/** 多个年代区间的展示文本，如「公元前2070年–公元前221年、1368年–1644年」。 */
export function formatYearRanges(ranges: ResolvedYearRange[]): string {
  return ranges.map(formatYearRange).join("、");
}

/**
 * 合并/规范一组年代区间：丢掉非法区间（含 0 年、起>止），按起年排序，把重叠或
 * 紧邻（相差 ≤1 年，跳过公元 0）的合并成一段，不连续的保留为独立区间。用于把
 * 「所选朝代档」的区间归一，以及落库前规整用户手填的多段年代。
 */
export function mergeYearRanges(ranges: ResolvedYearRange[]): ResolvedYearRange[] {
  const valid = ranges
    .filter((r) => isValidYear(r.yearStart) && isValidYear(r.yearEnd) && r.yearStart <= r.yearEnd)
    .sort((a, b) => a.yearStart - b.yearStart);
  const out: ResolvedYearRange[] = [];
  for (const r of valid) {
    const last = out[out.length - 1];
    if (last && r.yearStart <= addYears(last.yearEnd, 1)) {
      last.yearEnd = Math.max(last.yearEnd, r.yearEnd);
    } else {
      out.push({ ...r });
    }
  }
  return out;
}

/** 结构化年代的著录展示文本，如「唐·贞观三年」「明·嘉靖」「公元前104年」。 */
export function formatDateSpec(spec: LibraryDateSpec): string {
  if (spec.kind === "year") {
    return formatYearRange({ yearStart: spec.yearStart, yearEnd: spec.yearEnd ?? spec.yearStart });
  }
  const parts = [spec.dynasty];
  if (spec.era) {
    parts.push(spec.regnalYear !== undefined ? `${spec.era}${formatRegnalYear(spec.regnalYear)}年` : spec.era);
  } else if (spec.emperor) {
    parts.push(spec.emperor);
  }
  return parts.join("·");
}

// ── 严格解析（自由文本 → 结构化） ────────────────────────────────────────────
//
// 只认清楚无歧义的写法：「1840」「公元前104年」「1522-1566」「民国三十八年」
// 「明嘉靖」「唐贞观三年」。认不出/有歧义（如「唐上元」有两个上元）→ null。
// 用于自由文本著录与 dp 回灌值的顺手归一化，失败无副作用。

/** 「元」「三」「十七」「四十八」→ 数字；也接受阿拉伯数字。认不出返回 null。 */
export function parseRegnalYear(text: string): number | null {
  if (/^\d{1,2}$/.test(text)) return Number(text);
  if (text === "元") return 1;
  const match = /^([一二三四五六七八九]?)(十?)([一二三四五六七八九]?)$/.exec(text);
  if (!match || (!match[1] && !match[2] && !match[3])) return null;
  // 没有「十」时不接受两位连写（「四七」不是四十七也不是四），拒绝而不猜。
  if (!match[2] && match[1] && match[3]) return null;
  const tens = match[2] ? (match[1] ? CN_DIGITS.indexOf(match[1] as never) : 1) : 0;
  const ones = match[2] ? (match[3] ? CN_DIGITS.indexOf(match[3] as never) : 0) : CN_DIGITS.indexOf(match[1] as never);
  if (tens < 0 || ones < 0) return null;
  const n = tens * 10 + ones;
  return n >= 1 ? n : null;
}

function parseSingleYear(text: string): number | null {
  let match = /^(?:公元)?前(\d{1,4})年?$/.exec(text);
  if (match) return -Number(match[1]);
  match = /^公元(\d{1,4})年?$/.exec(text);
  if (match) return Number(match[1]);
  // 裸数字要求 ≥3 位，避免把「3年」这类年号纪年误读成公元 3 年。
  match = /^(\d{3,4})年?$/.exec(text);
  if (match) return Number(match[1]);
  return null;
}

function parseEraText(text: string): LibraryDateSpec | null {
  // [朝代]年号[第几年年]，朝代与年号间容许「·」或空格。
  const candidates: Array<{ spec: LibraryDateSpec; range: ResolvedYearRange }> = [];
  for (const dynasty of CHRONOLOGY) {
    const names = [dynasty.name, ...(dynasty.aliases ?? [])];
    const prefixes = ["", ...names.flatMap((n) => [n, `${n}·`, `${n} `])];
    for (const prefix of prefixes) {
      if (!text.startsWith(prefix)) continue;
      const rest = text.slice(prefix.length);
      for (const emperor of dynasty.emperors) {
        for (const era of emperor.eras) {
          if (!rest.startsWith(era.name)) continue;
          const tail = rest.slice(era.name.length);
          let regnalYear: number | undefined;
          if (tail !== "") {
            const yearMatch = /^(.+?)年$/.exec(tail);
            if (!yearMatch) continue;
            const parsed = parseRegnalYear(yearMatch[1]!);
            if (parsed === null) continue;
            regnalYear = parsed;
          }
          const spec: LibraryDateSpec = {
            kind: "era",
            dynasty: dynasty.name,
            emperor: emperor.name,
            era: era.name,
            ...(regnalYear !== undefined ? { regnalYear } : {})
          };
          const range = resolveDateSpec(spec);
          if (range) candidates.push({ spec, range });
        }
      }
    }
  }
  if (candidates.length === 0) return null;
  // 多个候选（同名年号、别称重叠）：归一化结果完全一致才接受，否则视为歧义。
  const first = candidates[0]!;
  const agree = candidates.every(
    (c) => c.range.yearStart === first.range.yearStart && c.range.yearEnd === first.range.yearEnd
  );
  return agree ? first.spec : null;
}

/**
 * 自由文本年代 → 结构化（严格匹配）。支持：公元年（含公元前）、年份区间、
 * 民国纪年、[朝代]年号[第几年]。返回 null 表示认不出，调用方保留原文即可。
 */
export function parseChineseDate(text: string): LibraryDateSpec | null {
  const input = text.trim().replace(/[（）()〔〕\[\]]/g, "");
  if (!input || input.length > 40) return null;

  const minguo = /^民国(.{1,3}?)年?$/.exec(input);
  if (minguo) {
    const n = parseRegnalYear(minguo[1]!);
    if (n !== null && n <= 99) {
      const year = 1911 + n;
      return { kind: "year", yearStart: year, yearEnd: year };
    }
    return null;
  }

  const single = parseSingleYear(input);
  if (single !== null) {
    return isValidYear(single) ? { kind: "year", yearStart: single, yearEnd: single } : null;
  }

  const rangeMatch = /^(.+?)\s*[-–—~～至]\s*(.+)$/.exec(input);
  if (rangeMatch) {
    const rightRaw = rangeMatch[2]!.trim();
    const start = parseSingleYear(rangeMatch[1]!.trim());
    const end = parseSingleYear(rightRaw);
    // 「前770-256」很可能是「前770-前256」的省写，按字面读成跨公元前后
    // 会得出错误排序键——右端没有明确「公元」标记时视为歧义，不猜。
    if (start !== null && start < 0 && end !== null && end > 0 && !/^公元\d/.test(rightRaw)) {
      return null;
    }
    if (start !== null && end !== null && isValidYear(start) && isValidYear(end) && start <= end) {
      return { kind: "year", yearStart: start, yearEnd: end };
    }
    return null;
  }

  return parseEraText(input);
}

export { CHRONOLOGY };
