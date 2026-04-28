import { extractFileInfo, isNoise, normalizeError } from "../utils.js";

// This parser handles Python errors
export function pythonParser(lines, seen) {
  const results = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    // Skip noisy lines
    if (isNoise(line)) continue;

    // Skip fake "code snippet" lines like: 122
    if (/^\d+\s+\|/.test(line)) continue;
    if (line.includes("|") && !line.includes("Error") && !line.includes("Exception")) continue;

    // Detect Python traceback start
    if (line.includes("Traceback")) {
      let error = "Python Exception";
      let file = "Not available";
      let lineNo = "";

      // Look ahead next few lines to find file reference
      for (let j = i; j < i + 15 && j < lines.length; j++) {
        const l = lines[j];

        // Extract file info from lines like file.py:10
        if (/\.py:\d+/.test(l)) {
          const info = extractFileInfo(l);
          if (info) {
            file = info.file;
            lineNo = info.line;
          }
        }

        // Extract actual error message
        if (/Error|Exception/.test(l)) {
          error = l.trim();
        }
      }

      const normalizedError = normalizeError(error);

      // Only add if not already seen
      if (!seen.has(normalizedError)) {
        seen.add(normalizedError);

        results.push({
          test: "Python",
          error,
          file: lineNo ? `${file} (line ${lineNo})` : file,
        });
      }
      else {
        if (file === "Not available") continue;
      }
    }
  }

  return results;
}