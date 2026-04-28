import { extractFileInfo, isNoise, isRealError, normalizeError } from "../utils.js";

// This parser handles Node.js test errors
export function nodeParser(lines, seen) {
  const results = [];

  let currentTest = "";

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    // Skip noisy lines
    if (isNoise(line)) continue;

    // Skip fake "code snippet" lines like: 122
    if (/^\d+\s+\|/.test(line)) continue;
    if (line.includes("|") && !line.includes("Error") && !line.includes("Exception")) continue;

    // Detect test name from FAIL line
    if (line.startsWith("FAIL:")) {
      currentTest = line.replace("FAIL:", "").trim();
      continue;
    }

    // Detect error lines
    if (isRealError(line)) {
      let error = line.replace("Error:", "").trim();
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

      // skip duplicate without file
      if (file === "Not available" && seen.has(normalizedError)) {
        continue;
      }

      // Only add if not already seen
      if (!seen.has(normalizedError)) {
        seen.add(normalizedError);

        results.push({
          test: currentTest || "Node",
          error,
          file: lineNo ? `${file} (line ${lineNo})` : file,
        });
      }
      else {
        // If duplicate and no file → skip
        if (file === "Not available") {
          continue;
        }
      }
    }
  }

  return results;
}