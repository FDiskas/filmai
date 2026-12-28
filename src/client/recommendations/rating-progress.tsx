import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { MIN_LIKED_FILMS } from "./ranking.ts";

/** Leads a new user to the number of liked films that the recommendations need. */
export const RatingProgress = ({ likedCount }: { readonly likedCount: number }) => {
  const missingCount = MIN_LIKED_FILMS - likedCount;
  if (missingCount <= 0) return null;
  return (
    <section className="max-w-2xl space-y-3 rounded-lg border bg-card p-4">
      <div className="space-y-2">
        <h2 className="text-lg font-semibold">
          {likedCount} of {MIN_LIKED_FILMS} liked films
        </h2>
        <progress
          value={likedCount}
          max={MIN_LIKED_FILMS}
          aria-label="Liked films"
          className="h-2 w-full appearance-none overflow-hidden rounded-full bg-secondary [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-secondary [&::-webkit-progress-value]:bg-primary"
        />
        <p className="text-sm text-muted-foreground">
          Like {missingCount}
          {likedCount > 0 && " more"} {missingCount === 1 ? "film" : "films"} to get
          recommendations that fully match your taste. Tap the thumb up on a film below, or find
          other films that you know.
        </p>
      </div>
      <Button asChild>
        <Link href="/">{likedCount === 0 ? "Start rating films" : "Rate more films"}</Link>
      </Button>
    </section>
  );
};
