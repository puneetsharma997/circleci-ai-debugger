import { extractFileInfo, normalizeError, isNoise } from "./utils.js";

// Block-based parser: processes logs in chunks instead of line-by-line
export function blockParser(logText) {
  const lines = logText.split("\n");

  const results = [];
  const seen = new Set();

  let i = 0;

  while (i < lines.length) {
    let line = lines[i].trim();

    // Skip noisy lines
    if (isNoise(line)) {
      i++;
      continue;
    }

    // Detect start of an error block
    const isErrorStart =
      line.includes("Error") ||
      line.includes("Exception") ||
      line.includes("AssertionError") ||
      line.includes("Cannot find module") ||
      line.includes("is not defined") ||
      line.includes("TestingLibraryElement");

    if (!isErrorStart) {
      i++;
      continue;
    }

    // Start capturing block
    let block = [];
    let j = i;

    // Capture next 10–15 lines (typical stack trace range)
    while (j < i + 15 && j < lines.length) {
      const l = lines[j].trim();

      // Stop early if another major separator appears
      if (j !== i && l.startsWith("FAIL")) break;

      block.push(l);
      j++;
    }

    // Extract error message (first meaningful line)
    let error = block[0];

    // Try to find file info inside block
    let file = "Not available";
    let lineNo = "";

    for (const bLine of block) {
      const info = extractFileInfo(bLine);
      if (info) {
        file = info.file;
        lineNo = info.line;
        break;
      }
    }

    const normalizedError = normalizeError(error);

    // Deduplication logic
    if (!seen.has(normalizedError)) {
      seen.add(normalizedError);

      results.push({
        error,
        file: lineNo ? `${file} (line ${lineNo})` : file,
      });
    }

    // Move pointer forward
    i = j;
  }

  return results;
}