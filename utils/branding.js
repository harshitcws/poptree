export const APP_NAME = "PopTree";

// Presentation only: never rewrite stored data, URLs, emails, or API identifiers.
export function brandText(value) {
  if (typeof value !== "string") return value;
  return value.replace(
    /https?:\/\/[^\s<>"']+|\b[^\s<>"']+@[^\s<>"']+|\bPopWood(?:\.ai)?\b/gi,
    (match, offset, text) => {
      if (!/^PopWood(?:\.ai)?$/i.test(match)) return match;
      const before = text[offset - 1] || "";
      const after = text[offset + match.length] || "";
      if (/[\w/.-]/.test(before) || /[\w/-]/.test(after)) return match;
      if (after === "." && /\w/.test(text[offset + match.length + 1] || "")) return match;
      return APP_NAME;
    }
  );
}

export function brandDisplayFields(value) {
  if (!value || typeof value !== "object") return value;
  const result = { ...value };
  for (const key of ["title", "body", "description"]) {
    if (typeof result[key] === "string") result[key] = brandText(result[key]);
  }
  return result;
}
