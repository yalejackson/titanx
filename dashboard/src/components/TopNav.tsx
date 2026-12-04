import { CASES_HREF, exploreHref, HOME_HREF, LEADERBOARD_HREF, type Route } from "../lib/route";

/** The bar across the top of every page, with the page tabs. */
export function TopNav({ route, lastModel }: { route: Route; lastModel: string }) {
  const tabs = [
    { label: "Home", href: HOME_HREF, active: route.page === "home" },
    { label: "Explore", href: exploreHref(lastModel), active: route.page === "explore" },
    { label: "Leaderboard", href: LEADERBOARD_HREF, active: route.page === "leaderboard" },
    { label: "Cases", href: CASES_HREF, active: route.page === "cases" },
  ];
  return (
    <header className="topnav">
      <a className="brand" href={HOME_HREF}>
        TITANX
      </a>
      <nav aria-label="Pages">
        <ul>
          {tabs.map((t) => (
            <li key={t.label}>
              <a href={t.href} className={t.active ? "is-active" : undefined} aria-current={t.active ? "page" : undefined}>
                {t.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
