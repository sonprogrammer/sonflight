export function isPublicPath(pathname: string): boolean {
  return pathname === "/login" || pathname.startsWith("/auth/") || pathname.startsWith("/s/") || pathname.startsWith("/_next/") || pathname === "/favicon.ico";
}
