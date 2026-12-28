import type { Film, Price, WatchLink } from "@shared/film";
import { ExternalLinkIcon, PlayIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getRegionName } from "@/lib/region-name";
import { useRegion } from "@/profile/profile";
import { MissingPart } from "./missing-part.tsx";

const TYPE_LABELS: Record<WatchLink["type"], string> = {
  subscription: "Stream with a subscription",
  free: "Watch for free",
  rent: "Rent",
  buy: "Buy",
};
/** From the cheapest to the most expensive way to watch. */
const TYPES = ["subscription", "free", "rent", "buy"] as const satisfies WatchLink["type"][];

const isPaidOffer = ({ type }: WatchLink): boolean => type === "rent" || type === "buy";

const ACTION_LABELS: Record<WatchLink["type"], string> = {
  subscription: "Watch on",
  free: "Watch free on",
  rent: "Rent on",
  buy: "Buy on",
};

export const getStreamingServiceNames = (film: Film): string[] => [
  ...new Set(
    film.watchLinks
      .filter((link) => !isPaidOffer(link))
      .map(({ serviceName }) => serviceName),
  ),
];

/** The cheapest way to watch that opens the film in the service itself. */
const findDirectLink = (film: Film): WatchLink | undefined => {
  const directLinks = film.watchLinks.filter(({ source }) => source === "watchmode");
  return TYPES.flatMap((type) => directLinks.filter((link) => link.type === type))[0];
};

export const WatchNowButton = ({ film }: { readonly film: Film }) => {
  const link = findDirectLink(film);
  if (!link) return null;
  return (
    <Button asChild size="lg" className="w-full sm:w-auto">
      <a href={link.url} target="_blank" rel="noreferrer">
        <PlayIcon className="fill-current" aria-hidden />
        <span className="truncate">
          {ACTION_LABELS[link.type]} {link.serviceName}
        </span>
      </a>
    </Button>
  );
};

const formatPrice = ({ amount, currency }: Price): string =>
  currency === null
    ? `${amount.toFixed(2)} in local currency`
    : amount.toLocaleString("en", { style: "currency", currency });

const OfferPrice = ({ link }: { readonly link: WatchLink }) => {
  if (!isPaidOffer(link)) return null;
  return link.price ? (
    <span className="font-semibold tabular-nums">from {formatPrice(link.price)}</span>
  ) : (
    <span className="text-muted-foreground">Price not listed</span>
  );
};

/** A TMDB link opens the TMDB page of the film, so the row must not promise the service. */
const getLinkLabel = ({ source, serviceName }: WatchLink): string =>
  source === "watchmode" ? `Open ${serviceName}` : "Details on TMDB";

const ServiceRow = ({ link }: { readonly link: WatchLink }) => (
  <li>
    <a
      href={link.url}
      target="_blank"
      rel="noreferrer"
      className="flex min-h-12 items-center gap-3 rounded-md bg-secondary px-2.5 py-1.5 text-sm transition-colors hover:bg-accent"
    >
      {link.logoUrl && (
        <img
          src={link.logoUrl}
          alt=""
          width={32}
          height={32}
          className="size-8 rounded-sm object-contain"
          loading="lazy"
        />
      )}
      <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3">
        <span className="font-medium">{link.serviceName}</span>
        <OfferPrice link={link} />
      </span>
      <span className="inline-flex max-w-1/2 shrink-0 items-center gap-1.5 text-right text-xs text-muted-foreground">
        {getLinkLabel(link)}
        <ExternalLinkIcon className="size-3.5 shrink-0" aria-hidden />
      </span>
    </a>
  </li>
);

export const WatchLinks = ({ film }: { readonly film: Film }) => {
  const regionName = getRegionName(useRegion());
  const hasTmdbLinks = film.watchLinks.some(({ source }) => source === "tmdb");
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">Where to watch in {regionName}</h2>
      {film.watchLinks.length === 0 && (
        <div className="space-y-1">
          {film.isAvailabilityKnown && (
            <p>No service in {regionName} has this film right now.</p>
          )}
          <MissingPart filmId={film.id} part="watchLinks" />
        </div>
      )}
      {TYPES.map((type) => {
        const links = film.watchLinks.filter((link) => link.type === type);
        return (
          links.length > 0 && (
            <div key={type} className="space-y-1.5">
              <h3 className="font-sans text-sm text-muted-foreground">
                {TYPE_LABELS[type]}
              </h3>
              <ul className="space-y-1.5">
                {links.map((link) => (
                  <ServiceRow key={`${link.serviceId}-${link.url}`} link={link} />
                ))}
              </ul>
            </div>
          )
        );
      })}
      {hasTmdbLinks && (
        <p className="text-xs text-muted-foreground">
          For some services we have no direct link. Those rows open the TMDB page of this
          film, which links to the service.
        </p>
      )}
    </section>
  );
};
