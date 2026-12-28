import { Suspense } from "react";
import { Toaster } from "sonner";
import { Route, Switch } from "wouter";
import { AppShell } from "@/components/app-shell";
import { ErrorBoundary } from "@/components/error-boundary";
import { DatabaseNotice } from "@/components/database-notice";
import { EmptyState, FilmGridSkeleton } from "@/components/page-states";
import { evoluApp, EvoluAppProvider } from "@/evolu/app";
import { FamilyProvider } from "@/family/family-context";
import { CatalogPage } from "@/pages/catalog-page";
import { FamilyPage } from "@/pages/family-page";
import { FilmPage } from "@/pages/film-page";
import { ListsPage } from "@/pages/lists-page";
import { RecommendationsPage } from "@/pages/recommendations-page";
import { SearchPage } from "@/pages/search-page";
import { SettingsPage } from "@/pages/settings-page";
import { NoProfile } from "@/profile/no-profile";

const Pages = () => (
  <Switch>
    <Route path="/">
      <CatalogPage key="main" section="main" />
    </Route>
    <Route path="/classics">
      <CatalogPage key="old" section="old" />
    </Route>
    <Route path="/film/:id">
      {({ id }) => <FilmPage key={id} id={Number(id)} />}
    </Route>
    <Route path="/for-you" component={RecommendationsPage} />
    <Route path="/lists" component={ListsPage} />
    <Route path="/search" component={SearchPage} />
    <Route path="/family" component={FamilyPage} />
    <Route path="/settings" component={SettingsPage} />
    <Route>
      <EmptyState title="Page not found">
        This address does not match any page in Filmai.
      </EmptyState>
    </Route>
  </Switch>
);

export const App = () => (
  <>
    <DatabaseNotice />
    <ErrorBoundary>
      <Suspense fallback={<FilmGridSkeleton />}>
        <EvoluAppProvider value={evoluApp} withoutAppOwner={<NoProfile />}>
          <FamilyProvider>
            <AppShell>
              <ErrorBoundary>
                <Suspense fallback={<FilmGridSkeleton />}>
                  <Pages />
                </Suspense>
              </ErrorBoundary>
            </AppShell>
          </FamilyProvider>
        </EvoluAppProvider>
      </Suspense>
    </ErrorBoundary>
    <Toaster theme="dark" position="top-center" richColors />
  </>
);
