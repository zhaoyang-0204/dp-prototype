// 中国历代 朝代-皇帝-年号 起讫年表（年粒度）。按中文维基「中国年号列表」及各朝
// 年号条目编纂并逐条交叉核对（2026-07-13）。约定见 chronology.ts：公元前=负数、
// 无公元 0 年；年中改元时旧号末年与新号元年重叠一年；「在位」含即位当年。
// 生成数据，逐条对应维基年表——如需勘误请整条修正并补充来源，不要手改个别年份。
import type { ChronologyDynasty } from "./chronology.js";

export const CHRONOLOGY: ChronologyDynasty[] = [
  {
    name: "夏",
    startYear: -2070,
    endYear: -1600,
    note: "年代为夏商周断代工程推定（约前2070–约前1600），传统断代，学界仍有争议；不收君主。",
    emperors: []
  },
  {
    name: "商",
    startYear: -1600,
    endYear: -1046,
    note: "年代为夏商周断代工程推定（约前1600–前1046），商汤灭夏至武王克商；具体年份存在争议（另有前1050、前1044等说）；不收君主。",
    emperors: []
  },
  {
    name: "西周",
    startYear: -1046,
    endYear: -771,
    note: "武王克商之年从断代工程推定的前1046年（另有前1045、前1027等说）；前771年犬戎攻破镐京、幽王被杀；不收君主。",
    emperors: []
  },
  {
    name: "东周",
    startYear: -770,
    endYear: -256,
    note: "前770年平王东迁洛邑，前256年秦灭西周国、周赧王卒，周亡；不收君主。",
    emperors: []
  },
  {
    name: "秦",
    startYear: -221,
    endYear: -207,
    note: "指前221年统一六国后的秦朝，至前207年子婴降刘邦。秦无年号制度，以王/帝在位纪年。",
    emperors: [
      {
        name: "始皇",
        reignStart: -247,
        reignEnd: -210,
        eras: []
      },
      {
        name: "二世",
        reignStart: -210,
        reignEnd: -207,
        eras: []
      },
      {
        name: "子婴",
        reignStart: -207,
        reignEnd: -207,
        eras: []
      },
    ]
  },
  {
    name: "西汉",
    startYear: -202,
    endYear: 8,
    note: "文帝、景帝条目下的「前元」「中元」「后元」是史学通用的纪年段，并非正式年号；正式年号自武帝建元（前140）始。高后条目指吕雉称制时期（含前少帝、后少帝）。孺子婴时期为王莽摄政，居摄、初始两年号按维基归属列于孺子婴之下。",
    emperors: [
      {
        name: "高帝",
        reignStart: -202,
        reignEnd: -195,
        eras: []
      },
      {
        name: "惠帝",
        reignStart: -195,
        reignEnd: -188,
        eras: []
      },
      {
        name: "高后",
        reignStart: -188,
        reignEnd: -180,
        eras: []
      },
      {
        name: "文帝",
        reignStart: -180,
        reignEnd: -157,
        eras: [
          { name: "前元", startYear: -179, endYear: -164 },
          { name: "后元", startYear: -163, endYear: -157 },
        ]
      },
      {
        name: "景帝",
        reignStart: -157,
        reignEnd: -141,
        eras: [
          { name: "前元", startYear: -156, endYear: -150 },
          { name: "中元", startYear: -149, endYear: -144 },
          { name: "后元", startYear: -143, endYear: -141 },
        ]
      },
      {
        name: "武帝",
        reignStart: -141,
        reignEnd: -87,
        eras: [
          { name: "建元", startYear: -140, endYear: -135 },
          { name: "元光", startYear: -134, endYear: -129 },
          { name: "元朔", startYear: -128, endYear: -123 },
          { name: "元狩", startYear: -122, endYear: -117 },
          { name: "元鼎", startYear: -116, endYear: -111 },
          { name: "元封", startYear: -110, endYear: -104 },
          { name: "太初", startYear: -104, endYear: -101 },
          { name: "天汉", startYear: -100, endYear: -97 },
          { name: "太始", startYear: -96, endYear: -93 },
          { name: "征和", startYear: -92, endYear: -89 },
          { name: "后元", startYear: -88, endYear: -87 },
        ]
      },
      {
        name: "昭帝",
        reignStart: -87,
        reignEnd: -74,
        eras: [
          { name: "始元", startYear: -86, endYear: -80 },
          { name: "元凤", startYear: -80, endYear: -75 },
          { name: "元平", startYear: -74, endYear: -74 },
        ]
      },
      {
        name: "刘贺（昌邑王）",
        reignStart: -74,
        reignEnd: -74,
        eras: []
      },
      {
        name: "宣帝",
        reignStart: -74,
        reignEnd: -49,
        eras: [
          { name: "本始", startYear: -73, endYear: -70 },
          { name: "地节", startYear: -69, endYear: -66 },
          { name: "元康", startYear: -65, endYear: -61 },
          { name: "神爵", startYear: -61, endYear: -58 },
          { name: "五凤", startYear: -57, endYear: -54 },
          { name: "甘露", startYear: -53, endYear: -50 },
          { name: "黄龙", startYear: -49, endYear: -49 },
        ]
      },
      {
        name: "元帝",
        reignStart: -49,
        reignEnd: -33,
        eras: [
          { name: "初元", startYear: -48, endYear: -44 },
          { name: "永光", startYear: -43, endYear: -39 },
          { name: "建昭", startYear: -38, endYear: -34 },
          { name: "竟宁", startYear: -33, endYear: -33 },
        ]
      },
      {
        name: "成帝",
        reignStart: -33,
        reignEnd: -7,
        eras: [
          { name: "建始", startYear: -32, endYear: -28 },
          { name: "河平", startYear: -28, endYear: -25 },
          { name: "阳朔", startYear: -24, endYear: -21 },
          { name: "鸿嘉", startYear: -20, endYear: -17 },
          { name: "永始", startYear: -16, endYear: -13 },
          { name: "元延", startYear: -12, endYear: -9 },
          { name: "绥和", startYear: -8, endYear: -7 },
        ]
      },
      {
        name: "哀帝",
        reignStart: -7,
        reignEnd: -1,
        eras: [
          { name: "建平", startYear: -6, endYear: -3 },
          { name: "太初元将", startYear: -5, endYear: -5 },
          { name: "元寿", startYear: -2, endYear: -1 },
        ]
      },
      {
        name: "平帝",
        reignStart: -1,
        reignEnd: 6,
        eras: [
          { name: "元始", startYear: 1, endYear: 5 },
        ]
      },
      {
        name: "孺子婴",
        reignStart: 6,
        reignEnd: 8,
        eras: [
          { name: "居摄", startYear: 6, endYear: 8 },
          { name: "初始", startYear: 8, endYear: 8 },
        ]
      },
    ]
  },
  {
    name: "新",
    aliases: ["新莽"],
    startYear: 9,
    endYear: 23,
    emperors: [
      {
        name: "王莽",
        reignStart: 9,
        reignEnd: 23,
        eras: [
          { name: "始建国", startYear: 9, endYear: 13 },
          { name: "天凤", startYear: 14, endYear: 19 },
          { name: "地皇", startYear: 20, endYear: 23 },
        ]
      },
    ]
  },
  {
    name: "玄汉",
    startYear: 23,
    endYear: 25,
    emperors: [
      {
        name: "更始帝",
        reignStart: 23,
        reignEnd: 25,
        eras: [
          { name: "更始", startYear: 23, endYear: 25 },
        ]
      },
    ]
  },
  {
    name: "东汉",
    startYear: 25,
    endYear: 220,
    note: "自光武帝建武元年（25）至献帝延康元年（220）禅位于曹魏止。年中改元时旧年号末年与新年号元年重叠属正常。",
    emperors: [
      {
        name: "光武帝",
        reignStart: 25,
        reignEnd: 57,
        eras: [
          { name: "建武", startYear: 25, endYear: 56 },
          { name: "建武中元", startYear: 56, endYear: 57 },
        ]
      },
      {
        name: "明帝",
        reignStart: 57,
        reignEnd: 75,
        eras: [
          { name: "永平", startYear: 58, endYear: 75 },
        ]
      },
      {
        name: "章帝",
        reignStart: 75,
        reignEnd: 88,
        eras: [
          { name: "建初", startYear: 76, endYear: 84 },
          { name: "元和", startYear: 84, endYear: 87 },
          { name: "章和", startYear: 87, endYear: 88 },
        ]
      },
      {
        name: "和帝",
        reignStart: 88,
        reignEnd: 106,
        eras: [
          { name: "永元", startYear: 89, endYear: 105 },
          { name: "元兴", startYear: 105, endYear: 105 },
        ]
      },
      {
        name: "殇帝",
        reignStart: 106,
        reignEnd: 106,
        eras: [
          { name: "延平", startYear: 106, endYear: 106 },
        ]
      },
      {
        name: "安帝",
        reignStart: 106,
        reignEnd: 125,
        eras: [
          { name: "永初", startYear: 107, endYear: 113 },
          { name: "元初", startYear: 114, endYear: 120 },
          { name: "永宁", startYear: 120, endYear: 121 },
          { name: "建光", startYear: 121, endYear: 122 },
          { name: "延光", startYear: 122, endYear: 125 },
        ]
      },
      {
        name: "少帝（刘懿）",
        reignStart: 125,
        reignEnd: 125,
        eras: []
      },
      {
        name: "顺帝",
        reignStart: 125,
        reignEnd: 144,
        eras: [
          { name: "永建", startYear: 126, endYear: 132 },
          { name: "阳嘉", startYear: 132, endYear: 135 },
          { name: "永和", startYear: 136, endYear: 141 },
          { name: "汉安", startYear: 142, endYear: 144 },
          { name: "建康", startYear: 144, endYear: 144 },
        ]
      },
      {
        name: "冲帝",
        reignStart: 144,
        reignEnd: 145,
        eras: [
          { name: "永嘉", startYear: 145, endYear: 145 },
        ]
      },
      {
        name: "质帝",
        reignStart: 145,
        reignEnd: 146,
        eras: [
          { name: "本初", startYear: 146, endYear: 146 },
        ]
      },
      {
        name: "桓帝",
        reignStart: 146,
        reignEnd: 168,
        eras: [
          { name: "建和", startYear: 147, endYear: 149 },
          { name: "和平", startYear: 150, endYear: 150 },
          { name: "元嘉", startYear: 151, endYear: 153 },
          { name: "永兴", startYear: 153, endYear: 154 },
          { name: "永寿", startYear: 155, endYear: 158 },
          { name: "延熹", startYear: 158, endYear: 167 },
          { name: "永康", startYear: 167, endYear: 167 },
        ]
      },
      {
        name: "灵帝",
        reignStart: 168,
        reignEnd: 189,
        eras: [
          { name: "建宁", startYear: 168, endYear: 172 },
          { name: "熹平", startYear: 172, endYear: 178 },
          { name: "光和", startYear: 178, endYear: 184 },
          { name: "中平", startYear: 184, endYear: 189 },
        ]
      },
      {
        name: "少帝（刘辩）",
        reignStart: 189,
        reignEnd: 189,
        eras: [
          { name: "光熹", startYear: 189, endYear: 189 },
          { name: "昭宁", startYear: 189, endYear: 189 },
        ]
      },
      {
        name: "献帝",
        reignStart: 189,
        reignEnd: 220,
        eras: [
          { name: "永汉", startYear: 189, endYear: 189 },
          { name: "初平", startYear: 190, endYear: 193 },
          { name: "兴平", startYear: 194, endYear: 195 },
          { name: "建安", startYear: 196, endYear: 220 },
          { name: "延康", startYear: 220, endYear: 220 },
        ]
      },
    ]
  },
  {
    name: "曹魏",
    aliases: ["魏"],
    startYear: 220,
    endYear: 266,
    note: "曹魏，220年曹丕受汉禅建立，266年禅位于晋（咸熙二年十二月壬戌，公元266年2月8日）",
    emperors: [
      {
        name: "文帝",
        reignStart: 220,
        reignEnd: 226,
        eras: [
          { name: "黄初", startYear: 220, endYear: 226 },
        ]
      },
      {
        name: "明帝",
        reignStart: 226,
        reignEnd: 239,
        eras: [
          { name: "太和", startYear: 227, endYear: 233 },
          { name: "青龙", startYear: 233, endYear: 237 },
          { name: "景初", startYear: 237, endYear: 239 },
        ]
      },
      {
        name: "齐王芳",
        reignStart: 239,
        reignEnd: 254,
        eras: [
          { name: "正始", startYear: 240, endYear: 249 },
          { name: "嘉平", startYear: 249, endYear: 254 },
        ]
      },
      {
        name: "高贵乡公",
        reignStart: 254,
        reignEnd: 260,
        eras: [
          { name: "正元", startYear: 254, endYear: 256 },
          { name: "甘露", startYear: 256, endYear: 260 },
        ]
      },
      {
        name: "元帝",
        reignStart: 260,
        reignEnd: 266,
        eras: [
          { name: "景元", startYear: 260, endYear: 264 },
          { name: "咸熙", startYear: 264, endYear: 266 },
        ]
      },
    ]
  },
  {
    name: "蜀汉",
    aliases: ["蜀"],
    startYear: 221,
    endYear: 263,
    note: "221年刘备称帝，263年降魏",
    emperors: [
      {
        name: "昭烈帝",
        reignStart: 221,
        reignEnd: 223,
        eras: [
          { name: "章武", startYear: 221, endYear: 223 },
        ]
      },
      {
        name: "后主",
        reignStart: 223,
        reignEnd: 263,
        eras: [
          { name: "建兴", startYear: 223, endYear: 237 },
          { name: "延熙", startYear: 238, endYear: 257 },
          { name: "景耀", startYear: 258, endYear: 263 },
          { name: "炎兴", startYear: 263, endYear: 263 },
        ]
      },
    ]
  },
  {
    name: "吴",
    aliases: ["孙吴", "东吴"],
    startYear: 222,
    endYear: 280,
    note: "孙吴，自孙权称吴王建元黄武（222）起算；孙权229年称帝；280年降晋",
    emperors: [
      {
        name: "大帝",
        reignStart: 222,
        reignEnd: 252,
        eras: [
          { name: "黄武", startYear: 222, endYear: 229 },
          { name: "黄龙", startYear: 229, endYear: 231 },
          { name: "嘉禾", startYear: 232, endYear: 238 },
          { name: "赤乌", startYear: 238, endYear: 251 },
          { name: "太元", startYear: 251, endYear: 252 },
          { name: "神凤", startYear: 252, endYear: 252 },
        ]
      },
      {
        name: "会稽王孙亮",
        reignStart: 252,
        reignEnd: 258,
        eras: [
          { name: "建兴", startYear: 252, endYear: 253 },
          { name: "五凤", startYear: 254, endYear: 256 },
          { name: "太平", startYear: 256, endYear: 258 },
        ]
      },
      {
        name: "景帝",
        reignStart: 258,
        reignEnd: 264,
        eras: [
          { name: "永安", startYear: 258, endYear: 264 },
        ]
      },
      {
        name: "末帝孙皓",
        reignStart: 264,
        reignEnd: 280,
        eras: [
          { name: "元兴", startYear: 264, endYear: 265 },
          { name: "甘露", startYear: 265, endYear: 266 },
          { name: "宝鼎", startYear: 266, endYear: 269 },
          { name: "建衡", startYear: 269, endYear: 271 },
          { name: "凤凰", startYear: 272, endYear: 274 },
          { name: "天册", startYear: 275, endYear: 276 },
          { name: "天玺", startYear: 276, endYear: 276 },
          { name: "天纪", startYear: 277, endYear: 280 },
        ]
      },
    ]
  },
  {
    name: "西晋",
    startYear: 266,
    endYear: 316,
    note: "266年司马炎受魏禅，316年愍帝出降（长安陷落）",
    emperors: [
      {
        name: "武帝",
        reignStart: 266,
        reignEnd: 290,
        eras: [
          { name: "泰始", startYear: 266, endYear: 274 },
          { name: "咸宁", startYear: 275, endYear: 280 },
          { name: "太康", startYear: 280, endYear: 289 },
          { name: "太熙", startYear: 290, endYear: 290 },
        ]
      },
      {
        name: "惠帝",
        reignStart: 290,
        reignEnd: 307,
        eras: [
          { name: "永熙", startYear: 290, endYear: 290 },
          { name: "永平", startYear: 291, endYear: 291 },
          { name: "元康", startYear: 291, endYear: 299 },
          { name: "永康", startYear: 300, endYear: 301 },
          { name: "永宁", startYear: 301, endYear: 302 },
          { name: "太安", startYear: 302, endYear: 304 },
          { name: "永安", startYear: 304, endYear: 304 },
          { name: "建武", startYear: 304, endYear: 304 },
          { name: "永兴", startYear: 304, endYear: 306 },
          { name: "光熙", startYear: 306, endYear: 306 },
        ]
      },
      {
        name: "赵王司马伦",
        reignStart: 301,
        reignEnd: 301,
        eras: [
          { name: "建始", startYear: 301, endYear: 301 },
        ]
      },
      {
        name: "怀帝",
        reignStart: 307,
        reignEnd: 313,
        eras: [
          { name: "永嘉", startYear: 307, endYear: 313 },
        ]
      },
      {
        name: "愍帝",
        reignStart: 313,
        reignEnd: 316,
        eras: [
          { name: "建兴", startYear: 313, endYear: 317 },
        ]
      },
    ]
  },
  {
    name: "东晋",
    startYear: 317,
    endYear: 420,
    note: "317年司马睿称晋王（318年称帝），420年恭帝禅位于宋",
    emperors: [
      {
        name: "元帝",
        reignStart: 317,
        reignEnd: 323,
        eras: [
          { name: "建武", startYear: 317, endYear: 318 },
          { name: "大兴", startYear: 318, endYear: 321 },
          { name: "永昌", startYear: 322, endYear: 323 },
        ]
      },
      {
        name: "明帝",
        reignStart: 323,
        reignEnd: 325,
        eras: [
          { name: "太宁", startYear: 323, endYear: 326 },
        ]
      },
      {
        name: "成帝",
        reignStart: 325,
        reignEnd: 342,
        eras: [
          { name: "咸和", startYear: 326, endYear: 334 },
          { name: "咸康", startYear: 335, endYear: 342 },
        ]
      },
      {
        name: "康帝",
        reignStart: 342,
        reignEnd: 344,
        eras: [
          { name: "建元", startYear: 343, endYear: 344 },
        ]
      },
      {
        name: "穆帝",
        reignStart: 344,
        reignEnd: 361,
        eras: [
          { name: "永和", startYear: 345, endYear: 356 },
          { name: "升平", startYear: 357, endYear: 361 },
        ]
      },
      {
        name: "哀帝",
        reignStart: 361,
        reignEnd: 365,
        eras: [
          { name: "隆和", startYear: 362, endYear: 363 },
          { name: "兴宁", startYear: 363, endYear: 365 },
        ]
      },
      {
        name: "废帝（海西公）",
        reignStart: 365,
        reignEnd: 371,
        eras: [
          { name: "太和", startYear: 366, endYear: 371 },
        ]
      },
      {
        name: "简文帝",
        reignStart: 371,
        reignEnd: 372,
        eras: [
          { name: "咸安", startYear: 371, endYear: 372 },
        ]
      },
      {
        name: "孝武帝",
        reignStart: 372,
        reignEnd: 396,
        eras: [
          { name: "宁康", startYear: 373, endYear: 375 },
          { name: "太元", startYear: 376, endYear: 396 },
        ]
      },
      {
        name: "安帝",
        reignStart: 396,
        reignEnd: 419,
        eras: [
          { name: "隆安", startYear: 397, endYear: 401 },
          { name: "元兴", startYear: 402, endYear: 404 },
          { name: "大亨", startYear: 402, endYear: 403 },
          { name: "义熙", startYear: 405, endYear: 418 },
        ]
      },
      {
        name: "恭帝",
        reignStart: 419,
        reignEnd: 420,
        eras: [
          { name: "元熙", startYear: 419, endYear: 420 },
        ]
      },
    ]
  },
  {
    name: "北魏",
    startYear: 386,
    endYear: 534,
    note: "自道武帝登国元年（386）起，至孝武帝西奔、魏分东西（534）止。",
    emperors: [
      {
        name: "道武帝",
        reignStart: 386,
        reignEnd: 409,
        eras: [
          { name: "登国", startYear: 386, endYear: 396 },
          { name: "皇始", startYear: 396, endYear: 398 },
          { name: "天兴", startYear: 398, endYear: 404 },
          { name: "天赐", startYear: 404, endYear: 409 },
        ]
      },
      {
        name: "明元帝",
        reignStart: 409,
        reignEnd: 423,
        eras: [
          { name: "永兴", startYear: 409, endYear: 413 },
          { name: "神瑞", startYear: 414, endYear: 416 },
          { name: "泰常", startYear: 416, endYear: 423 },
        ]
      },
      {
        name: "太武帝",
        reignStart: 423,
        reignEnd: 452,
        eras: [
          { name: "始光", startYear: 424, endYear: 428 },
          { name: "神䴥", startYear: 428, endYear: 431 },
          { name: "延和", startYear: 432, endYear: 435 },
          { name: "太延", startYear: 435, endYear: 440 },
          { name: "太平真君", startYear: 440, endYear: 451 },
          { name: "正平", startYear: 451, endYear: 452 },
        ]
      },
      {
        name: "南安王（拓跋余）",
        reignStart: 452,
        reignEnd: 452,
        eras: [
          { name: "承平", startYear: 452, endYear: 452 },
        ]
      },
      {
        name: "文成帝",
        reignStart: 452,
        reignEnd: 465,
        eras: [
          { name: "兴安", startYear: 452, endYear: 454 },
          { name: "兴光", startYear: 454, endYear: 455 },
          { name: "太安", startYear: 455, endYear: 459 },
          { name: "和平", startYear: 460, endYear: 465 },
        ]
      },
      {
        name: "献文帝",
        reignStart: 465,
        reignEnd: 471,
        eras: [
          { name: "天安", startYear: 466, endYear: 467 },
          { name: "皇兴", startYear: 467, endYear: 471 },
        ]
      },
      {
        name: "孝文帝",
        reignStart: 471,
        reignEnd: 499,
        eras: [
          { name: "延兴", startYear: 471, endYear: 476 },
          { name: "承明", startYear: 476, endYear: 476 },
          { name: "太和", startYear: 477, endYear: 499 },
        ]
      },
      {
        name: "宣武帝",
        reignStart: 499,
        reignEnd: 515,
        eras: [
          { name: "景明", startYear: 500, endYear: 504 },
          { name: "正始", startYear: 504, endYear: 508 },
          { name: "永平", startYear: 508, endYear: 512 },
          { name: "延昌", startYear: 512, endYear: 515 },
        ]
      },
      {
        name: "孝明帝",
        reignStart: 515,
        reignEnd: 528,
        eras: [
          { name: "熙平", startYear: 516, endYear: 518 },
          { name: "神龟", startYear: 518, endYear: 520 },
          { name: "正光", startYear: 520, endYear: 525 },
          { name: "孝昌", startYear: 525, endYear: 528 },
          { name: "武泰", startYear: 528, endYear: 528 },
        ]
      },
      {
        name: "幼主（元钊）",
        reignStart: 528,
        reignEnd: 528,
        eras: []
      },
      {
        name: "孝庄帝",
        reignStart: 528,
        reignEnd: 530,
        eras: [
          { name: "建义", startYear: 528, endYear: 528 },
          { name: "永安", startYear: 528, endYear: 530 },
        ]
      },
      {
        name: "长广王（元晔）",
        reignStart: 530,
        reignEnd: 531,
        eras: [
          { name: "建明", startYear: 530, endYear: 531 },
        ]
      },
      {
        name: "节闵帝",
        reignStart: 531,
        reignEnd: 532,
        eras: [
          { name: "普泰", startYear: 531, endYear: 532 },
        ]
      },
      {
        name: "安定王（元朗）",
        reignStart: 531,
        reignEnd: 532,
        eras: [
          { name: "中兴", startYear: 531, endYear: 532 },
        ]
      },
      {
        name: "孝武帝",
        reignStart: 532,
        reignEnd: 534,
        eras: [
          { name: "太昌", startYear: 532, endYear: 532 },
          { name: "永兴", startYear: 532, endYear: 532 },
          { name: "永熙", startYear: 532, endYear: 534 },
        ]
      },
    ]
  },
  {
    name: "刘宋",
    aliases: ["宋", "南朝宋"],
    startYear: 420,
    endYear: 479,
    note: "刘宋，又称南朝宋",
    emperors: [
      {
        name: "武帝",
        reignStart: 420,
        reignEnd: 422,
        eras: [
          { name: "永初", startYear: 420, endYear: 422 },
        ]
      },
      {
        name: "少帝",
        reignStart: 422,
        reignEnd: 424,
        eras: [
          { name: "景平", startYear: 423, endYear: 424 },
        ]
      },
      {
        name: "文帝",
        reignStart: 424,
        reignEnd: 453,
        eras: [
          { name: "元嘉", startYear: 424, endYear: 453 },
        ]
      },
      {
        name: "刘劭",
        reignStart: 453,
        reignEnd: 453,
        eras: [
          { name: "太初", startYear: 453, endYear: 453 },
        ]
      },
      {
        name: "孝武帝",
        reignStart: 453,
        reignEnd: 464,
        eras: [
          { name: "孝建", startYear: 454, endYear: 456 },
          { name: "大明", startYear: 457, endYear: 464 },
        ]
      },
      {
        name: "前废帝",
        reignStart: 464,
        reignEnd: 465,
        eras: [
          { name: "永光", startYear: 465, endYear: 465 },
          { name: "景和", startYear: 465, endYear: 465 },
        ]
      },
      {
        name: "明帝",
        reignStart: 465,
        reignEnd: 472,
        eras: [
          { name: "泰始", startYear: 465, endYear: 471 },
          { name: "泰豫", startYear: 472, endYear: 472 },
        ]
      },
      {
        name: "后废帝",
        reignStart: 472,
        reignEnd: 477,
        eras: [
          { name: "元徽", startYear: 473, endYear: 477 },
        ]
      },
      {
        name: "顺帝",
        reignStart: 477,
        reignEnd: 479,
        eras: [
          { name: "昇明", startYear: 477, endYear: 479 },
        ]
      },
    ]
  },
  {
    name: "南齐",
    aliases: ["齐", "南朝齐"],
    startYear: 479,
    endYear: 502,
    note: "南齐，又称萧齐",
    emperors: [
      {
        name: "高帝",
        reignStart: 479,
        reignEnd: 482,
        eras: [
          { name: "建元", startYear: 479, endYear: 482 },
        ]
      },
      {
        name: "武帝",
        reignStart: 482,
        reignEnd: 493,
        eras: [
          { name: "永明", startYear: 483, endYear: 493 },
        ]
      },
      {
        name: "郁林王",
        reignStart: 493,
        reignEnd: 494,
        eras: [
          { name: "隆昌", startYear: 494, endYear: 494 },
        ]
      },
      {
        name: "海陵王",
        reignStart: 494,
        reignEnd: 494,
        eras: [
          { name: "延兴", startYear: 494, endYear: 494 },
        ]
      },
      {
        name: "明帝",
        reignStart: 494,
        reignEnd: 498,
        eras: [
          { name: "建武", startYear: 494, endYear: 498 },
          { name: "永泰", startYear: 498, endYear: 498 },
        ]
      },
      {
        name: "东昏侯",
        reignStart: 498,
        reignEnd: 501,
        eras: [
          { name: "永元", startYear: 499, endYear: 501 },
        ]
      },
      {
        name: "和帝",
        reignStart: 501,
        reignEnd: 502,
        eras: [
          { name: "中兴", startYear: 501, endYear: 502 },
        ]
      },
    ]
  },
  {
    name: "梁",
    aliases: ["南朝梁", "萧梁"],
    startYear: 502,
    endYear: 557,
    note: "南梁，又称萧梁。西梁（后梁，555–587，萧詧一系，江陵附庸政权）不收录；侯景所立汉政权、武陵王萧纪（552–553 在蜀自立，年号天正）及梁亡后北齐所立萧庄（558–560）亦不收录。",
    emperors: [
      {
        name: "武帝",
        reignStart: 502,
        reignEnd: 549,
        eras: [
          { name: "天监", startYear: 502, endYear: 519 },
          { name: "普通", startYear: 520, endYear: 527 },
          { name: "大通", startYear: 527, endYear: 529 },
          { name: "中大通", startYear: 529, endYear: 534 },
          { name: "大同", startYear: 535, endYear: 546 },
          { name: "中大同", startYear: 546, endYear: 547 },
          { name: "太清", startYear: 547, endYear: 549 },
        ]
      },
      {
        name: "简文帝",
        reignStart: 549,
        reignEnd: 551,
        eras: [
          { name: "大宝", startYear: 550, endYear: 551 },
        ]
      },
      {
        name: "豫章王",
        reignStart: 551,
        reignEnd: 551,
        eras: [
          { name: "天正", startYear: 551, endYear: 551 },
        ]
      },
      {
        name: "元帝",
        reignStart: 552,
        reignEnd: 555,
        eras: [
          { name: "承圣", startYear: 552, endYear: 555 },
        ]
      },
      {
        name: "贞阳侯",
        reignStart: 555,
        reignEnd: 555,
        eras: [
          { name: "天成", startYear: 555, endYear: 555 },
        ]
      },
      {
        name: "敬帝",
        reignStart: 555,
        reignEnd: 557,
        eras: [
          { name: "绍泰", startYear: 555, endYear: 556 },
          { name: "太平", startYear: 556, endYear: 557 },
        ]
      },
    ]
  },
  {
    name: "东魏",
    startYear: 534,
    endYear: 550,
    emperors: [
      {
        name: "孝静帝",
        reignStart: 534,
        reignEnd: 550,
        eras: [
          { name: "天平", startYear: 534, endYear: 537 },
          { name: "元象", startYear: 538, endYear: 539 },
          { name: "兴和", startYear: 539, endYear: 542 },
          { name: "武定", startYear: 543, endYear: 550 },
        ]
      },
    ]
  },
  {
    name: "西魏",
    startYear: 535,
    endYear: 557,
    note: "文帝之后，废帝、恭帝皆不建年号，只称元年纪岁，故其 eras 为空数组。",
    emperors: [
      {
        name: "文帝",
        reignStart: 535,
        reignEnd: 551,
        eras: [
          { name: "大统", startYear: 535, endYear: 551 },
        ]
      },
      {
        name: "废帝（元钦）",
        reignStart: 551,
        reignEnd: 554,
        eras: []
      },
      {
        name: "恭帝",
        reignStart: 554,
        reignEnd: 557,
        eras: []
      },
    ]
  },
  {
    name: "北齐",
    startYear: 550,
    endYear: 577,
    emperors: [
      {
        name: "文宣帝",
        reignStart: 550,
        reignEnd: 559,
        eras: [
          { name: "天保", startYear: 550, endYear: 559 },
        ]
      },
      {
        name: "废帝（高殷）",
        reignStart: 559,
        reignEnd: 560,
        eras: [
          { name: "乾明", startYear: 560, endYear: 560 },
        ]
      },
      {
        name: "孝昭帝",
        reignStart: 560,
        reignEnd: 561,
        eras: [
          { name: "皇建", startYear: 560, endYear: 561 },
        ]
      },
      {
        name: "武成帝",
        reignStart: 561,
        reignEnd: 565,
        eras: [
          { name: "太宁", startYear: 561, endYear: 562 },
          { name: "河清", startYear: 562, endYear: 565 },
        ]
      },
      {
        name: "后主",
        reignStart: 565,
        reignEnd: 577,
        eras: [
          { name: "天统", startYear: 565, endYear: 569 },
          { name: "武平", startYear: 570, endYear: 576 },
          { name: "隆化", startYear: 576, endYear: 577 },
        ]
      },
      {
        name: "安德王（高延宗）",
        reignStart: 576,
        reignEnd: 576,
        eras: [
          { name: "德昌", startYear: 576, endYear: 576 },
        ]
      },
      {
        name: "幼主（高恒）",
        reignStart: 577,
        reignEnd: 577,
        eras: [
          { name: "承光", startYear: 577, endYear: 577 },
        ]
      },
    ]
  },
  {
    name: "陈",
    aliases: ["南朝陈"],
    startYear: 557,
    endYear: 589,
    note: "南陈",
    emperors: [
      {
        name: "武帝",
        reignStart: 557,
        reignEnd: 559,
        eras: [
          { name: "永定", startYear: 557, endYear: 559 },
        ]
      },
      {
        name: "文帝",
        reignStart: 559,
        reignEnd: 566,
        eras: [
          { name: "天嘉", startYear: 560, endYear: 566 },
          { name: "天康", startYear: 566, endYear: 566 },
        ]
      },
      {
        name: "废帝",
        reignStart: 566,
        reignEnd: 568,
        eras: [
          { name: "光大", startYear: 567, endYear: 568 },
        ]
      },
      {
        name: "宣帝",
        reignStart: 569,
        reignEnd: 582,
        eras: [
          { name: "太建", startYear: 569, endYear: 582 },
        ]
      },
      {
        name: "后主",
        reignStart: 582,
        reignEnd: 589,
        eras: [
          { name: "至德", startYear: 583, endYear: 586 },
          { name: "祯明", startYear: 587, endYear: 589 },
        ]
      },
    ]
  },
  {
    name: "北周",
    startYear: 557,
    endYear: 581,
    note: "孝闵帝及明帝即位之初皆不建年号，只称元年；明帝至 559 年始建号武成。",
    emperors: [
      {
        name: "孝闵帝",
        reignStart: 557,
        reignEnd: 557,
        eras: []
      },
      {
        name: "明帝",
        reignStart: 557,
        reignEnd: 560,
        eras: [
          { name: "武成", startYear: 559, endYear: 560 },
        ]
      },
      {
        name: "武帝",
        reignStart: 560,
        reignEnd: 578,
        eras: [
          { name: "保定", startYear: 561, endYear: 565 },
          { name: "天和", startYear: 566, endYear: 572 },
          { name: "建德", startYear: 572, endYear: 578 },
          { name: "宣政", startYear: 578, endYear: 578 },
        ]
      },
      {
        name: "宣帝",
        reignStart: 578,
        reignEnd: 579,
        eras: [
          { name: "大成", startYear: 579, endYear: 579 },
        ]
      },
      {
        name: "静帝",
        reignStart: 579,
        reignEnd: 581,
        eras: [
          { name: "大象", startYear: 579, endYear: 580 },
          { name: "大定", startYear: 581, endYear: 581 },
        ]
      },
    ]
  },
  {
    name: "隋",
    startYear: 581,
    endYear: 618,
    note: "581年杨坚代北周建隋，589年灭陈统一；618年恭帝禅位于唐。",
    emperors: [
      {
        name: "文帝",
        reignStart: 581,
        reignEnd: 604,
        eras: [
          { name: "开皇", startYear: 581, endYear: 600 },
          { name: "仁寿", startYear: 601, endYear: 604 },
        ]
      },
      {
        name: "炀帝",
        reignStart: 604,
        reignEnd: 618,
        eras: [
          { name: "大业", startYear: 605, endYear: 618 },
        ]
      },
      {
        name: "恭帝",
        reignStart: 617,
        reignEnd: 618,
        eras: [
          { name: "义宁", startYear: 617, endYear: 618 },
        ]
      },
    ]
  },
  {
    name: "唐",
    startYear: 618,
    endYear: 907,
    note: "690–705年武则天称帝建武周，单独列朝；705年神龙政变中宗复位，神龙年号归中宗。",
    emperors: [
      {
        name: "高祖",
        reignStart: 618,
        reignEnd: 626,
        eras: [
          { name: "武德", startYear: 618, endYear: 626 },
        ]
      },
      {
        name: "太宗",
        reignStart: 626,
        reignEnd: 649,
        eras: [
          { name: "贞观", startYear: 627, endYear: 649 },
        ]
      },
      {
        name: "高宗",
        reignStart: 649,
        reignEnd: 683,
        eras: [
          { name: "永徽", startYear: 650, endYear: 655 },
          { name: "显庆", startYear: 656, endYear: 661 },
          { name: "龙朔", startYear: 661, endYear: 663 },
          { name: "麟德", startYear: 664, endYear: 665 },
          { name: "乾封", startYear: 666, endYear: 668 },
          { name: "总章", startYear: 668, endYear: 670 },
          { name: "咸亨", startYear: 670, endYear: 674 },
          { name: "上元", startYear: 674, endYear: 676 },
          { name: "仪凤", startYear: 676, endYear: 679 },
          { name: "调露", startYear: 679, endYear: 680 },
          { name: "永隆", startYear: 680, endYear: 681 },
          { name: "开耀", startYear: 681, endYear: 682 },
          { name: "永淳", startYear: 682, endYear: 683 },
          { name: "弘道", startYear: 683, endYear: 683 },
        ]
      },
      {
        name: "中宗（第一次在位）",
        reignStart: 684,
        reignEnd: 684,
        eras: [
          { name: "嗣圣", startYear: 684, endYear: 684 },
        ]
      },
      {
        name: "睿宗（第一次在位）",
        reignStart: 684,
        reignEnd: 690,
        eras: [
          { name: "文明", startYear: 684, endYear: 684 },
          { name: "光宅", startYear: 684, endYear: 684 },
          { name: "垂拱", startYear: 685, endYear: 688 },
          { name: "永昌", startYear: 689, endYear: 689 },
          { name: "载初", startYear: 690, endYear: 690 },
        ]
      },
      {
        name: "中宗（复位）",
        reignStart: 705,
        reignEnd: 710,
        eras: [
          { name: "神龙", startYear: 705, endYear: 707 },
          { name: "景龙", startYear: 707, endYear: 710 },
        ]
      },
      {
        name: "殇帝",
        reignStart: 710,
        reignEnd: 710,
        eras: [
          { name: "唐隆", startYear: 710, endYear: 710 },
        ]
      },
      {
        name: "睿宗（复位）",
        reignStart: 710,
        reignEnd: 712,
        eras: [
          { name: "景云", startYear: 710, endYear: 712 },
          { name: "太极", startYear: 712, endYear: 712 },
          { name: "延和", startYear: 712, endYear: 712 },
        ]
      },
      {
        name: "玄宗",
        reignStart: 712,
        reignEnd: 756,
        eras: [
          { name: "先天", startYear: 712, endYear: 713 },
          { name: "开元", startYear: 713, endYear: 741 },
          { name: "天宝", startYear: 742, endYear: 756 },
        ]
      },
      {
        name: "肃宗",
        reignStart: 756,
        reignEnd: 762,
        eras: [
          { name: "至德", startYear: 756, endYear: 758 },
          { name: "乾元", startYear: 758, endYear: 760 },
          { name: "上元", startYear: 760, endYear: 761 },
          { name: "宝应", startYear: 762, endYear: 763 },
        ]
      },
      {
        name: "代宗",
        reignStart: 762,
        reignEnd: 779,
        eras: [
          { name: "广德", startYear: 763, endYear: 764 },
          { name: "永泰", startYear: 765, endYear: 766 },
          { name: "大历", startYear: 766, endYear: 779 },
        ]
      },
      {
        name: "德宗",
        reignStart: 779,
        reignEnd: 805,
        eras: [
          { name: "建中", startYear: 780, endYear: 783 },
          { name: "兴元", startYear: 784, endYear: 784 },
          { name: "贞元", startYear: 785, endYear: 805 },
        ]
      },
      {
        name: "顺宗",
        reignStart: 805,
        reignEnd: 805,
        eras: [
          { name: "永贞", startYear: 805, endYear: 805 },
        ]
      },
      {
        name: "宪宗",
        reignStart: 805,
        reignEnd: 820,
        eras: [
          { name: "元和", startYear: 806, endYear: 820 },
        ]
      },
      {
        name: "穆宗",
        reignStart: 820,
        reignEnd: 824,
        eras: [
          { name: "长庆", startYear: 821, endYear: 824 },
        ]
      },
      {
        name: "敬宗",
        reignStart: 824,
        reignEnd: 826,
        eras: [
          { name: "宝历", startYear: 825, endYear: 827 },
        ]
      },
      {
        name: "文宗",
        reignStart: 826,
        reignEnd: 840,
        eras: [
          { name: "大和", startYear: 827, endYear: 835 },
          { name: "开成", startYear: 836, endYear: 840 },
        ]
      },
      {
        name: "武宗",
        reignStart: 840,
        reignEnd: 846,
        eras: [
          { name: "会昌", startYear: 841, endYear: 846 },
        ]
      },
      {
        name: "宣宗",
        reignStart: 846,
        reignEnd: 859,
        eras: [
          { name: "大中", startYear: 847, endYear: 860 },
        ]
      },
      {
        name: "懿宗",
        reignStart: 859,
        reignEnd: 873,
        eras: [
          { name: "咸通", startYear: 860, endYear: 874 },
        ]
      },
      {
        name: "僖宗",
        reignStart: 873,
        reignEnd: 888,
        eras: [
          { name: "乾符", startYear: 874, endYear: 879 },
          { name: "广明", startYear: 880, endYear: 881 },
          { name: "中和", startYear: 881, endYear: 885 },
          { name: "光启", startYear: 885, endYear: 888 },
          { name: "文德", startYear: 888, endYear: 888 },
        ]
      },
      {
        name: "昭宗",
        reignStart: 888,
        reignEnd: 904,
        eras: [
          { name: "龙纪", startYear: 889, endYear: 889 },
          { name: "大顺", startYear: 890, endYear: 891 },
          { name: "景福", startYear: 892, endYear: 893 },
          { name: "乾宁", startYear: 894, endYear: 898 },
          { name: "光化", startYear: 898, endYear: 901 },
          { name: "天复", startYear: 901, endYear: 904 },
          { name: "天祐", startYear: 904, endYear: 907 },
        ]
      },
      {
        name: "哀帝",
        reignStart: 904,
        reignEnd: 907,
        eras: []
      },
    ]
  },
  {
    name: "武周",
    startYear: 690,
    endYear: 705,
    note: "690年武则天称帝改国号为周；705年神龙政变中宗复位、复国号唐，神龙年号归唐中宗。",
    emperors: [
      {
        name: "武则天",
        reignStart: 690,
        reignEnd: 705,
        eras: [
          { name: "天授", startYear: 690, endYear: 692 },
          { name: "如意", startYear: 692, endYear: 692 },
          { name: "长寿", startYear: 692, endYear: 694 },
          { name: "延载", startYear: 694, endYear: 694 },
          { name: "证圣", startYear: 695, endYear: 695 },
          { name: "天册万岁", startYear: 695, endYear: 696 },
          { name: "万岁登封", startYear: 696, endYear: 696 },
          { name: "万岁通天", startYear: 696, endYear: 697 },
          { name: "神功", startYear: 697, endYear: 697 },
          { name: "圣历", startYear: 698, endYear: 700 },
          { name: "久视", startYear: 700, endYear: 701 },
          { name: "大足", startYear: 701, endYear: 701 },
          { name: "长安", startYear: 701, endYear: 704 },
        ]
      },
    ]
  },
  {
    name: "后梁",
    startYear: 907,
    endYear: 923,
    note: "朱温代唐建梁。乾化年号跨太祖、郢王、末帝三朝：郢王913年改元凤历，末帝诛友珪后废凤历、复称乾化三年。",
    emperors: [
      {
        name: "太祖",
        reignStart: 907,
        reignEnd: 912,
        eras: [
          { name: "开平", startYear: 907, endYear: 911 },
          { name: "乾化", startYear: 911, endYear: 912 },
        ]
      },
      {
        name: "朱友珪",
        reignStart: 912,
        reignEnd: 913,
        eras: [
          { name: "凤历", startYear: 913, endYear: 913 },
        ]
      },
      {
        name: "末帝",
        reignStart: 913,
        reignEnd: 923,
        eras: [
          { name: "乾化", startYear: 913, endYear: 915 },
          { name: "贞明", startYear: 915, endYear: 921 },
          { name: "龙德", startYear: 921, endYear: 923 },
        ]
      },
    ]
  },
  {
    name: "辽",
    aliases: ["契丹"],
    startYear: 907,
    endYear: 1125,
    note: "907年太祖耶律阿保机即契丹可汗位，916年称帝始建元神册，907–915年无年号。太宗大同元年（947）改国号为大辽（后圣宗复称契丹、道宗复号大辽）。1125年天祚帝为金所俘，辽亡（耶律大石西辽不计入）。",
    emperors: [
      {
        name: "太祖",
        reignStart: 907,
        reignEnd: 926,
        eras: [
          { name: "神册", startYear: 916, endYear: 922 },
          { name: "天赞", startYear: 922, endYear: 926 },
          { name: "天显", startYear: 926, endYear: 926 },
        ]
      },
      {
        name: "太宗",
        reignStart: 926,
        reignEnd: 947,
        eras: [
          { name: "天显", startYear: 927, endYear: 938 },
          { name: "会同", startYear: 938, endYear: 947 },
          { name: "大同", startYear: 947, endYear: 947 },
        ]
      },
      {
        name: "世宗",
        reignStart: 947,
        reignEnd: 951,
        eras: [
          { name: "天禄", startYear: 947, endYear: 951 },
        ]
      },
      {
        name: "穆宗",
        reignStart: 951,
        reignEnd: 969,
        eras: [
          { name: "应历", startYear: 951, endYear: 969 },
        ]
      },
      {
        name: "景宗",
        reignStart: 969,
        reignEnd: 982,
        eras: [
          { name: "保宁", startYear: 969, endYear: 979 },
          { name: "乾亨", startYear: 979, endYear: 982 },
        ]
      },
      {
        name: "圣宗",
        reignStart: 982,
        reignEnd: 1031,
        eras: [
          { name: "乾亨", startYear: 982, endYear: 983 },
          { name: "统和", startYear: 983, endYear: 1012 },
          { name: "开泰", startYear: 1012, endYear: 1021 },
          { name: "太平", startYear: 1021, endYear: 1031 },
        ]
      },
      {
        name: "兴宗",
        reignStart: 1031,
        reignEnd: 1055,
        eras: [
          { name: "景福", startYear: 1031, endYear: 1032 },
          { name: "重熙", startYear: 1032, endYear: 1055 },
        ]
      },
      {
        name: "道宗",
        reignStart: 1055,
        reignEnd: 1101,
        eras: [
          { name: "清宁", startYear: 1055, endYear: 1064 },
          { name: "咸雍", startYear: 1065, endYear: 1074 },
          { name: "大康", startYear: 1075, endYear: 1084 },
          { name: "大安", startYear: 1085, endYear: 1094 },
          { name: "寿昌", startYear: 1095, endYear: 1101 },
        ]
      },
      {
        name: "天祚帝",
        reignStart: 1101,
        reignEnd: 1125,
        eras: [
          { name: "乾统", startYear: 1101, endYear: 1110 },
          { name: "天庆", startYear: 1111, endYear: 1120 },
          { name: "保大", startYear: 1121, endYear: 1125 },
        ]
      },
    ]
  },
  {
    name: "后唐",
    startYear: 923,
    endYear: 937,
    note: "亡于清泰三年闰十一月（公历937年1月11日），故末年记作937；清泰三年按中国纪年为936年，其末月跨入937年。",
    emperors: [
      {
        name: "庄宗",
        reignStart: 923,
        reignEnd: 926,
        eras: [
          { name: "同光", startYear: 923, endYear: 926 },
        ]
      },
      {
        name: "明宗",
        reignStart: 926,
        reignEnd: 933,
        eras: [
          { name: "天成", startYear: 926, endYear: 930 },
          { name: "长兴", startYear: 930, endYear: 933 },
        ]
      },
      {
        name: "闵帝",
        reignStart: 933,
        reignEnd: 934,
        eras: [
          { name: "应顺", startYear: 934, endYear: 934 },
        ]
      },
      {
        name: "末帝",
        reignStart: 934,
        reignEnd: 937,
        eras: [
          { name: "清泰", startYear: 934, endYear: 937 },
        ]
      },
    ]
  },
  {
    name: "后晋",
    startYear: 936,
    endYear: 947,
    note: "亡于开运三年十二月（公历947年1月，契丹入汴掳出帝），故末年记作947。天福年号跨高祖、出帝两朝，后又为后汉高祖沿用。",
    emperors: [
      {
        name: "高祖",
        reignStart: 936,
        reignEnd: 942,
        eras: [
          { name: "天福", startYear: 936, endYear: 942 },
        ]
      },
      {
        name: "出帝",
        reignStart: 942,
        reignEnd: 947,
        eras: [
          { name: "天福", startYear: 942, endYear: 944 },
          { name: "开运", startYear: 944, endYear: 947 },
        ]
      },
    ]
  },
  {
    name: "后汉",
    startYear: 947,
    endYear: 951,
    note: "高祖947年称帝时沿用后晋天福年号（称天福十二年），948年改元乾祐。隐帝950年末遇弑后李太后临朝，951年正月郭威代汉建周，故朝代末年记作951。",
    emperors: [
      {
        name: "高祖",
        reignStart: 947,
        reignEnd: 948,
        eras: [
          { name: "天福", startYear: 947, endYear: 947 },
          { name: "乾祐", startYear: 948, endYear: 948 },
        ]
      },
      {
        name: "隐帝",
        reignStart: 948,
        reignEnd: 950,
        eras: [
          { name: "乾祐", startYear: 948, endYear: 950 },
        ]
      },
    ]
  },
  {
    name: "后周",
    startYear: 951,
    endYear: 960,
    note: "显德年号跨太祖（954年正月改广顺四年为显德元年，旋崩）、世宗、恭帝三朝，至960年宋代周止。恭帝沿用显德，未另建元。",
    emperors: [
      {
        name: "太祖",
        reignStart: 951,
        reignEnd: 954,
        eras: [
          { name: "广顺", startYear: 951, endYear: 954 },
          { name: "显德", startYear: 954, endYear: 954 },
        ]
      },
      {
        name: "世宗",
        reignStart: 954,
        reignEnd: 959,
        eras: [
          { name: "显德", startYear: 954, endYear: 959 },
        ]
      },
      {
        name: "恭帝",
        reignStart: 959,
        reignEnd: 960,
        eras: [
          { name: "显德", startYear: 959, endYear: 960 },
        ]
      },
    ]
  },
  {
    name: "北宋",
    startYear: 960,
    endYear: 1127,
    emperors: [
      {
        name: "太祖",
        reignStart: 960,
        reignEnd: 976,
        eras: [
          { name: "建隆", startYear: 960, endYear: 963 },
          { name: "乾德", startYear: 963, endYear: 968 },
          { name: "开宝", startYear: 968, endYear: 976 },
        ]
      },
      {
        name: "太宗",
        reignStart: 976,
        reignEnd: 997,
        eras: [
          { name: "太平兴国", startYear: 976, endYear: 984 },
          { name: "雍熙", startYear: 984, endYear: 987 },
          { name: "端拱", startYear: 988, endYear: 989 },
          { name: "淳化", startYear: 990, endYear: 994 },
          { name: "至道", startYear: 995, endYear: 997 },
        ]
      },
      {
        name: "真宗",
        reignStart: 997,
        reignEnd: 1022,
        eras: [
          { name: "咸平", startYear: 998, endYear: 1003 },
          { name: "景德", startYear: 1004, endYear: 1007 },
          { name: "大中祥符", startYear: 1008, endYear: 1016 },
          { name: "天禧", startYear: 1017, endYear: 1021 },
          { name: "乾兴", startYear: 1022, endYear: 1022 },
        ]
      },
      {
        name: "仁宗",
        reignStart: 1022,
        reignEnd: 1063,
        eras: [
          { name: "天圣", startYear: 1023, endYear: 1032 },
          { name: "明道", startYear: 1032, endYear: 1033 },
          { name: "景祐", startYear: 1034, endYear: 1038 },
          { name: "宝元", startYear: 1038, endYear: 1040 },
          { name: "康定", startYear: 1040, endYear: 1041 },
          { name: "庆历", startYear: 1041, endYear: 1048 },
          { name: "皇祐", startYear: 1049, endYear: 1054 },
          { name: "至和", startYear: 1054, endYear: 1056 },
          { name: "嘉祐", startYear: 1056, endYear: 1063 },
        ]
      },
      {
        name: "英宗",
        reignStart: 1063,
        reignEnd: 1067,
        eras: [
          { name: "治平", startYear: 1064, endYear: 1067 },
        ]
      },
      {
        name: "神宗",
        reignStart: 1067,
        reignEnd: 1085,
        eras: [
          { name: "熙宁", startYear: 1068, endYear: 1077 },
          { name: "元丰", startYear: 1078, endYear: 1085 },
        ]
      },
      {
        name: "哲宗",
        reignStart: 1085,
        reignEnd: 1100,
        eras: [
          { name: "元祐", startYear: 1086, endYear: 1094 },
          { name: "绍圣", startYear: 1094, endYear: 1098 },
          { name: "元符", startYear: 1098, endYear: 1100 },
        ]
      },
      {
        name: "徽宗",
        reignStart: 1100,
        reignEnd: 1125,
        eras: [
          { name: "建中靖国", startYear: 1101, endYear: 1101 },
          { name: "崇宁", startYear: 1102, endYear: 1106 },
          { name: "大观", startYear: 1107, endYear: 1110 },
          { name: "政和", startYear: 1111, endYear: 1118 },
          { name: "重和", startYear: 1118, endYear: 1119 },
          { name: "宣和", startYear: 1119, endYear: 1125 },
        ]
      },
      {
        name: "钦宗",
        reignStart: 1126,
        reignEnd: 1127,
        eras: [
          { name: "靖康", startYear: 1126, endYear: 1127 },
        ]
      },
    ]
  },
  {
    name: "西夏",
    startYear: 1032,
    endYear: 1227,
    note: "1038年元昊称帝建国；起年取1032（景宗嗣位即建元显道），使全部年号落在朝代区间内。",
    emperors: [
      {
        name: "景宗",
        reignStart: 1032,
        reignEnd: 1048,
        eras: [
          { name: "显道", startYear: 1032, endYear: 1034 },
          { name: "开运", startYear: 1034, endYear: 1034 },
          { name: "广运", startYear: 1034, endYear: 1036 },
          { name: "大庆", startYear: 1036, endYear: 1038 },
          { name: "天授礼法延祚", startYear: 1038, endYear: 1048 },
        ]
      },
      {
        name: "毅宗",
        reignStart: 1048,
        reignEnd: 1067,
        eras: [
          { name: "延嗣宁国", startYear: 1049, endYear: 1049 },
          { name: "天祐垂圣", startYear: 1050, endYear: 1052 },
          { name: "福圣承道", startYear: 1053, endYear: 1056 },
          { name: "奲都", startYear: 1057, endYear: 1062 },
          { name: "拱化", startYear: 1063, endYear: 1067 },
        ]
      },
      {
        name: "惠宗",
        reignStart: 1067,
        reignEnd: 1086,
        eras: [
          { name: "乾道", startYear: 1068, endYear: 1069 },
          { name: "天赐礼盛国庆", startYear: 1069, endYear: 1073 },
          { name: "大安", startYear: 1074, endYear: 1084 },
          { name: "天安礼定", startYear: 1085, endYear: 1086 },
        ]
      },
      {
        name: "崇宗",
        reignStart: 1086,
        reignEnd: 1139,
        eras: [
          { name: "天仪治平", startYear: 1087, endYear: 1090 },
          { name: "天祐民安", startYear: 1090, endYear: 1097 },
          { name: "永安", startYear: 1098, endYear: 1100 },
          { name: "贞观", startYear: 1101, endYear: 1113 },
          { name: "雍宁", startYear: 1114, endYear: 1118 },
          { name: "元德", startYear: 1119, endYear: 1126 },
          { name: "正德", startYear: 1127, endYear: 1134 },
          { name: "大德", startYear: 1135, endYear: 1139 },
        ]
      },
      {
        name: "仁宗",
        reignStart: 1139,
        reignEnd: 1193,
        eras: [
          { name: "大庆", startYear: 1140, endYear: 1143 },
          { name: "人庆", startYear: 1144, endYear: 1148 },
          { name: "天盛", startYear: 1149, endYear: 1169 },
          { name: "乾祐", startYear: 1170, endYear: 1193 },
        ]
      },
      {
        name: "桓宗",
        reignStart: 1193,
        reignEnd: 1206,
        eras: [
          { name: "天庆", startYear: 1194, endYear: 1206 },
        ]
      },
      {
        name: "襄宗",
        reignStart: 1206,
        reignEnd: 1211,
        eras: [
          { name: "应天", startYear: 1206, endYear: 1209 },
          { name: "皇建", startYear: 1210, endYear: 1211 },
        ]
      },
      {
        name: "神宗",
        reignStart: 1211,
        reignEnd: 1223,
        eras: [
          { name: "光定", startYear: 1211, endYear: 1223 },
        ]
      },
      {
        name: "献宗",
        reignStart: 1223,
        reignEnd: 1226,
        eras: [
          { name: "乾定", startYear: 1223, endYear: 1226 },
        ]
      },
      {
        name: "末帝",
        reignStart: 1226,
        reignEnd: 1227,
        eras: [
          { name: "宝义", startYear: 1226, endYear: 1227 },
        ]
      },
    ]
  },
  {
    name: "金",
    startYear: 1115,
    endYear: 1234,
    emperors: [
      {
        name: "太祖",
        reignStart: 1115,
        reignEnd: 1123,
        eras: [
          { name: "收国", startYear: 1115, endYear: 1116 },
          { name: "天辅", startYear: 1117, endYear: 1123 },
        ]
      },
      {
        name: "太宗",
        reignStart: 1123,
        reignEnd: 1135,
        eras: [
          { name: "天会", startYear: 1123, endYear: 1137 },
        ]
      },
      {
        name: "熙宗",
        reignStart: 1135,
        reignEnd: 1149,
        eras: [
          { name: "天眷", startYear: 1138, endYear: 1140 },
          { name: "皇统", startYear: 1141, endYear: 1149 },
        ]
      },
      {
        name: "海陵王",
        reignStart: 1150,
        reignEnd: 1161,
        eras: [
          { name: "天德", startYear: 1149, endYear: 1153 },
          { name: "贞元", startYear: 1153, endYear: 1156 },
          { name: "正隆", startYear: 1156, endYear: 1161 },
        ]
      },
      {
        name: "世宗",
        reignStart: 1161,
        reignEnd: 1189,
        eras: [
          { name: "大定", startYear: 1161, endYear: 1189 },
        ]
      },
      {
        name: "章宗",
        reignStart: 1189,
        reignEnd: 1208,
        eras: [
          { name: "明昌", startYear: 1190, endYear: 1196 },
          { name: "承安", startYear: 1196, endYear: 1200 },
          { name: "泰和", startYear: 1201, endYear: 1208 },
        ]
      },
      {
        name: "卫绍王",
        reignStart: 1208,
        reignEnd: 1213,
        eras: [
          { name: "大安", startYear: 1209, endYear: 1211 },
          { name: "崇庆", startYear: 1212, endYear: 1213 },
          { name: "至宁", startYear: 1213, endYear: 1213 },
        ]
      },
      {
        name: "宣宗",
        reignStart: 1213,
        reignEnd: 1224,
        eras: [
          { name: "贞祐", startYear: 1213, endYear: 1217 },
          { name: "兴定", startYear: 1217, endYear: 1222 },
          { name: "元光", startYear: 1222, endYear: 1223 },
        ]
      },
      {
        name: "哀宗",
        reignStart: 1224,
        reignEnd: 1234,
        eras: [
          { name: "正大", startYear: 1224, endYear: 1231 },
          { name: "开兴", startYear: 1232, endYear: 1232 },
          { name: "天兴", startYear: 1232, endYear: 1234 },
        ]
      },
      {
        name: "末帝",
        reignStart: 1234,
        reignEnd: 1234,
        eras: []
      },
    ]
  },
  {
    name: "南宋",
    startYear: 1127,
    endYear: 1279,
    emperors: [
      {
        name: "高宗",
        reignStart: 1127,
        reignEnd: 1162,
        eras: [
          { name: "建炎", startYear: 1127, endYear: 1130 },
          { name: "绍兴", startYear: 1131, endYear: 1162 },
        ]
      },
      {
        name: "孝宗",
        reignStart: 1162,
        reignEnd: 1189,
        eras: [
          { name: "隆兴", startYear: 1163, endYear: 1164 },
          { name: "乾道", startYear: 1165, endYear: 1173 },
          { name: "淳熙", startYear: 1174, endYear: 1189 },
        ]
      },
      {
        name: "光宗",
        reignStart: 1189,
        reignEnd: 1194,
        eras: [
          { name: "绍熙", startYear: 1190, endYear: 1194 },
        ]
      },
      {
        name: "宁宗",
        reignStart: 1194,
        reignEnd: 1224,
        eras: [
          { name: "庆元", startYear: 1195, endYear: 1200 },
          { name: "嘉泰", startYear: 1201, endYear: 1204 },
          { name: "开禧", startYear: 1205, endYear: 1207 },
          { name: "嘉定", startYear: 1208, endYear: 1224 },
        ]
      },
      {
        name: "理宗",
        reignStart: 1224,
        reignEnd: 1264,
        eras: [
          { name: "宝庆", startYear: 1225, endYear: 1227 },
          { name: "绍定", startYear: 1228, endYear: 1233 },
          { name: "端平", startYear: 1234, endYear: 1236 },
          { name: "嘉熙", startYear: 1237, endYear: 1240 },
          { name: "淳祐", startYear: 1241, endYear: 1252 },
          { name: "宝祐", startYear: 1253, endYear: 1258 },
          { name: "开庆", startYear: 1259, endYear: 1259 },
          { name: "景定", startYear: 1260, endYear: 1264 },
        ]
      },
      {
        name: "度宗",
        reignStart: 1264,
        reignEnd: 1274,
        eras: [
          { name: "咸淳", startYear: 1265, endYear: 1274 },
        ]
      },
      {
        name: "恭帝",
        reignStart: 1274,
        reignEnd: 1276,
        eras: [
          { name: "德祐", startYear: 1275, endYear: 1276 },
        ]
      },
      {
        name: "端宗",
        reignStart: 1276,
        reignEnd: 1278,
        eras: [
          { name: "景炎", startYear: 1276, endYear: 1278 },
        ]
      },
      {
        name: "帝昺",
        reignStart: 1278,
        reignEnd: 1279,
        eras: [
          { name: "祥兴", startYear: 1278, endYear: 1279 },
        ]
      },
    ]
  },
  {
    name: "元",
    startYear: 1206,
    endYear: 1368,
    note: "自太祖成吉思汗1206年建大蒙古国算起；太祖、太宗、定宗、宪宗为蒙古时期，未建年号；1271年世祖定国号大元；北元不收。",
    emperors: [
      {
        name: "太祖",
        reignStart: 1206,
        reignEnd: 1227,
        eras: []
      },
      {
        name: "太宗",
        reignStart: 1229,
        reignEnd: 1241,
        eras: []
      },
      {
        name: "定宗",
        reignStart: 1246,
        reignEnd: 1248,
        eras: []
      },
      {
        name: "宪宗",
        reignStart: 1251,
        reignEnd: 1259,
        eras: []
      },
      {
        name: "世祖",
        reignStart: 1260,
        reignEnd: 1294,
        eras: [
          { name: "中统", startYear: 1260, endYear: 1264 },
          { name: "至元", startYear: 1264, endYear: 1294 },
        ]
      },
      {
        name: "成宗",
        reignStart: 1294,
        reignEnd: 1307,
        eras: [
          { name: "元贞", startYear: 1295, endYear: 1297 },
          { name: "大德", startYear: 1297, endYear: 1307 },
        ]
      },
      {
        name: "武宗",
        reignStart: 1307,
        reignEnd: 1311,
        eras: [
          { name: "至大", startYear: 1308, endYear: 1311 },
        ]
      },
      {
        name: "仁宗",
        reignStart: 1311,
        reignEnd: 1320,
        eras: [
          { name: "皇庆", startYear: 1312, endYear: 1313 },
          { name: "延祐", startYear: 1314, endYear: 1320 },
        ]
      },
      {
        name: "英宗",
        reignStart: 1320,
        reignEnd: 1323,
        eras: [
          { name: "至治", startYear: 1321, endYear: 1323 },
        ]
      },
      {
        name: "泰定帝",
        reignStart: 1323,
        reignEnd: 1328,
        eras: [
          { name: "泰定", startYear: 1324, endYear: 1328 },
          { name: "致和", startYear: 1328, endYear: 1328 },
        ]
      },
      {
        name: "天顺帝",
        reignStart: 1328,
        reignEnd: 1328,
        eras: [
          { name: "天顺", startYear: 1328, endYear: 1328 },
        ]
      },
      {
        name: "文宗",
        reignStart: 1328,
        reignEnd: 1332,
        eras: [
          { name: "天历", startYear: 1328, endYear: 1330 },
          { name: "至顺", startYear: 1330, endYear: 1333 },
        ]
      },
      {
        name: "明宗",
        reignStart: 1329,
        reignEnd: 1329,
        eras: []
      },
      {
        name: "宁宗",
        reignStart: 1332,
        reignEnd: 1332,
        eras: []
      },
      {
        name: "惠宗",
        reignStart: 1333,
        reignEnd: 1368,
        eras: [
          { name: "元统", startYear: 1333, endYear: 1335 },
          { name: "至元", startYear: 1335, endYear: 1340 },
          { name: "至正", startYear: 1341, endYear: 1368 },
        ]
      },
    ]
  },
  {
    name: "明",
    startYear: 1368,
    endYear: 1644,
    note: "洪武至崇祯；一世一元；英宗两次在位（1435–1449、1457–1464），合并为一条记录，正统、天顺两个年号并列其下；南明不收。",
    emperors: [
      {
        name: "太祖",
        reignStart: 1368,
        reignEnd: 1398,
        eras: [
          { name: "洪武", startYear: 1368, endYear: 1398 },
        ]
      },
      {
        name: "惠帝",
        reignStart: 1398,
        reignEnd: 1402,
        eras: [
          { name: "建文", startYear: 1399, endYear: 1402 },
        ]
      },
      {
        name: "成祖",
        reignStart: 1402,
        reignEnd: 1424,
        eras: [
          { name: "永乐", startYear: 1403, endYear: 1424 },
        ]
      },
      {
        name: "仁宗",
        reignStart: 1424,
        reignEnd: 1425,
        eras: [
          { name: "洪熙", startYear: 1425, endYear: 1425 },
        ]
      },
      {
        name: "宣宗",
        reignStart: 1425,
        reignEnd: 1435,
        eras: [
          { name: "宣德", startYear: 1426, endYear: 1435 },
        ]
      },
      {
        name: "英宗",
        reignStart: 1435,
        reignEnd: 1464,
        eras: [
          { name: "正统", startYear: 1436, endYear: 1449 },
          { name: "天顺", startYear: 1457, endYear: 1464 },
        ]
      },
      {
        name: "代宗",
        reignStart: 1449,
        reignEnd: 1457,
        eras: [
          { name: "景泰", startYear: 1450, endYear: 1457 },
        ]
      },
      {
        name: "宪宗",
        reignStart: 1464,
        reignEnd: 1487,
        eras: [
          { name: "成化", startYear: 1465, endYear: 1487 },
        ]
      },
      {
        name: "孝宗",
        reignStart: 1487,
        reignEnd: 1505,
        eras: [
          { name: "弘治", startYear: 1488, endYear: 1505 },
        ]
      },
      {
        name: "武宗",
        reignStart: 1505,
        reignEnd: 1521,
        eras: [
          { name: "正德", startYear: 1506, endYear: 1521 },
        ]
      },
      {
        name: "世宗",
        reignStart: 1521,
        reignEnd: 1567,
        eras: [
          { name: "嘉靖", startYear: 1522, endYear: 1566 },
        ]
      },
      {
        name: "穆宗",
        reignStart: 1567,
        reignEnd: 1572,
        eras: [
          { name: "隆庆", startYear: 1567, endYear: 1572 },
        ]
      },
      {
        name: "神宗",
        reignStart: 1572,
        reignEnd: 1620,
        eras: [
          { name: "万历", startYear: 1573, endYear: 1620 },
        ]
      },
      {
        name: "光宗",
        reignStart: 1620,
        reignEnd: 1620,
        eras: [
          { name: "泰昌", startYear: 1620, endYear: 1620 },
        ]
      },
      {
        name: "熹宗",
        reignStart: 1620,
        reignEnd: 1627,
        eras: [
          { name: "天启", startYear: 1621, endYear: 1627 },
        ]
      },
      {
        name: "思宗",
        reignStart: 1627,
        reignEnd: 1644,
        eras: [
          { name: "崇祯", startYear: 1628, endYear: 1644 },
        ]
      },
    ]
  },
  {
    name: "清",
    startYear: 1616,
    endYear: 1912,
    note: "自太祖1616年建后金（年号天命）算起；1636年太宗改国号为清（改元崇德）；祺祥（1861年拟定）因辛酉政变未及行用，不收。",
    emperors: [
      {
        name: "太祖",
        reignStart: 1616,
        reignEnd: 1626,
        eras: [
          { name: "天命", startYear: 1616, endYear: 1626 },
        ]
      },
      {
        name: "太宗",
        reignStart: 1626,
        reignEnd: 1643,
        eras: [
          { name: "天聪", startYear: 1627, endYear: 1636 },
          { name: "崇德", startYear: 1636, endYear: 1643 },
        ]
      },
      {
        name: "世祖",
        reignStart: 1643,
        reignEnd: 1661,
        eras: [
          { name: "顺治", startYear: 1644, endYear: 1661 },
        ]
      },
      {
        name: "圣祖",
        reignStart: 1661,
        reignEnd: 1722,
        eras: [
          { name: "康熙", startYear: 1662, endYear: 1722 },
        ]
      },
      {
        name: "世宗",
        reignStart: 1722,
        reignEnd: 1735,
        eras: [
          { name: "雍正", startYear: 1723, endYear: 1735 },
        ]
      },
      {
        name: "高宗",
        reignStart: 1735,
        reignEnd: 1796,
        eras: [
          { name: "乾隆", startYear: 1736, endYear: 1795 },
        ]
      },
      {
        name: "仁宗",
        reignStart: 1796,
        reignEnd: 1820,
        eras: [
          { name: "嘉庆", startYear: 1796, endYear: 1820 },
        ]
      },
      {
        name: "宣宗",
        reignStart: 1820,
        reignEnd: 1850,
        eras: [
          { name: "道光", startYear: 1821, endYear: 1850 },
        ]
      },
      {
        name: "文宗",
        reignStart: 1850,
        reignEnd: 1861,
        eras: [
          { name: "咸丰", startYear: 1851, endYear: 1861 },
        ]
      },
      {
        name: "穆宗",
        reignStart: 1861,
        reignEnd: 1875,
        eras: [
          { name: "同治", startYear: 1862, endYear: 1874 },
        ]
      },
      {
        name: "德宗",
        reignStart: 1875,
        reignEnd: 1908,
        eras: [
          { name: "光绪", startYear: 1875, endYear: 1908 },
        ]
      },
      {
        name: "宣统帝",
        reignStart: 1908,
        reignEnd: 1912,
        eras: [
          { name: "宣统", startYear: 1909, endYear: 1912 },
        ]
      },
    ]
  },
  {
    name: "民国",
    aliases: ["中华民国"],
    startYear: 1912,
    endYear: 1949,
    note: "民国纪年：民国N年=1911+N（如民国元年=1912年）。不设君主。",
    emperors: []
  },
];
