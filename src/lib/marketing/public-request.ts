import "server-only";
import { isMarketingHost } from "./host";
import { getMarketingPages } from "./content";
import { getServicePage } from "./pages";

/**
 * Keep the app's translation context on operational/auth routes, even when
 * they are reached on .com. The pathname is supplied by our middleware, never
 * by a browser-controlled header. Unknown paths retain the app configuration.
 */
export function isPublicMarketingRequest(host: string | null, pathname: string | null): boolean {
  if (!isMarketingHost(host) || !pathname) return false;

  let path: string;
  try {
    path = decodeURIComponent(pathname).replace(/\/+$/, "") || "/";
  } catch {
    return false;
  }

  if (["/", "/privacy", "/careers", "/sample-report"].includes(path)) return true;
  if (["/en", "/zh", "/articles", "/lp"].some((prefix) => path === prefix || path.startsWith(`${prefix}/`))) return true;

  // The migrated Thai pages and service registry are the source of truth for
  // top-level slugs; do not classify arbitrary single-segment app routes.
  const slug = path.slice(1);
  return path.startsWith("/") && !slug.includes("/") && Boolean(getServicePage("th", slug) || getMarketingPages().some((page) => page.slug === slug));
}
