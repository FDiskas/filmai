import type { DirectOffer, OffersByRegion } from "../films/film-record.ts";
import type { Logger } from "../logger.ts";
import { getErrorMessage } from "./errors.ts";

export type DirectOffers = OffersByRegion<readonly DirectOffer[]>;

/** Gives links that open a film in the streaming service itself. */
export interface DirectOfferSource {
  /** False without an API key. */
  readonly isConfigured: boolean;
  /** The offers of all regions that the source knows. */
  readonly getOffers: (filmId: number) => Promise<DirectOffers>;
}

export interface FallbackAnswer {
  readonly offers: DirectOffers;
  /** True when a better source failed, so that it should be asked again soon. */
  readonly isTemporary: boolean;
}

export interface FallbackSource {
  /** False when no source has an API key. */
  readonly isConfigured: boolean;
  readonly getOffers: (filmId: number) => Promise<FallbackAnswer>;
}

const hasOffers = (offers: DirectOffers): boolean =>
  Object.values(offers).some(({ length }) => length > 0);

/**
 * Asks the sources in the given order until one has offers. The next source also helps when one
 * fails or has no requests left.
 */
export const createFallbackSource = (
  sources: readonly DirectOfferSource[],
  logger: Logger,
): FallbackSource => {
  const configuredSources = sources.filter(({ isConfigured }) => isConfigured);
  return {
    isConfigured: configuredSources.length > 0,
    getOffers: async (filmId) => {
      let emptyAnswer: DirectOffers | null = null;
      const errors: unknown[] = [];
      let hasMainFailed = false;
      for (const source of configuredSources) {
        try {
          const offers = await source.getOffers(filmId);
          if (hasOffers(offers)) return { offers, isTemporary: hasMainFailed };
          emptyAnswer ??= offers;
        } catch (error) {
          logger.info(`Film ${filmId}: a link source failed: ${getErrorMessage(error)}`);
          errors.push(error);
          hasMainFailed ||= source === configuredSources[0];
        }
      }
      if (emptyAnswer === null && errors.length > 0) throw errors[0];
      return { offers: emptyAnswer ?? {}, isTemporary: hasMainFailed };
    },
  };
};
