# BoulderLog

Projekto tikslas – suteikti laipiojimo entuziastams patikima vietą, kurioje būtų kaupiama
informacija apie laipiojimo centrų trasas ir kiekvieno laipiotojo asmeninius pasiekimus.

Laipiojimo salių trasos yra laikinos – jos nuimamos ir perstatomos kas kelias savaites.
BoulderLog sujungia dvi dalis: trasų sąrašą kiekvienoje salėje ir laipiotojo įveiktų trasų
dienoraštį (bandymų skaičius, stilius, asmeninis sudėtingumo vertinimas, pastabos).

## Live

| Part | URL |
|---|---|
| Web app | <https://boulderlog-web.redmeadow-02d4c2e0.polandcentral.azurecontainerapps.io> |
| API | <https://boulderlog-api.redmeadow-02d4c2e0.polandcentral.azurecontainerapps.io/api/gyms> |

Both apps scale to zero when idle, so the first request after a pause takes 10–20 seconds.
Log in with any of the [seed users](#seed-users). Deployment is described in [Deployment](#deployment).

## Domain model

```
Gym (1) ──< Route (1) ──< Ascent
```

`User` is deliberately outside the hierarchy: it is referenced by `Route.setterId`
(who set the route) and `Ascent.userId` (who climbed it).

## Stack

| Layer | Choice |
|---|---|
| API | ASP.NET Core 8 Web API (controllers) |
| ORM | Entity Framework Core 8, code-first migrations |
| Database | PostgreSQL 16 (Docker Compose) |
| Auth | JWT bearer access tokens (HMAC-SHA256) + rotating refresh tokens, BCrypt password hashes |
| Frontend | React 18 + TypeScript (Vite), React Router, TanStack Query, plain CSS (CSS Modules + custom properties), lucide-react icons |
| Hosting | Azure Container Apps (API and nginx-served frontend) + Azure Database for PostgreSQL Flexible Server; images built by GitHub Actions and stored in GitHub Container Registry |

## Running it

```bash
cp BoulderLog.Api/appsettings.Development.example.json BoulderLog.Api/appsettings.Development.json
# then set Jwt:Key in that file to any random string of at least 32 characters
docker compose up -d                                  # PostgreSQL on localhost:5432
dotnet tool install --global dotnet-ef --version 8.0.10   # once, if you do not have it
dotnet ef database update --project BoulderLog.Api    # creates the schema and seeds it
dotnet run --project BoulderLog.Api
```

The API listens on <http://localhost:5243>, Swagger UI on <http://localhost:5243/swagger>.
HTTPS redirection is off so the collection and curl work over plain HTTP.

`Jwt:Key` signs the access tokens. `appsettings.Development.json` is git-ignored, so the key is never committed.
In production set it through the `Jwt__Key` environment variable. The API refuses to start without a key,
or with one shorter than 32 bytes.

`Frontend:Origin` is the only browser origin allowed by CORS (dev: `http://localhost:5173`, the Vite dev server).
In production set it through the `Frontend__Origin` environment variable to the deployed frontend URL.

`dotnet ef database update` seeds 5 gyms, 12 routes, 12 ascents and 5 users. To start over:

```bash
docker compose down -v && docker compose up -d && dotnet ef database update --project BoulderLog.Api
```

### Seed users

Every password is the username followed by `Pass123!`.

| Username | Password | Role |
|---|---|---|
| `marius.j` | `marius.jPass123!` | Setter |
| `egle.p` | `egle.pPass123!` | Climber |
| `tomas.u` | `tomas.uPass123!` | Climber |
| `ruta.s` | `ruta.sPass123!` | Setter |
| `dovydas.k` | `dovydas.kPass123!` | Admin |

## Authentication

| Method | Path | Body | Result |
|---|---|---|---|
| POST | `/api/auth/register` | `username`, `email`, `fullName`, `password` | 201. Always creates a `Climber`; a `role` field in the body is ignored. Usernames are stored lower-case and login ignores case; a taken username (in any case) → 409 |
| POST | `/api/auth/login` | `username`, `password` | 200 with `accessToken` + `refreshToken`. Wrong credentials → 401 (same message for an unknown user and a wrong password) |
| POST | `/api/auth/refresh` | `refreshToken` | 200 with a new pair; the used refresh token is revoked (rotation). Unknown, expired or revoked → 401 |
| POST | `/api/auth/logout` | — (needs the access token) | 204; revokes all of the caller's refresh tokens |

- **Access token**: a JWT, valid for 15 minutes, signed with HMAC-SHA256. Its claims are `sub` (user id),
  `unique_name` (username) and `role`. Send it as `Authorization: Bearer <token>`. In Swagger, use the **Authorize** button.
- **Refresh token**: 32 random bytes, valid for 7 days, single-use. The database keeps only its SHA-256 hash
  (table `refresh_tokens`).
- Created in one place, `BoulderLog.Api/Auth/TokenService.cs` (`CreateAccessToken`), and validated in `Program.cs`
  (`AddJwtBearer`).

### Who may do what

| Endpoint | Allowed |
|---|---|
| `GET` gyms, routes, ascents (list and single) | anyone, no token |
| `POST` / `PUT` / `DELETE` gym | Admin |
| `POST` route | Setter, Admin |
| `PUT` / `DELETE` route | Admin, or the setter who set it. A setter cannot delete a route other climbers have logged (409); strip it with `isActive: false` instead |
| `POST` ascent | any signed-in user |
| `PUT` / `DELETE` ascent | Admin, or the climber who logged it |
| `GET /api/users/{id}/profile` | any signed-in user |

A route's `setterId` and an ascent's `userId` are **taken from the token's `sub` claim**, never from the request
body. A climber therefore cannot log an ascent in someone else's name, and a setter cannot hand a route to another
setter. An admin can edit anyone's resource, but anything an admin creates is recorded as the admin's.

## Endpoints

15 CRUD/LIST methods over the three domain objects, plus one composite resource.

| Method | Path |
|---|---|
| GET POST | `/api/gyms` |
| GET PUT DELETE | `/api/gyms/{id}` |
| GET POST | `/api/gyms/{gymId}/routes` |
| GET PUT DELETE | `/api/gyms/{gymId}/routes/{id}` |
| GET POST | `/api/gyms/{gymId}/routes/{routeId}/ascents` |
| GET PUT DELETE | `/api/gyms/{gymId}/routes/{routeId}/ascents/{id}` |
| GET | `/api/users/{id}/profile` |

- **Pagination** on every list: `?page=1&pageSize=20` (pageSize max 100), returned as an
  envelope with `items`, `totalItems`, `totalPages` and first/prev/next/last links.
- **Filtering**: gyms by `city`, `name`; routes by `grade`, `minGrade`, `maxGrade`, `sector`,
  `holdColour`, `isActive`; ascents by `style`, `userId`, `from`, `to`.
- **Hypermedia**: every resource carries `links` to itself, its parent and its children.
- **Composite**: `/api/users/{id}/profile` combines User + Ascent + Route + Gym into one
  resource (ascent statistics, grade distribution, latest sends with route and gym names).
- Nested paths are validated end to end: a route requested under the wrong gym is a 404.

Grades are the V-scale as integers, 0–12 (`"grade": 6` means V6).
Ascent styles are `flash`, `top`, `zone`.

### Status codes

| Code | When |
|---|---|
| 200 | successful GET and PUT |
| 201 | POST, with a `Location` header |
| 204 | DELETE |
| 400 | malformed JSON, missing or out-of-range fields, bad query parameters |
| 401 | no token, a malformed or expired token, a bad signature; wrong login credentials; unusable refresh token |
| 403 | valid token, but the wrong role, or not the owner of the route / ascent |
| 404 | the resource, or any parent in its path, does not exist |
| 409 | two routes with the same name in one gym; a username that is already taken; a setter deleting a route other climbers have logged |
| 422 | valid payload that breaks a domain rule (flash with several attempts, ascent before the route was set, stripped before set) |

Errors are returned as RFC 7807 problem details.

## Testing

```bash
newman run postman/BoulderLog.postman_collection.json -e postman/BoulderLog.postman_environment.json
```

Or import both files into Postman, select the **BoulderLog Local** environment and press
Run. The collection covers all 20 endpoints, the error cases and the authorization rules — 68
requests, 270 assertions, about 6 seconds:

- **0. Auth** logs in as the admin, a setter and a climber, and stores `adminToken`, `setterToken` and
  `climberToken`. Later requests use those tokens. It then registers a new climber and takes that account through
  login → refresh → reuse of the rotated token (401) → logout → refresh after logout (401).
  `accessToken` and `refreshToken` are captured into the environment.
- **6. Authorization** shows: 401 without a token, with a malformed token and with an expired token; 403 for a climber
  creating a gym or a route; 403 for editing or deleting someone else's route or ascent; 200 for the owner and for
  an admin; and that `setterId` / `userId` in a request body are ignored; 409 when a setter tries to delete a route other climbers have logged.

The run creates a gym, a route and ascents and deletes them again. The only thing left behind is the
climber account each run registers, because the API has no user-delete endpoint.

## Frontend

`BoulderLog.Web/` is a React 18 + TypeScript single-page app (Vite). It uses every endpoint of the API.

### Running it

Start the API first (see [Running it](#running-it)), then:

```bash
cd BoulderLog.Web
npm install
npm run dev      # http://localhost:5173
npm run build    # type-checks (tsc) and builds into dist/
```

| Variable | Where | Value in development |
|---|---|---|
| `VITE_API_BASE_URL` | `BoulderLog.Web/.env.development` | `http://localhost:5243` (the API) |
| `Frontend:Origin` (`Frontend__Origin` as an env var) | `BoulderLog.Api/appsettings.Development.json` | `http://localhost:5173` (the only origin CORS allows) |

For production builds, `VITE_API_BASE_URL` comes from `BoulderLog.Web/.env.production` (the deployed API URL).
Vite bakes it into the bundle at build time, so it is a committed file rather than a server setting. See
[Deployment](#deployment).

**Why React:** UI built from small components, a very large ecosystem, and TanStack Query for caching server data.
Alternatives: Vue, Angular, Svelte.

### Structure

```
BoulderLog.Web/
  index.html               the Google Fonts <link> (the only place the font is loaded)
  public/fallback/         wall-1..3.svg: gym image fallbacks (our own SVG illustrations)
  src/
    main.tsx               app start: React Query client, AuthProvider, router
    App.tsx                page frame (header / main / footer) and the list of pages (URLs)
    api/client.ts          the one fetch wrapper: Bearer header, 401 -> refresh once -> retry
    api/endpoints.ts       one function per API endpoint
    api/types.ts           TypeScript copies of the API DTOs
    auth/AuthContext.tsx   the one React context: signed-in user and what they may do
    auth/tokenStore.ts     where the tokens are kept
    auth/jwt.ts            reads sub / role / unique_name from the access token
    components/            Header, Footer, Modal, ConfirmModal, Field, toasts, HoldIcon, GradeTape, forms/…
    pages/                 GymsPage, GymDetailPage, RouteDetailModal, ProfilePage, Login/Register, NotFound
    styles/                tokens.css, breakpoints.css, animations.css, global.css
```

Where state lives: data from the API is in the **React Query cache** (keys like `['routes', gymId, filters]`).
The signed-in user is in **AuthContext** (derived from the access token). List filters and the open route are in the
**URL** (`?city=`, `?minGrade=`, `?route=`), so they survive a reload. Form inputs are local `useState`.

### Where is what

| Graded item | File |
|---|---|
| Custom font (Instrument Sans + JetBrains Mono) | `index.html` (`<link>` + `preconnect`), applied via `--font-sans` / `--font-mono` in `src/styles/tokens.css` |
| Colour palette (WCAG AA ratios noted) | `src/styles/tokens.css` |
| Spacing scale (multiples of 4px) | `src/styles/tokens.css` (`--space-1` … `--space-16`) |
| The 768px breakpoint | `src/styles/breakpoints.css`: the one `@media (max-width: 768px)` block with every layout switch |
| Responsive menu (hamburger, `aria-expanded`, `aria-controls`, Escape) | `src/components/Header.tsx`, layout in `breakpoints.css` |
| Header / content / footer styled differently | `components/Header.module.css`, `styles/global.css` (content links and `.btn`), `components/Footer.module.css` |
| Animations and transitions (skeleton, spinner, modal open/close, menu, toasts, hover), `prefers-reduced-motion` | `src/styles/animations.css` |
| Loading states | `components/States.tsx` (`Skeleton`, `Spinner`) |
| Vector icons | `lucide-react` (one SVG icon set, 18px, stroke 1.5): menu, buttons, empty states |
| Images scale, never overflow | `styles/global.css` (`img { max-width: 100%; height: auto }`) |
| Image fallback (`onError`) | `components/GymImage.tsx` + `public/fallback/wall-*.svg` |
| Modals (focus trap, Escape, backdrop click, focus return) | `components/Modal.tsx` (native `<dialog>`); delete confirmation in `ConfirmModal.tsx` |
| Modal with meaningful information | `pages/RouteDetailModal.tsx` (a route, its facts and its ascents with a style filter) |
| Forms: text, textarea, select, date, radio, number, checkbox, range | `components/forms/GymForm.tsx`, `RouteForm.tsx`, `AscentForm.tsx` |
| Same field layout, labels, inline errors, API errors per field | `components/Field.tsx`, `components/forms/formUtils.ts` (`readApiError`) |
| Success / failure feedback (no `alert`) | `components/toast.ts` + `ToastHost.tsx` |
| Token storage (access token in memory, refresh token in `localStorage`, XSS trade-off) | `src/auth/tokenStore.ts` |
| Silent refresh (one shared refresh for concurrent 401s) | `src/api/client.ts` (`refreshTokens`, `apiFetch`) |
| Show/hide actions by role and owner | `src/auth/AuthContext.tsx` (`canManageGyms`, `canCreateRoute`, `canEditRoute`, `canEditAscent`) |
| Accessibility: landmarks, focus ring, skip link | `App.tsx` (`header`/`main`/`footer`), `styles/global.css` (`:focus-visible`, `.skip-link`) |

## Deployment

Everything runs on Azure, subscription *Azure for Students*, resource group `boulderlog-rg`, region
**Poland Central**.

| Part | Azure resource | Image / source | Port |
|---|---|---|---|
| Frontend | Container App `boulderlog-web` | `ghcr.io/negative-s/boulderlog-web` (React build served by nginx) | 80 |
| API | Container App `boulderlog-api` | `ghcr.io/negative-s/boulderlog-api` (ASP.NET Core 8) | 8080 |
| Database | Azure Database for PostgreSQL Flexible Server `boulderlog-db-benbul1` | PostgreSQL 16, Burstable B1ms, 32 GiB | 5432 |

Both container apps share the Container Apps environment `boulderlog-env` (Consumption plan, logs not saved).
HTTPS is terminated by Container Apps ingress; plain HTTP is redirected.

### How a change reaches production

1. A push to `main` that touches `BoulderLog.Api/**` runs `.github/workflows/api-image.yml`; one that touches
   `BoulderLog.Web/**` runs `.github/workflows/web-image.yml`.
2. The workflow builds the folder's `Dockerfile` and pushes the image to GitHub Container Registry with two tags:
   `latest` and the commit SHA. The packages are public, so Azure pulls them without credentials.
3. Azure keeps running the previous image until a new revision is created: in the container app,
   **App → Containers → Save as a new revision** (or restart the active revision under **Revisions and replicas**).

### Docker images

- `BoulderLog.Api/Dockerfile`: builds with the .NET 8 SDK image, runs on the ASP.NET Core 8 runtime image as the
  non-root `app` user, listens on 8080.
- `BoulderLog.Web/Dockerfile`: `npm ci` and `npm run build` on Node 22, then nginx serves `dist/`.
  `BoulderLog.Web/nginx.conf` sends every path that is not a real file to `index.html`, so React Router URLs such
  as `/gyms/3` survive a reload, and caches the hashed files under `/assets/` for a year.

Build and run either one locally:

```bash
docker build -t boulderlog-api BoulderLog.Api
docker run --rm -p 8080:8080 -e ConnectionStrings__BoulderLog="<connection string>" -e Jwt__Key="<random key>" boulderlog-api

docker build -t boulderlog-web BoulderLog.Web
docker run --rm -p 8081:80 boulderlog-web
```

### Configuration of `boulderlog-api`

| Environment variable | Source | Value |
|---|---|---|
| `ConnectionStrings__BoulderLog` | secret `db-connection` | `Host=boulderlog-db-benbul1.postgres.database.azure.com;Database=boulderlog;Username=…;Password=…;Ssl Mode=Require` |
| `Jwt__Key` | secret `jwt-key` | a random production key, different from any development key |
| `Frontend__Origin` | plain value | `https://boulderlog-web.redmeadow-02d4c2e0.polandcentral.azurecontainerapps.io` (no trailing slash) |

Secrets live in the container app (**Security → Secrets**), never in the repository or the image.
The health probes (liveness, readiness, startup) check TCP port 8080, the port the API listens on.

`boulderlog-web` needs no environment variables: the API address is already in the bundle.

### Database

The API does not migrate on startup. The schema and seed data are applied from a developer machine whose IP is in
the server's firewall rules:

```bash
dotnet ef database update --project BoulderLog.Api --connection "<connection string>"
```

The firewall also allows Azure services, which is how the API reaches the database.

### Why Container Apps

The student subscription allows only five regions (Poland Central, Germany West Central, Switzerland North,
Italy North, Belgium Central). In them it has no quota for App Service plans (F1 and B1 both 0), the free VM sizes
are unavailable, and Static Web Apps cannot be created because it supports none of those regions. Container Apps
is available in Poland Central, has a monthly free allowance, and scales to zero when idle.
