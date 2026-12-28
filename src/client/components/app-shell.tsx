import {
  ArrowLeftIcon,
  ClapperboardIcon,
  HistoryIcon,
  ListIcon,
  SearchIcon,
  SettingsIcon,
  SparklesIcon,
  UsersIcon,
} from "lucide-react";
import { type ReactNode, type SubmitEvent, useEffect } from "react";
import { Link, useLocation, useSearchParams } from "wouter";
import { cn } from "cn";
import { useCatalogStatus } from "@/films/catalog";
import { APP_NAME } from "@/lib/app-name";
import { isFilmPath } from "@/lib/film-path";
import { Button } from "./ui/button.tsx";
import { Attribution } from "./attribution.tsx";
import { OfflineNotice } from "./offline-notice.tsx";
import { Input } from "./ui/input.tsx";

const NAVIGATION = [
  { path: "/", label: "Films", icon: ClapperboardIcon },
  { path: "/classics", label: "Classics", icon: HistoryIcon },
  { path: "/for-you", label: "For you", icon: SparklesIcon },
  { path: "/lists", label: "My lists", icon: ListIcon },
  { path: "/family", label: "Family", icon: UsersIcon },
] as const;

const Navigation = ({ className }: { readonly className: string }) => {
  const [location] = useLocation();
  return (
    <nav aria-label="Main" className={className}>
      {NAVIGATION.map(({ path, label, icon: Icon }) => {
        const isActive = location === path;
        return (
          <Link
            key={path}
            href={path}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "group flex min-h-14 min-w-11 flex-1 flex-col items-center justify-center gap-0.5 rounded-md text-xs font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground md:min-h-11 md:flex-none md:px-3 md:text-sm",
              isActive && "text-primary hover:text-primary",
            )}
          >
            <span
              className={cn(
                "grid h-7 w-12 place-items-center rounded-full transition-colors group-active:bg-accent md:hidden",
                isActive && "bg-primary/15",
              )}
            >
              <Icon className="size-5" aria-hidden />
            </span>
            {label}
          </Link>
        );
      })}
    </nav>
  );
};

const SearchForm = () => {
  const [, navigate] = useLocation();
  const [params] = useSearchParams();
  const query = params.get("q") ?? "";

  const search = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = String(new FormData(event.currentTarget).get("q")).trim();
    if (text !== "") navigate(`/search?q=${encodeURIComponent(text)}`);
  };

  return (
    <form role="search" onSubmit={search} className="relative min-w-0 flex-1 md:max-w-72">
      <SearchIcon
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        key={query}
        name="q"
        type="search"
        defaultValue={query}
        aria-label="Search films by title"
        placeholder="Search by title"
        className="rounded-full border-transparent bg-secondary pl-9"
      />
    </form>
  );
};

const CatalogNotice = () => {
  const { data: status } = useCatalogStatus();
  if (!status) return null;
  const messages = [
    status.missingApiKeys.length > 0 &&
      `The server has no ${status.missingApiKeys.join(" and ")}. Add it to the .env file and restart the server.`,
    status.isImportRunning && "New films are being added right now.",
    status.lastImportError && `The last film update failed: ${status.lastImportError}`,
  ].filter((message) => typeof message === "string" && message !== "");
  if (messages.length === 0) return null;
  return (
    <div role="status" className="border-b bg-secondary px-4 py-2 text-center text-sm">
      {messages.map((message) => (
        <p key={String(message)}>{message}</p>
      ))}
    </div>
  );
};

/** An installed app has no back button of the browser. */
const BackButton = () => {
  const [location, navigate] = useLocation();
  if (!isFilmPath(location)) return null;
  const goBack = (): void => {
    if (history.length > 1) history.back();
    else navigate("/");
  };
  return (
    <Button variant="ghost" size="icon" aria-label="Back" onClick={goBack} className="-ml-3">
      <ArrowLeftIcon className="size-5" aria-hidden />
    </Button>
  );
};

/** A new page starts at the top. The back button keeps the position, which the browser restores. */
const useScrollToTopOnNavigation = (): void => {
  useEffect(() => {
    const scrollToTop = (): void => window.scrollTo(0, 0);
    // The router sends this event for new pages, but not for the back button or a changed filter.
    window.addEventListener("pushState", scrollToTop);
    return () => window.removeEventListener("pushState", scrollToTop);
  }, []);
};

export const AppShell = ({ children }: { readonly children: ReactNode }) => {
  useScrollToTopOnNavigation();
  return (
    <div className="flex min-h-dvh flex-col pb-[calc(3.5rem+env(safe-area-inset-bottom))] md:pb-0">
      <header className="sticky top-0 z-40 bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 px-4 sm:gap-3 sm:px-6">
          <BackButton />
          <Link
            href="/"
            className="flex min-h-11 items-center font-display text-xl font-extrabold tracking-tight whitespace-nowrap text-primary sm:text-2xl"
          >
            {APP_NAME}
          </Link>
          <Navigation className="hidden items-center md:flex" />
          <div className="flex flex-1 justify-end">
            <SearchForm />
          </div>
          <Link
            href="/settings"
            aria-label="Settings"
            className="-mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
          >
            <SettingsIcon className="size-5" aria-hidden />
          </Link>
        </div>
      </header>
      <OfflineNotice />
      <CatalogNotice />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-4 sm:px-6">
        {children}
      </main>
      <Attribution />
      <Navigation className="fixed inset-x-0 bottom-0 z-40 flex border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden" />
    </div>
  );
};
