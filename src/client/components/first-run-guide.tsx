import { useState } from "react";
import { ChevronRightIcon, XIcon } from "lucide-react";
import { Link } from "wouter";
import { APP_NAME } from "@/lib/app-name";
import { getRegionName } from "@/lib/region-name";
import { usePersonalMarks } from "@/marks/personal-marks";
import { useRegion } from "@/profile/profile";
import { MIN_LIKED_FILMS } from "@/recommendations/ranking";
import { Button } from "./ui/button.tsx";

const DISMISSED_KEY = "first-run-guide-dismissed";

const Step = ({
  number,
  href,
  children,
}: {
  readonly number: number;
  readonly href: string;
  readonly children: React.ReactNode;
}) => (
  <li className="min-w-0 md:flex-1">
    <Link
      href={href}
      className="flex min-h-11 items-center gap-3 rounded-md px-2 text-sm transition-colors hover:bg-accent"
    >
      <span
        aria-hidden
        className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground"
      >
        {number}
      </span>
      <span className="min-w-0 flex-1">{children}</span>
      <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
    </Link>
  </li>
);

/** Shown until the user marks a film or closes it. */
export const FirstRunGuide = () => {
  const [isDismissed, setIsDismissed] = useState(
    () => localStorage.getItem(DISMISSED_KEY) !== null,
  );
  const hasMarks = usePersonalMarks().length > 0;
  const regionName = getRegionName(useRegion());
  if (isDismissed || hasMarks) return null;

  const dismiss = (): void => {
    localStorage.setItem(DISMISSED_KEY, "true");
    setIsDismissed(true);
  };

  return (
    <section
      aria-labelledby="first-run-title"
      className="relative rounded-lg border bg-card p-2"
    >
      <h2 id="first-run-title" className="flex min-h-9 items-center px-2 pr-11 font-semibold">
        Welcome to {APP_NAME}
      </h2>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Close the introduction"
        onClick={dismiss}
        className="absolute top-0.5 right-0.5"
      >
        <XIcon aria-hidden />
      </Button>
      <ol className="md:flex md:gap-2">
        <Step number={1} href="/settings">
          Check your country: {regionName}
        </Step>
        <Step number={2} href="/classics">
          Like {MIN_LIKED_FILMS} films that you know
        </Step>
        <Step number={3} href="/for-you">
          See what we pick for you
        </Step>
      </ol>
    </section>
  );
};
