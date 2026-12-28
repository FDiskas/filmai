import {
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
import { Attribution } from "./attribution.tsx";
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
              "flex flex-col items-center gap-1 rounded-md px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground md:flex-row md:text-sm",
              isActive && "text-primary hover:text-primary",
            )}
          >
            <Icon className="size-5 md:hidden" aria-hidden />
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
        className="bg-secondary pl-9"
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

export const AppShell = ({ children }: { readonly children: ReactNode }) => {
  const [location] = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location]);

  return (
    <div className="flex min-h-dvh flex-col pb-20 md:pb-0">
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
          <Link
            href="/"
            className="font-display text-2xl font-extrabold tracking-tight text-primary"
          >
            filmai
          </Link>
          <Navigation className="hidden items-center md:flex" />
          <div className="flex flex-1 justify-end">
            <SearchForm />
          </div>
          <Link
            href="/settings"
            aria-label="Settings"
            className="rounded-md p-2 text-muted-foreground hover:text-foreground"
          >
            <SettingsIcon className="size-5" aria-hidden />
          </Link>
        </div>
      </header>
      <CatalogNotice />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>
      <Attribution />
      <Navigation className="fixed inset-x-0 bottom-0 z-40 flex justify-around border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden" />
    </div>
  );
};
