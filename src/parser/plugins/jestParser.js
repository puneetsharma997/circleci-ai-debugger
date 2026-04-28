import { extractFileInfo, isNoise, normalizeError } from "../utils.js";

// This parser handles Jest test errors
export function jestParser(lines, seen) {
  const results = [];

  let currentTest = "";
  let currentError = "";

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    // Skip noisy lines
    if (isNoise(line)) continue;

    // Skip fake "code snippet" lines like: 122
    if (/^\d+\s+\|/.test(line)) continue;
    if (line.includes("|") && !line.includes("Error") && !line.includes("Exception")) continue;

    // Detect test name from FAIL line
    if (line.startsWith("FAIL") && line.includes(">")) {
      currentTest = line.split(">").pop().trim();
      continue;
    }

    // Detect error message
    if (
      line.includes("Error") ||
      line.includes("timed out") ||
      line.includes("TestingLibraryElementError")
    ) {
      currentError = line.replace("Error:", "").trim();
      continue;
    }

    // Detect stack trace lines
    if (line.startsWith("❯") || line.includes("at ")) {
      const info = extractFileInfo(line);

      // Only proceed if both error + file found
      if (info && currentError) {
        const normalizedError = normalizeError(currentError);

        if (!seen.has(normalizedError)) {
          seen.add(normalizedError);

          results.push({
            test: currentTest || "Jest Test",
            error: currentError,
            file: `${info.file} (line ${info.line})`,
          });
        }
        else {
          if (!info.file) continue;
        }

        // Reset error after pushing
        currentError = "";
      }
    }
  }

  return results;
}