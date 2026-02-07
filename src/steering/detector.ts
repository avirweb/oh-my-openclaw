import type { AdvancedAgentModeId } from "../agents/modes.js";

export type SteeringDirective = "ultrawork" | "search" | "analyze";

export type SteeringDetection = {
  directives: SteeringDirective[];
  matchedKeywords: string[];
  recommendedMode?: AdvancedAgentModeId;
};

const CODE_BLOCK_PATTERN = /```[\s\S]*?```/g;
const INLINE_CODE_PATTERN = /`[^`]+`/g;

const DIRECTIVE_KEYWORDS: Record<SteeringDirective, readonly string[]> = {
  ultrawork: [
    "ultrawork",
    "ulw",
    "ultrathink",
    "deep think",
    "deep-thinking",
    "all-in",
    "overdrive",
    "maximum effort",
    "full throttle",
  ],
  search: [
    "search",
    "find",
    "locate",
    "lookup",
    "look up",
    "explore",
    "discover",
    "scan",
    "grep",
    "query",
    "browse",
    "detect",
    "trace",
    "seek",
    "track",
    "pinpoint",
    "hunt",
    "comb",
    "go through",
    "probe",
    "scour",
    "scout",
    "sift",
    "trawl",
    "where is",
    "show me",
    "list all",
    "검색",
    "찾아",
    "탐색",
    "조회",
    "스캔",
    "서치",
    "어디",
    "목록",
    "検索",
    "探して",
    "見つけて",
    "探索",
    "一覧",
    "搜索",
    "查找",
    "寻找",
    "查询",
    "定位",
    "在哪里",
    "列出",
    "tìm kiếm",
    "tra cứu",
    "định vị",
    "tìm ra",
    "ở đâu",
    "liệt kê",
  ],
  analyze: [
    "analyze",
    "analyse",
    "investigate",
    "examine",
    "research",
    "study",
    "deep dive",
    "inspect",
    "audit",
    "evaluate",
    "assess",
    "review",
    "diagnose",
    "scrutinize",
    "dissect",
    "debug",
    "comprehend",
    "interpret",
    "breakdown",
    "break down",
    "understand",
    "appraise",
    "deconstruct",
    "anatomize",
    "parse",
    "think through",
    "sort out",
    "why is",
    "how does",
    "how to",
    "분석",
    "조사",
    "파악",
    "연구",
    "검토",
    "진단",
    "이해",
    "설명",
    "이유",
    "왜",
    "分析",
    "調査",
    "解析",
    "検討",
    "研究",
    "診断",
    "理解",
    "説明",
    "検証",
    "なぜ",
    "调查",
    "检查",
    "剖析",
    "深入",
    "诊断",
    "解释",
    "调试",
    "为什么",
    "phân tích",
    "điều tra",
    "nghiên cứu",
    "kiểm tra",
    "chẩn đoán",
    "giải thích",
    "tìm hiểu",
    "tại sao",
  ],
};

const MODE_KEYWORDS: Record<AdvancedAgentModeId, readonly string[]> = {
  planner: ["planner", "plan", "planning", "decompose", "acceptance criteria", "task breakdown"],
  oracle: ["oracle", "architecture", "tradeoff", "root cause", "deep debugging", "system design"],
  librarian: ["librarian", "docs", "documentation", "reference", "api docs", "best practice"],
  explore: ["explore", "search", "find", "codebase", "where is", "map files", "trace"],
  hephaestus: ["hephaestus", "implement", "execution", "ship", "build this", "fix and verify"],
  prometheus: ["prometheus", "strategy", "roadmap", "milestone", "scope", "requirements"],
  sisyphus: ["sisyphus", "ultrawork", "ulw", "iterate", "keep going", "until complete"],
  atlas: ["atlas", "topology", "dependency map", "ownership map", "module graph", "cartography"],
};

const DIRECTIVE_MODE_BOOST: Record<SteeringDirective, readonly AdvancedAgentModeId[]> = {
  ultrawork: ["sisyphus", "hephaestus"],
  search: ["explore", "librarian", "atlas"],
  analyze: ["oracle", "prometheus"],
};

function normalizeText(input: string): string {
  return input
    .replace(CODE_BLOCK_PATTERN, " ")
    .replace(INLINE_CODE_PATTERN, " ")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function containsKeyword(text: string, keyword: string): boolean {
  if (keyword.includes(" ")) {
    return text.includes(keyword);
  }
  const isAsciiWord = /^[a-z0-9-]+$/i.test(keyword);
  if (!isAsciiWord) {
    return text.includes(keyword);
  }
  const pattern = new RegExp(`\\b${escapeRegExp(keyword)}\\b`, "i");
  return pattern.test(text);
}

function scoreModes(text: string, directives: SteeringDirective[]): Record<AdvancedAgentModeId, number> {
  const scores: Record<AdvancedAgentModeId, number> = {
    planner: 0,
    oracle: 0,
    librarian: 0,
    explore: 0,
    hephaestus: 0,
    prometheus: 0,
    sisyphus: 0,
    atlas: 0,
  };

  for (const [mode, keywords] of Object.entries(MODE_KEYWORDS) as [AdvancedAgentModeId, readonly string[]][]) {
    for (const keyword of keywords) {
      if (containsKeyword(text, keyword)) {
        scores[mode] += mode === keyword ? 5 : 2;
      }
    }
  }

  for (const directive of directives) {
    for (const mode of DIRECTIVE_MODE_BOOST[directive]) {
      scores[mode] += 3;
    }
  }

  return scores;
}

function pickMode(scores: Record<AdvancedAgentModeId, number>): AdvancedAgentModeId | undefined {
  const ordered = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const best = ordered[0];
  if (!best || best[1] <= 0) {
    return undefined;
  }
  return best[0] as AdvancedAgentModeId;
}

export function detectSteering(text: string): SteeringDetection {
  const normalized = normalizeText(text);
  const directives: SteeringDirective[] = [];
  const matchedKeywords = new Set<string>();

  for (const [directive, keywords] of Object.entries(DIRECTIVE_KEYWORDS) as [
    SteeringDirective,
    readonly string[],
  ][]) {
    for (const keyword of keywords) {
      if (containsKeyword(normalized, keyword)) {
        matchedKeywords.add(keyword);
        if (!directives.includes(directive)) {
          directives.push(directive);
        }
      }
    }
  }

  const scores = scoreModes(normalized, directives);
  return {
    directives,
    matchedKeywords: [...matchedKeywords].sort(),
    recommendedMode: pickMode(scores),
  };
}

export function formatDirectiveMessage(directive: SteeringDirective): string {
  if (directive === "search") {
    return "[search-mode] MAXIMIZE SEARCH EFFORT: parallel explore + librarian + grep/ast-grep.";
  }
  if (directive === "analyze") {
    return "[analyze-mode] Gather context first: explore/librarian + targeted tools, then synthesize.";
  }
  return "[ultrawork-mode] Maximum execution intensity: parallelism, strict verification, complete-to-done behavior.";
}
