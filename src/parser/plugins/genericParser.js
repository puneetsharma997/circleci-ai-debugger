import { extractFileInfo, isNoise, isRealError, normalizeError } from "../utils.js";

// Generic parser that works for any unknown log format
export function genericParser(lines, seen) {
  const results = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    // skip noisy lines
    if (isNoise(line)) continue;

    // only process real errors
    if (!isRealError(line)) continue;

    let error = line;
    let file = "Not available";
    let lineNo = "";

    // Look ahead for file reference (stack trace)
    for (let j = i; j < i + 10 && j < lines.length; j++) {
      const info = extractFileInfo(lines[j]);
      if (info) {
        file = info.file;
        lineNo = info.line;
        break;
      }
    }

    const normalizedError = normalizeError(error);

    // Only add if not already seen
    if (!seen.has(normalizedError)) {
      seen.add(normalizedError);

      results.push({
        test: "Generic",
        error,
        file: lineNo ? `${file} (line ${lineNo})` : file,
      });
    }
    else {
      if (file === "Not available") continue;
    }
  }

  return results;
}