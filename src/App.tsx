import { QueryClientProvider } from "@tanstack/react-query";
import { Suspense, lazy, useState } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import AppShell from "./components/layout/AppShell";
import { createAppQueryClient } from "./data/query-client";
import { ErrorBoundary } from "./components/states/ErrorBoundary";
import { LoadingState } from "./components/states/States";

const HomePage = lazy(() => import("./pages/HomePage"));
const ExplorePage = lazy(() => import("./pages/ExplorePage"));
const CrisesPage = lazy(() => import("./pages/CrisesPage"));
const CrisisProfilePage = lazy(
  () => import("./pages/crisis-profile/CrisisProfilePage")
);
const OrganizationsPage = lazy(() => import("./pages/OrganizationsPage"));
const OrganizationProfilePage = lazy(
  () => import("./pages/organizations/OrganizationProfilePage")
);
const NeedsPage = lazy(() => import("./pages/NeedsPage"));
const OpportunitiesPage = lazy(() => import("./pages/OpportunitiesPage"));
const OpportunityDetailPage = lazy(
  () => import("./pages/opportunities/OpportunityDetailPage")
);
const DonatePage = lazy(() => import("./pages/donate/DonatePage"));
const ImpactPage = lazy(() => import("./pages/ImpactPage"));
const StoriesPage = lazy(() => import("./pages/StoriesPage"));
const StoryDetailPage = lazy(() => import("./pages/stories/StoryDetailPage"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
const MethodologyPage = lazy(() => import("./pages/MethodologyPage"));
const SourcesPage = lazy(() => import("./pages/SourcesPage"));
const SearchPage = lazy(() => import("./pages/SearchPage"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));

function RoutedContent() {
  const location = useLocation();
  return (
    // Reset error state when navigating to a different route.
    <ErrorBoundary key={location.pathname}>
      <Suspense fallback={<LoadingState label="Loading page" />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/crises" element={<CrisesPage />} />
          <Route path="/crises/:slug" element={<CrisisProfilePage />} />
          <Route path="/organizations" element={<OrganizationsPage />} />
          <Route
            path="/organizations/:slug"
            element={<OrganizationProfilePage />}
          />
          <Route path="/needs" element={<NeedsPage />} />
          <Route path="/opportunities" element={<OpportunitiesPage />} />
          <Route
            path="/opportunities/:slug"
            element={<OpportunityDetailPage />}
          />
          <Route path="/donate" element={<DonatePage />} />
          <Route path="/impact" element={<ImpactPage />} />
          <Route path="/stories" element={<StoriesPage />} />
          <Route path="/stories/:slug" element={<StoryDetailPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/methodology" element={<MethodologyPage />} />
          <Route path="/sources" element={<SourcesPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}

export default function App() {
  const [queryClient] = useState(createAppQueryClient);
  return (
    <QueryClientProvider client={queryClient}>
      <AppShell>
        <RoutedContent />
      </AppShell>
    </QueryClientProvider>
  );
}
