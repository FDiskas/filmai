import type { Film, Price, WatchLink } from "@shared/film";
import { ExternalLinkIcon, PlayIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { getRegionName } from "@/lib/region-name";
import { useRegion } from "@/profile/profile";
import { MissingPart } from "./missing-part.tsx";
import {
  getServiceSearchUrl,
  getUnlistedServiceSearches,
  type ServiceSearch,
  type TitleSearch,
} from "./service-search.ts";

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

const TMDB_LABEL = "Details on TMDB";

export const getStreamingServiceNames = (film: Film): string[] => [
  ...new Set(
    film.watchLinks
      .filter((link) => !isPaidOffer(link))
      .map(({ serviceName }) => serviceName),
  ),
];

/** The cheapest way to watch that opens the film in the service itself. */
const findDirectLink = (film: Film): WatchLink | undefined => {
  const directLinks = film.watchLinks.filter(({ source }) => source === "direct");
  return TYPES.flatMap((type) => directLinks.filter((link) => link.type === type))[0];
};

const formatPrice = ({ amount, currency }: Price): string =>
  currency === null
    ? `${amount.toFixed(2)} in local currency`
    : amount.toLocaleString("en", { style: "currency", currency });

export const WatchNowButton = ({ film }: { readonly film: Film }) => {
  const link = findDirectLink(film);
  if (!link) return null;
  return (
    <Button asChild size="lg" className="w-full sm:w-auto">
      <a href={link.url} target="_blank" rel="noreferrer">
        <PlayIcon className="fill-current" aria-hidden />
        <span className="truncate">
          {ACTION_LABELS[link.type]} {link.serviceName}
          {link.price && ` from ${formatPrice(link.price)}`}
        </span>
      </a>
    </Button>
  );
};

const OfferPrice = ({
  link,
  isLoading,
}: {
  readonly link: WatchLink;
  readonly isLoading: boolean;
}) => {
  if (!isPaidOffer(link)) return null;
  if (link.price) {
    return <span className="font-semibold tabular-nums">from {formatPrice(link.price)}</span>;
  }
  return (
    <span className="text-muted-foreground">
      {isLoading ? "Loading price…" : "Price not listed"}
    </span>
  );
};

interface Destination {
  readonly url: string;
  readonly label: string;
}

/** The label says what opens, because not every offer has a link to the film in the service. */
const getDestination = (
  { source, serviceId, serviceName, url }: WatchLink,
  search: TitleSearch,
): Destination => {
  if (source === "direct") return { url, label: `Open ${serviceName}` };
  const searchUrl = getServiceSearchUrl(serviceId, search);
  return searchUrl === null
    ? { url, label: TMDB_LABEL }
    : { url: searchUrl, label: `Search ${serviceName}` };
};

const ServiceRow = ({
  name,
  logoUrl = null,
  destination,
  children,
}: {
  readonly name: string;
  readonly logoUrl?: string | null;
  readonly destination: Destination;
  readonly children?: ReactNode;
}) => (
  <li>
    <a
      href={destination.url}
      target="_blank"
      rel="noreferrer"
      className="flex min-h-12 items-center gap-3 rounded-md bg-secondary px-2.5 py-1.5 text-sm transition-colors hover:bg-accent"
    >
      {logoUrl && (
        <img
          src={logoUrl}
          alt=""
          width={32}
          height={32}
          className="size-8 rounded-sm object-contain"
          loading="lazy"
        />
      )}
      <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3">
        <span className="font-medium">{name}</span>
        {children}
      </span>
      <span className="inline-flex max-w-1/2 shrink-0 items-center gap-1.5 text-right text-xs text-muted-foreground">
        {destination.label}
        <ExternalLinkIcon className="size-3.5 shrink-0" aria-hidden />
      </span>
    </a>
  </li>
);

const ServiceGroup = ({
  title,
  children,
}: {
  readonly title: string;
  readonly children: ReactNode;
}) => (
  <div className="space-y-1.5">
    <h3 className="font-sans text-sm text-muted-foreground">{title}</h3>
    <ul className="space-y-1.5">{children}</ul>
  </div>
);

const UnlistedServices = ({ searches }: { readonly searches: readonly ServiceSearch[] }) =>
  searches.length > 0 && (
    <ServiceGroup title="Not listed, but you can check">
      {searches.map(({ id, name, url }) => (
        <ServiceRow key={id} name={name} destination={{ url, label: `Search ${name}` }} />
      ))}
    </ServiceGroup>
  );

export const WatchLinks = ({
  film,
  isLoading,
}: {
  readonly film: Film;
  /** True while the prices of the film can still arrive. */
  readonly isLoading: boolean;
}) => {
  const region = useRegion();
  const regionName = getRegionName(region);
  const offers = film.watchLinks.map((link) => ({
    link,
    destination: getDestination(link, { title: film.title, region }),
  }));
  const hasTmdbRows = offers.some(({ destination }) => destination.label === TMDB_LABEL);
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">Where to watch in {regionName}</h2>
      {offers.length === 0 && (
        <div className="space-y-1">
          {film.isAvailabilityKnown && (
            <p>No service in {regionName} has this film right now.</p>
          )}
          <MissingPart filmId={film.id} part="watchLinks" />
        </div>
      )}
      {TYPES.map((type) => {
        const typeOffers = offers.filter(({ link }) => link.type === type);
        return (
          typeOffers.length > 0 && (
            <ServiceGroup key={type} title={TYPE_LABELS[type]}>
              {typeOffers.map(({ link, destination }) => (
                <ServiceRow
                  key={link.serviceId}
                  name={link.serviceName}
                  logoUrl={link.logoUrl}
                  destination={destination}
                >
                  <OfferPrice link={link} isLoading={isLoading} />
                </ServiceRow>
              ))}
            </ServiceGroup>
          )
        );
      })}
      <UnlistedServices searches={getUnlistedServiceSearches(film, region)} />
      {hasTmdbRows && (
        <p className="text-xs text-muted-foreground">
          For some services we have no direct link. Those rows open the TMDB page of this
          film, which links to the service.
        </p>
      )}
    </section>
  );
};
