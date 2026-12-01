/**
 * Parser Markdown ligero, tipado y 100% libre de `{@html}` (XSS-safe)
 * para estilizar respuestas del Copiloto Académico IA (Gemini).
 *
 * Soporta: títulos (#..####), párrafos, listas con viñetas y numeradas,
 * tablas GFM, citas/callouts (>), bloques de código (```), separadores (---),
 * y formato inline (**negrita**, *cursiva*, `código`, [enlaces](https://...)).
 */

export type InlineToken =
  | { type: "text"; value: string }
  | { type: "bold"; value: string }
  | { type: "italic"; value: string }
  | { type: "code"; value: string }
  | { type: "math"; value: string }
  | { type: "link"; label: string; href: string };

export type MarkdownBlock =
  | { type: "heading"; level: 1 | 2 | 3 | 4; tokens: InlineToken[] }
  | { type: "paragraph"; tokens: InlineToken[] }
  | { type: "list"; ordered: boolean; items: InlineToken[][] }
  | { type: "table"; headers: InlineToken[][]; rows: InlineToken[][][] }
  | { type: "blockquote"; tone: "info" | "warning" | "success"; lines: InlineToken[][] }
  | { type: "code"; language: string; content: string }
  | { type: "math"; content: string }
  | { type: "hr" };

const LATEX_SYMBOLS: ReadonlyArray<[RegExp, string]> = [
  [/\\%/g, "%"],
  [/\\\$/g, "$"],
  [/\\(?:leq|le)\b/g, "≤"],
  [/\\(?:geq|ge)\b/g, "≥"],
  [/\\(?:neq|ne)\b/g, "≠"],
  [/\\approx\b/g, "≈"],
  [/\\equiv\b/g, "≡"],
  [/\\times\b/g, "×"],
  [/\\cdot\b/g, "·"],
  [/\\pm\b/g, "±"],
  [/\\div\b/g, "÷"],
  [/\\infty\b/g, "∞"],
  [/\\Rightarrow\b/g, "⇒"],
  [/\\(?:rightarrow|to)\b/g, "→"],
  [/\\leftarrow\b/g, "←"],
  [/\\leftrightarrow\b/g, "↔"],
  [/\\alpha\b/g, "α"],
  [/\\beta\b/g, "β"],
  [/\\gamma\b/g, "γ"],
  [/\\delta\b/g, "δ"],
  [/\\Delta\b/g, "Δ"],
  [/\\theta\b/g, "θ"],
  [/\\lambda\b/g, "λ"],
  [/\\mu\b/g, "μ"],
  [/\\pi\b/g, "π"],
  [/\\sigma\b/g, "σ"],
  [/\\Sigma\b/g, "Σ"],
  [/\\omega\b/g, "ω"],
  [/\\Omega\b/g, "Ω"],
  [/\\phi\b/g, "φ"],
  [/\\(max|min|sin|cos|tan|log|ln|lim|exp)\b/g, "$1"],
  [/\\left\s*([([{|<])/g, "$1"],
  [/\\right\s*([)\]}|>])/g, "$1"],
  [/\\(?:quad|qquad|,|;|:|\s)/g, " "],
];

const SUPERSCRIPT_MAP: Record<string, string> = {
  "0": "⁰",
  "1": "¹",
  "2": "²",
  "3": "³",
  "4": "⁴",
  "5": "⁵",
  "6": "⁶",
  "7": "⁷",
  "8": "⁸",
  "9": "⁹",
  "+": "⁺",
  "-": "⁻",
  n: "ⁿ",
};

/**
 * Convierte expresiones LaTeX comunes emitidas por LLMs (ej. `60\% \le C < 71\%`,
 * `\max(F, 0.30 \cdot F + 0.70 \cdot P)`, `\frac{a}{b}`) a tipografía matemática Unicode limpia.
 */
