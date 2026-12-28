# Filmai

An offline-first PWA that shows new, popular, and classic films that you can watch in your country. It recommends films from your own marks, and a family can share marks in a common workspace.

## Development

You need [Bun](https://bun.com) 1.4 and Docker Desktop.

1. `bun install`
2. Copy `.env.example` to `.env` and fill in the two API keys.
3. `bun dev`, then open <http://localhost:3000>.

`bun dev` starts the Evolu relay in Docker on port 4000, builds the client, and starts the server. It rebuilds and reloads the page after each change. Ctrl+C stops everything.

The first start imports the catalog. Films appear step by step. All server data is in `./data`; delete that folder to start over.

| Command             | Purpose                                       |
| ------------------- | --------------------------------------------- |
| `bun dev`           | Development server, client rebuild, and relay |
| `bun run build`     | Production client in `dist/client`            |
| `bun start`         | Production server (needs a build)             |
| `bun run typecheck` | Type check                                    |
| `bun run test`      | Unit tests                                    |

## Structure

| Path         | Content                                                                 |
| ------------ | ----------------------------------------------------------------------- |
| `src/shared` | Film types and the oRPC contract between client and server              |
| `src/server` | Import jobs, data sources, film cache (SQLite), and static files        |
| `src/client` | The React app. `evolu` holds the schema of the personal and family data |
| `scripts`    | Client build and development script                                     |

Marks, profiles, and family data live in the browser in Evolu, and reach other devices end-to-end encrypted through the relay. Recommendations are ranked in the browser. The server stores no personal data. It receives only film ids, search text, and the watch region in requests.

## Deployment with Dokploy

1. Create a Compose service from this repository. It uses `docker-compose.yml`.
2. Set `TMDB_API_KEY`, `WATCHMODE_API_KEY`, and `EVOLU_RELAY_URL` in the environment.
3. Add a domain for `app` on port 3000.
4. Add a second domain for `evolu-relay` on port 4000. `EVOLU_RELAY_URL` is its public address, for example `wss://relay.example.com`.

Both domains need HTTPS. Browsers allow local storage of this kind and service workers only on secure sites.

Back up the volume `evolu-relay-data`. It holds the encrypted copy of all user data.

## Data licenses

The free Watchmode plan and the IMDb datasets allow only non-commercial use. The credits in the page footer are required.
