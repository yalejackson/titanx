// Tiny hash router. Pages and links:
//   #/ (or no hash)          the home page
//   #/explore/<model-slug>   the wheel for one model
//   #/leaderboard            the leaderboard
//   #/cases                  what each case is, and every model's score on it
// Older links of the form #<model-slug> still open the wheel.
import { useEffect, useState } from "react";
import { data } from "../data/dataset";

export type Route =
  | { page: "home" }
  | { page: "explore"; slug: string | null }
  | { page: "leaderboard" }
  | { page: "cases" };

const isModel = (slug: string) => data.models.some((m) => m.slug === slug);

export function parseHash(hash: string): Route {
  const h = decodeURIComponent(hash.replace(/^#/, ""));
  if (h === "/leaderboard") return { page: "leaderboard" };
  if (h === "/cases") return { page: "cases" };
  const m = h.match(/^\/explore(?:\/(.+))?$/);
  if (m) return { page: "explore", slug: m[1] && isModel(m[1]) ? m[1] : null };
  if (isModel(h)) return { page: "explore", slug: h }; // legacy #<slug>
  return { page: "home" };
}

export const exploreHref = (slug: string) => `#/explore/${slug}`;
export const LEADERBOARD_HREF = "#/leaderboard";
export const CASES_HREF = "#/cases";
export const HOME_HREF = "#/";

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  useEffect(() => {
    const onHash = () => setRoute(parseHash(window.location.hash));
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  return route;
}
