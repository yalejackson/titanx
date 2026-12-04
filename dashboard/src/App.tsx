import { useEffect, useState } from "react";
import { TopNav } from "./components/TopNav";
import { ExplorePage, MODELS_AZ } from "./pages/ExplorePage";
import { LeaderboardPage } from "./pages/LeaderboardPage";
import { CasesPage } from "./pages/CasesPage";
import { HomePage } from "./pages/HomePage";
import { exploreHref, useRoute } from "./lib/route";

export default function App() {
  const route = useRoute();
  // The model shown on Explore; kept when visiting the leaderboard and back.
  const [lastModel, setLastModel] = useState(() =>
    route.page === "explore" && route.slug ? route.slug : MODELS_AZ[0].slug,
  );

  useEffect(() => {
    if (route.page === "explore" && route.slug) setLastModel(route.slug);
  }, [route]);

  const selectModel = (slug: string) => {
    setLastModel(slug);
    // Replace, not push: clicking through models shouldn't fill the back button.
    history.replaceState(null, "", exploreHref(slug));
  };

  return (
    <>
      <TopNav route={route} lastModel={lastModel} />
      {route.page === "home" ? (
        <HomePage lastModel={lastModel} />
      ) : route.page === "leaderboard" ? (
        <LeaderboardPage />
      ) : route.page === "cases" ? (
        <CasesPage />
      ) : (
        <ExplorePage slug={lastModel} onSelect={selectModel} />
      )}
    </>
  );
}
