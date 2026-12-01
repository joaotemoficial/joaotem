import type { Route } from "../+types/root";

const SHARED_PATTERNS = new Set([
  "/",
  "negocios",
  "promocoes",
  "negocio/:handle",
  "categoria/:slug",
  "bairro/:citySlug/:slug",
  "planos",
  "termos",
]);

const PERSONAL_COOKIE = /(?:^|;\s*)(?:sb-[^=;]+-auth-token(?:\.\d+)?|jt_cart)=/;

const PERSONAL_REQUEST_HEADER = "x-jt-personal";

export const cdnCacheMiddleware: Route.MiddlewareFunction = async (
  { request, pattern },
  next,
) => {
  const response = await next();
  if (response.headers.has("Cache-Control")) return response;

  const shared =
    request.method === "GET" &&
    response.status === 200 &&
    SHARED_PATTERNS.has(pattern) &&
    !request.headers.has(PERSONAL_REQUEST_HEADER) &&
    !PERSONAL_COOKIE.test(request.headers.get("Cookie") ?? "") &&
    !response.headers.has("Set-Cookie");

  response.headers.set(
    "Cache-Control",
    shared
      ? "public, max-age=0, s-maxage=60, stale-while-revalidate=300"
      : "private, no-store",
  );
  response.headers.append("Vary", PERSONAL_REQUEST_HEADER);
  return response;
};
