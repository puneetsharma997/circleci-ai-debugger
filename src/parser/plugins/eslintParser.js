import { isNoise, normalizeError } from "../utils.js";

// This parser handles lint errors like ESLint / Ruff
export function eslintParser(lines, seen) {
  const results = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    // Skip noisy lines
    if (isNoise(line)) continue;

    // Match lint error codes like F401, E302, etc.
    const match = line.match(/^([A-Z]{3,}\d+)/);

    if (match) {
      let file = "Not available";
      let lineNo = "";

      // Look ahead next few lines to find file reference
      for (let j = i; j < i + 5 && j < lines.length; j++) {
        const l = lines[j];

        // Match pattern like --> path/file.py:10:2
        const m = l.match(/--> (.+?):(\d+):\d+/);

        if (m) {
          const parts = m[1].split("/");
          file = parts[parts.length - 1];
          lineNo = m[2];
          break;
        }
      }

      const normalizedError = normalizeError(line);

      // Only add if not already seen
      if (!seen.has(normalizedError)) {
        seen.add(normalizedError);

        results.push({
          test: "Lint",
          error: line,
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