export function formatLatexToUnicode(raw: string): string {
  let out = raw.trim();

  // Desenvolver \text{...}, \mathrm{...}, \mathbf{...}, \textbf{...}
  out = out.replace(/\\(?:text|mathrm|mathbf|textbf|mathit|operatorname)\{([^{}]*)\}/g, "$1");

  // Convertir \frac{a}{b} (incluye 1 nivel anidado básico)
  for (let pass = 0; pass < 3; pass++) {
    out = out.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, (_m, num: string, den: string) => {
      const n = num.trim();
      const d = den.trim();
      const nWrap = n.includes(" ") || n.includes("+") || n.includes("-") ? `(${n})` : n;
      const dWrap = d.includes(" ") || d.includes("+") || d.includes("-") ? `(${d})` : d;
      return `${nWrap} / ${dWrap}`;
    });
  }

  // Convertir \sqrt{x}
  out = out.replace(/\\sqrt\{([^{}]+)\}/g, (_m, inner: string) => {
    const t = inner.trim();
    return t.length === 1 ? `√${t}` : `√(${t})`;
  });

  // Símbolos y operadores LaTeX
  for (const [pattern, replacement] of LATEX_SYMBOLS) {
    out = out.replace(pattern, replacement);
  }

  // Superíndices simples (^2, ^{2}, ^{-1})
  out = out.replace(/\^\{([0-9+\-n]+)\}/g, (_m, exp: string) =>
    exp
      .split("")
      .map((ch) => SUPERSCRIPT_MAP[ch] ?? ch)
      .join(""),
  );
  out = out.replace(/\^([0-9n])\b/g, (_m, ch: string) => SUPERSCRIPT_MAP[ch] ?? `^${ch}`);

  // Subíndices simples (_{1} -> _1 o limpio)
  out = out.replace(/_\{([^{}]+)\}/g, "$1");

  // Eliminar llaves de agrupación sobrantes
  out = out.replace(/[{}]/g, "");

  return out.replace(/\s+/g, " ").trim();
}

