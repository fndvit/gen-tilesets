/**
 * Runs for every page, in the build and in the dev server: puts the site's base path in front
 * of the links the page's content was written with. `base-links.ts` has the reasoning and the
 * function; this is only the hook.
 */
import { defineMiddleware } from "astro:middleware";
import { rebaseHtml } from "./base-links.ts";

// `BASE_URL` ends with a slash or not depending on `trailingSlash`; the function wants neither.
const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export const onRequest = defineMiddleware(async (_context, next) => {
  const response = await next();
  if (!(response.headers.get("content-type") ?? "").includes("text/html")) return response;
  const html = await response.text();
  return new Response(rebaseHtml(BASE, html), { status: response.status, headers: response.headers });
});
