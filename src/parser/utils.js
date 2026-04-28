// Utility helpers for parsing

// regex to find file + line number inside logs
// example - src/test/testUtils.ts:5:48
export const fileRegex = /([a-zA-Z0-9_\/.-]+\.(js|ts|tsx|jsx|py)):(\d+)/;

// Detect meaningful error lines (strict filter)
export function isRealError(line) {
  return /Error:|AssertionError|Exception|Cannot find module|is not defined/i.test(line);
}

// Convert raw text into structured file info
// example: input -> at src/utils/testUtils.ts:5:48 , output -> { file: "testUtils.ts", line: "5" }
export function extractFileInfo(text) {
  const match = text.match(fileRegex);
  if (!match) return null;

  return {
    file: match[1].split("/").pop(),
    line: match[3],
  };
}

// Remove useless log lines that don't help identify the errors
export function isNoise(line) {
  return (
    line.includes("Test Files") ||
    line.includes("Tests ") ||
    line.includes("Duration") ||
    line.includes("Failure screenshot") ||
    line.includes(".png") ||
    line.includes("<div") ||
    line.includes("<body") ||
    line.includes("⎯⎯⎯")
  );
}

// Standardize errors so duplicates can be removed
export function normalizeError(error) {
  return error
    // Remove prefixes
    .replace(/^Error:\s*/i, "")
    .replace(/^AssertionError:\s*/i, "")
    .replace(/^TestingLibraryElementError:\s*/i, "")
    .replace(/^TestingLibraryElement\s*/i, "")

    // Normalize assertion wording
    .replace(/^Assertion\s*/i, "")

    // Normalize Testing Library messages
    .replace(/Unable to find an element with the text:/i, "")

    // Remove extra spaces
    .replace(/\s+/g, " ")

    .trim()
    .toLowerCase();
}