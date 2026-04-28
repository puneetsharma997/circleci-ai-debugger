import { jestParser } from "./plugins/jestParser.js";
import { nodeParser } from "./plugins/nodeParser.js";
import { pythonParser } from "./plugins/pythonParser.js";
import { eslintParser } from "./plugins/eslintParser.js";
import { genericParser } from "./plugins/genericParser.js";
import axios from "axios";
import { blockParser } from "./blockParser.js";
import { normalizeError } from "./utils.js";

// =========================
// CORE PARSER ENGINE
// =========================
export function extractErrorLines(logText) {
  const lines = logText.split("\n");
  const seen = new Set();

  // block parser (structure-aware)
  // Groups multi-line errors (stack traces) into a single unit
  const blockResults = blockParser(logText);

  // Specific parsers for known frameworks/languages (Jest, Node.js, Python, ESLint)
  const pluginResults = [
    ...jestParser(lines, seen),
    ...nodeParser(lines, seen),
    ...pythonParser(lines, seen),
    ...eslintParser(lines, seen),
  ];

  // Generic fallback
  // Handles unknown formats or errors missed by plugin parsers
  const genericResults = genericParser(lines, seen);

  // merge everything
  const allResults = [ ...pluginResults, ...genericResults,
    ...blockResults.map(e => ({
      test: "Block",
      error: e.error,
      file: e.file,
    })),
  ];

  // Map to store BEST version of each unique error
  const bestMap = new Map();

  for (const e of allResults) {
    // Skip fake "code snippet" lines like: 122 | something
    if (/^\d+\s+\|/.test(e.error)) continue

    // Normalize error for deduplication
    const key = normalizeError(e.error);

    // If not present, then add
    if (!bestMap.has(key)) {
      bestMap.set(key, e);
      continue;
    }

    // If already present, then compare and keep better one
    const existing = bestMap.get(key);

    // Prefer entry which has proper file over "Not available"
    if (existing.file === "Not available" && e.file !== "Not available") {
      bestMap.set(key, e);
    }
  }

  // FINAL RESULT -> take only best entries
  const final = Array.from(bestMap.values());

  // Format output
  return final
    .map(
      (e, i) => `
Error ${i + 1}:
${e.error}

File:
${e.file}
`
    )
    .join("\n");
}

// =========================
// FETCH ARTIFACT LOG FROM ARTIFACT URL
// =========================
async function fetchArtifactLog(url) {
  try {
    const response = await axios.get(url);
    return response.data; // plain text
  }
  catch (error) {
    console.error("Error fetching artifact log:", error.message);
    return "";
  }
}

// =========================
// EXTRACT USEFUL LOGS
// =========================
export async function extractUsefulLogs(artifacts, rawOverride = null) {
  if (!artifacts || artifacts.length === 0) {
    return "No artifacts found.";
  }

  // Find output.log (or fallback to first artifact)
  const logArtifact =
    artifacts.find(a => a.path.endsWith("output.log")) ||
    artifacts.find(a => a.path.includes("output")) ||
    artifacts[0];

  const rawLogs = rawOverride ? rawOverride : await fetchArtifactLog(logArtifact.url);

  const cleanedLogs = extractErrorLines(rawLogs);

  return cleanedLogs || rawLogs;
}

// =========================
// SELECT IMPORTANT ERRORS  (LIMIT TO 15)
// =========================
export function selectImportantErrors(parsedLog) {
  const blocks = parsedLog.split("Error ").slice(1);
  const selected = [];
  const seen = new Set();

  for (const block of blocks) {
    const normalized = block.toLowerCase();

    // remove duplicates (same error repeated)
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    selected.push("Error " + block);

    // limit to 15 errors (using 40 for testing)
    if (selected.length >= 40) break;
  }

  return {
    importantLogs: selected.join("\n"),
    totalErrors: blocks.length,
    shownErrors: selected.length,
  };
}

// =========================
// FORMAT EXTRACTED LOGS FOR SLACK MSG
// =========================
export function formatForSlack(aiText) {
  if (!aiText) return "";

  return aiText
    // Bold section headers
    .replace(/Error (\d+):/g, '*Error $1:*')
    .replace(/Root Cause:/g, '*Root Cause:*')
    .replace(/File:/g, '*File:*')
    .replace(/Fix:/g, '*Fix:*')
    .replace(/Severity:/g, '*Severity:*')

    // Merge next line into same line
    .replace(/\*Root Cause:\*\n+/g, '*Root Cause:* ')
    .replace(/\*File:\*\n+/g, '*File:* ')
    .replace(/\*Fix:\*\n+/g, '*Fix:* ')
    .replace(/\*Severity:\*\n+/g, '*Severity:* ')

    // Clean extra spaces
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}