const INLINE_REGEX =
  /(`[^`\n]+`|\\\(.+?\\\)|\$(?!\s)[^$\n]+?(?<!\s)\$|\*\*[^*\n]+?\*\*|__[^_\n]+?__|\[[^\]\n]+\]\(https?:\/\/[^\s)]+\)|\*[^*\n]+?\*|_[^_\n]+?_)/g;

export function parseInlineTokens(text: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(INLINE_REGEX)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      tokens.push({ type: "text", value: text.slice(lastIndex, idx) });
    }

    const raw = match[0];
    if (raw.startsWith("`") && raw.endsWith("`")) {
      tokens.push({ type: "code", value: raw.slice(1, -1) });
    } else if (raw.startsWith("\\(") && raw.endsWith("\\)")) {
      tokens.push({ type: "math", value: formatLatexToUnicode(raw.slice(2, -2)) });
    } else if (raw.startsWith("$") && raw.endsWith("$") && raw.length > 2) {
      tokens.push({ type: "math", value: formatLatexToUnicode(raw.slice(1, -1)) });
    } else if (
      (raw.startsWith("**") && raw.endsWith("**")) ||
      (raw.startsWith("__") && raw.endsWith("__"))
    ) {
      tokens.push({ type: "bold", value: raw.slice(2, -2) });
    } else if (
      (raw.startsWith("*") && raw.endsWith("*")) ||
      (raw.startsWith("_") && raw.endsWith("_"))
    ) {
      tokens.push({ type: "italic", value: raw.slice(1, -1) });
    } else if (raw.startsWith("[")) {
      const linkMatch = raw.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
      if (linkMatch) {
        tokens.push({ type: "link", label: linkMatch[1], href: linkMatch[2] });
      } else {
        tokens.push({ type: "text", value: raw });
      }
    } else {
      tokens.push({ type: "text", value: raw });
    }

    lastIndex = idx + raw.length;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: "text", value: text.slice(lastIndex) });
  }

  return tokens.length > 0 ? tokens : [{ type: "text", value: text }];
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes("|")) return false;
  const cleaned = trimmed.replace(/^\|/, "").replace(/\|$/, "");
  const cells = cleaned.split("|").map((c) => c.trim());
  return cells.length >= 2 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

function splitTableRow(line: string): string[] {
  const cleaned = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return cleaned.split("|").map((cell) => cell.trim());
}

function detectCalloutTone(rawLines: string[]): "info" | "warning" | "success" {
  const joined = rawLines.join(" ").toLowerCase();
  if (
    joined.includes("⚠️") ||
    joined.includes("alerta") ||
    joined.includes("riesgo") ||
    joined.includes("atención") ||
    joined.includes("cuidado") ||
    joined.includes("reprob")
  ) {
    return "warning";
  }
  if (
    joined.includes("✅") ||
    joined.includes("exoner") ||
    joined.includes("aprob") ||
    joined.includes("excelente")
  ) {
    return "success";
  }
  return "info";
}

export function parseMarkdownBlocks(markdown: string): MarkdownBlock[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // 1. Fenced code block (```lang ... ```)
    if (trimmed.startsWith("```")) {
      const language = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++; // skip closing ```
      blocks.push({
        type: "code",
        language,
        content: codeLines.join("\n"),
      });
      continue;
    }

    // 1b. Display math block ($$...$$ or \[...\])
    if (trimmed.startsWith("$$") || trimmed.startsWith("\\[")) {
      const isBracket = trimmed.startsWith("\\[");
      const endToken = isBracket ? "\\]" : "$$";
      const startLen = 2;
      if (trimmed.length > 4 && trimmed.endsWith(endToken)) {
        blocks.push({
          type: "math",
          content: formatLatexToUnicode(trimmed.slice(startLen, -endToken.length)),
        });
        i++;
        continue;
      }
      const mathLines: string[] = [];
      const firstRest = trimmed.slice(startLen).trim();
      if (firstRest) mathLines.push(firstRest);
      i++;
      while (i < lines.length && !lines[i].trim().endsWith(endToken)) {
        mathLines.push(lines[i].trim());
        i++;
      }
      if (i < lines.length) {
        const lastPart = lines[i].trim().slice(0, -endToken.length).trim();
        if (lastPart) mathLines.push(lastPart);
        i++;
      }
      blocks.push({
        type: "math",
        content: formatLatexToUnicode(mathLines.join(" ")),
      });
      continue;
    }

    // 2. Horizontal rule (---, ***, ___)
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ type: "hr" });
      i++;
      continue;
    }

    // 3. Heading (# .. ####)
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length as 1 | 2 | 3 | 4;
      blocks.push({
        type: "heading",
        level,
        tokens: parseInlineTokens(headingMatch[2].trim()),
      });
      i++;
      continue;
    }

    // 4. Table (header row + separator row)
    if (trimmed.includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headerCells = splitTableRow(trimmed);
      i += 2;
      const bodyRows: InlineToken[][][] = [];
      while (i < lines.length) {
        const rowTrimmed = lines[i].trim();
        if (!rowTrimmed || !rowTrimmed.includes("|")) break;
        const cells = splitTableRow(rowTrimmed);
        // Normalize column count to match header
        const normalized = headerCells.map((_, colIdx) =>
          parseInlineTokens(cells[colIdx] ?? ""),
        );
        bodyRows.push(normalized);
        i++;
      }
      blocks.push({
        type: "table",
        headers: headerCells.map((h) => parseInlineTokens(h)),
        rows: bodyRows,
      });
      continue;
    }

    // 5. Blockquote (> ...)
    if (trimmed.startsWith(">")) {
      const quoteRaw: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteRaw.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      const nonEmpty = quoteRaw.filter((l) => l.length > 0);
      if (nonEmpty.length > 0) {
        blocks.push({
          type: "blockquote",
          tone: detectCalloutTone(nonEmpty),
          lines: nonEmpty.map((l) => parseInlineTokens(l)),
        });
      }
      continue;
    }

    // 6. Unordered list (-, *, •)
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: InlineToken[][] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        const itemText = lines[i].trim().replace(/^[-*•]\s+/, "");
        items.push(parseInlineTokens(itemText));
        i++;
      }
      blocks.push({ type: "list", ordered: false, items });
      continue;
    }

    // 7. Ordered list (1. ..., 2) ...)
    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items: InlineToken[][] = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        const itemText = lines[i].trim().replace(/^\d+[.)]\s+/, "");
        items.push(parseInlineTokens(itemText));
        i++;
      }
      blocks.push({ type: "list", ordered: true, items });
      continue;
    }

    // 8. Paragraph (collect contiguous plain lines until blank or next block)
    const paraLines: string[] = [trimmed];
    i++;
    while (i < lines.length) {
      const nextTrimmed = lines[i].trim();
      if (
        !nextTrimmed ||
        nextTrimmed.startsWith("```") ||
        nextTrimmed.startsWith("$$") ||
        nextTrimmed.startsWith("\\[") ||
        /^#{1,4}\s+/.test(nextTrimmed) ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(nextTrimmed) ||
        nextTrimmed.startsWith(">") ||
        /^[-*•]\s+/.test(nextTrimmed) ||
        /^\d+[.)]\s+/.test(nextTrimmed) ||
        (nextTrimmed.includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
      ) {
        break;
      }
      paraLines.push(nextTrimmed);
      i++;
    }
    blocks.push({
      type: "paragraph",
      tokens: parseInlineTokens(paraLines.join(" ")),
    });
  }

  return blocks;
}
