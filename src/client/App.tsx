import { Suspense } from "react";
import { Toaster } from "sonner";
import { Route, Switch } from "wouter";
import { AppShell } from "@/components/app-shell";
import { ErrorBoundary } from "@/components/error-boundary";
import { DatabaseNotice } from "@/components/database-notice";
import { PageSkeleton, StartupSkeleton } from "@/components/page-skeleton";
import { EmptyState } from "@/components/page-states";
import { StartupFinished } from "@/components/startup-finished";
import { evoluApp, EvoluAppProvider } from "@/evolu/app";
import { APP_NAME } from "@/lib/app-name";
import { FamilyProvider } from "@/family/family-context";
import { PersonalMarksProvider } from "@/marks/personal-marks";
import { CatalogPage } from "@/pages/catalog-page";
import { FamilyPage } from "@/pages/family-page";
import { FilmPage } from "@/pages/film-page";
import { ListsPage } from "@/pages/lists-page";
import { RecommendationsPage } from "@/pages/recommendations-page";
import { SearchPage } from "@/pages/search-page";
import { SettingsPage } from "@/pages/settings-page";
import { TermsPage } from "@/pages/terms-page";
import { NoProfile } from "@/profile/no-profile";

/** The default button of a message is too small for a finger. */
const TOAST_OPTIONS = { actionButtonStyle: { height: 44, minWidth: 64, justifyContent: "center" } };

const NoProfilePage = () => (
  <>
    <NoProfile />
    <StartupFinished />
  </>
);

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
    <Route path="/terms" component={TermsPage} />
    <Route>
      <EmptyState title="Page not found">
        This address does not match any page in {APP_NAME}.
      </EmptyState>
    </Route>
  </Switch>
);

export const App = () => (
  <>
    <DatabaseNotice />
    <ErrorBoundary>
      <Suspense fallback={<StartupSkeleton />}>
        <EvoluAppProvider value={evoluApp} withoutAppOwner={<NoProfilePage />}>
          <FamilyProvider>
            <AppShell>
              <ErrorBoundary>
                <Suspense fallback={<PageSkeleton />}>
                  <PersonalMarksProvider>
                    <Pages />
                    <StartupFinished />
                  </PersonalMarksProvider>
                </Suspense>
              </ErrorBoundary>
            </AppShell>
          </FamilyProvider>
        </EvoluAppProvider>
      </Suspense>
    </ErrorBoundary>
    <Toaster theme="dark" position="top-center" richColors toastOptions={TOAST_OPTIONS} />
  </>
);
