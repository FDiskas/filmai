import type { Film, WatchLink } from "@shared/film";
import { ExternalLinkIcon } from "lucide-react";
import { getRegionName } from "@/lib/region-name";
import { useRegion } from "@/profile/profile";
import { MissingPart } from "./missing-part.tsx";

const TYPE_LABELS: Record<WatchLink["type"], string> = {
  subscription: "Stream with a subscription",
  free: "Watch for free",
  rent: "Rent",
  buy: "Buy",
};
const TYPES = Object.keys(TYPE_LABELS) as WatchLink["type"][];

const ServiceLink = ({ link }: { readonly link: WatchLink }) => (
  <a
    href={link.url}
    target="_blank"
    rel="noreferrer"
    title={
      link.source === "tmdb" ? "Opens the TMDB page with the service links" : undefined
    }
    className="inline-flex items-center gap-2 rounded-md bg-secondary py-1.5 pr-3 pl-1.5 text-sm font-medium transition-colors hover:bg-accent"
  >
    {link.logoUrl && (
      <img src={link.logoUrl} alt="" className="size-7 rounded-sm" loading="lazy" />
    )}
    {link.serviceName}
    <ExternalLinkIcon className="size-3.5 text-muted-foreground" aria-hidden />
  </a>
);

export const WatchLinks = ({ film }: { readonly film: Film }) => {
  const regionName = getRegionName(useRegion());
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold">Where to watch in {regionName}</h2>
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
            <div key={type} className="space-y-2">
              <h3 className="font-sans text-sm text-muted-foreground">
                {TYPE_LABELS[type]}
              </h3>
              <div className="flex flex-wrap gap-2">
                {links.map((link) => (
                  <ServiceLink key={`${link.serviceId}-${link.url}`} link={link} />
                ))}
              </div>
            </div>
          )
        );
      })}
    </section>
  );
};
