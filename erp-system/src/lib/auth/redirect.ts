/**
 * Accepts only same-site relative paths, to prevent open redirects
 * through a crafted ?callbackUrl=https://evil.example.
 */
export function safeRedirectPath(value: unknown, fallback = "/") {
  if (typeof value !== "string" || value.length === 0) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback;
  }
  if (value.startsWith("/login")) return fallback;
  return value;
}
