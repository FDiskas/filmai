/** Append only: the database stores how many of these already ran. */
export const MIGRATIONS: readonly string[] = [
  `
  CREATE TABLE films (
    id INTEGER PRIMARY KEY,
    imdb_number INTEGER,
    is_catalog INTEGER NOT NULL DEFAULT 0,
    title TEXT NOT NULL,
    overview TEXT,
    release_date TEXT,
    runtime_minutes INTEGER,
    popularity REAL NOT NULL,
    genre_ids TEXT NOT NULL,
    cast_members TEXT NOT NULL,
    certificates TEXT NOT NULL,
    poster_url TEXT,
    backdrop_url TEXT,
    has_provider_data INTEGER NOT NULL,
    details_at INTEGER NOT NULL,
    trailer_youtube_id TEXT,
    trailer_checked_at INTEGER,
    gaps_checked_at INTEGER
  );
  CREATE INDEX films_by_catalog ON films (is_catalog, release_date DESC);

  CREATE TABLE imdb_ratings (
    imdb_number INTEGER PRIMARY KEY,
    rating REAL NOT NULL,
    votes INTEGER NOT NULL
  );

  CREATE TABLE tmdb_offers (
    region TEXT NOT NULL,
    film_id INTEGER NOT NULL REFERENCES films (id),
    offers TEXT NOT NULL,
    PRIMARY KEY (region, film_id)
  ) WITHOUT ROWID;
  CREATE INDEX tmdb_offers_by_film ON tmdb_offers (film_id);

  CREATE TABLE watchmode_offers (
    region TEXT NOT NULL,
    film_id INTEGER NOT NULL REFERENCES films (id),
    offers TEXT NOT NULL,
    fetched_at INTEGER NOT NULL,
    PRIMARY KEY (region, film_id)
  ) WITHOUT ROWID;
  CREATE INDEX watchmode_offers_by_film ON watchmode_offers (film_id);

  CREATE TABLE film_vectors (
    film_id INTEGER PRIMARY KEY REFERENCES films (id),
    model TEXT NOT NULL,
    text_hash TEXT NOT NULL,
    vector TEXT NOT NULL
  );

  CREATE TABLE candidates (
    film_id INTEGER PRIMARY KEY,
    imdb_number INTEGER,
    is_feature INTEGER NOT NULL,
    checked_at INTEGER NOT NULL
  );

  CREATE TABLE jobs (
    name TEXT PRIMARY KEY,
    succeeded_at INTEGER,
    failed_at INTEGER,
    error TEXT
  );

  CREATE TABLE cache_entries (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    stored_at INTEGER NOT NULL
  );

  CREATE TABLE watchmode_credits (
    month TEXT PRIMARY KEY,
    quota INTEGER NOT NULL,
    used INTEGER NOT NULL,
    scheduled_used INTEGER NOT NULL
  );
  `,
  `DROP TABLE film_vectors;`,
  `
  ALTER TABLE films ADD COLUMN watchmode_checked_at INTEGER;
  UPDATE films SET watchmode_checked_at =
    (SELECT MAX(fetched_at) FROM watchmode_offers WHERE film_id = films.id);
  `,
  // The offers of Watchmode stay until the better source replaces them. Their old prices have no
  // currency.
  `
  CREATE TABLE direct_offers (
    region TEXT NOT NULL,
    film_id INTEGER NOT NULL REFERENCES films (id),
    offers TEXT NOT NULL,
    fetched_at INTEGER NOT NULL,
    PRIMARY KEY (region, film_id)
  ) WITHOUT ROWID;
  CREATE INDEX direct_offers_by_film ON direct_offers (film_id);
  INSERT INTO direct_offers (region, film_id, offers, fetched_at)
    SELECT region, film_id,
      (SELECT json_group_array(json_object(
         'name', value ->> 'name', 'type', value ->> 'type', 'url', value ->> 'url', 'price', NULL
       )) FROM json_each(watchmode_offers.offers)),
      fetched_at
    FROM watchmode_offers;
  DROP TABLE watchmode_offers;

  ALTER TABLE films RENAME COLUMN watchmode_checked_at TO direct_offers_checked_at;
  UPDATE films SET direct_offers_checked_at = NULL;

  CREATE TABLE api_usage (
    source TEXT NOT NULL,
    month TEXT NOT NULL,
    quota INTEGER NOT NULL,
    used INTEGER NOT NULL,
    scheduled_used INTEGER NOT NULL,
    PRIMARY KEY (source, month)
  ) WITHOUT ROWID;
  INSERT INTO api_usage (source, month, quota, used, scheduled_used)
    SELECT 'watchmode', month, quota, used, scheduled_used FROM watchmode_credits;
  DROP TABLE watchmode_credits;
  `,
  `ALTER TABLE api_usage DROP COLUMN scheduled_used;`,
];
