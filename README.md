# BoulderLog

Projekto tikslas – suteikti laipiojimo entuziastams patikima vietą, kurioje būtų kaupiama
informacija apie laipiojimo centrų trasas ir kiekvieno laipiotojo asmeninius pasiekimus.

Laipiojimo salių trasos yra laikinos – jos nuimamos ir perstatomos kas kelias savaites.
BoulderLog sujungia dvi dalis: trasų sąrašą kiekvienoje salėje ir laipiotojo įveiktų trasų
dienoraštį (bandymų skaičius, stilius, asmeninis sudėtingumo vertinimas, pastabos).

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

## Running it

```bash
docker compose up -d                                  # PostgreSQL on localhost:5432
dotnet tool install --global dotnet-ef --version 8.0.10   # once, if you do not have it
dotnet ef database update --project BoulderLog.Api    # creates the schema and seeds it
dotnet run --project BoulderLog.Api
```

The API listens on <http://localhost:5243>, Swagger UI on <http://localhost:5243/swagger>.
HTTPS redirection is off so the collection and curl work over plain HTTP.

`dotnet ef database update` seeds 5 gyms, 12 routes, 12 ascents and 5 users. To start over:

```bash
docker compose down -v && docker compose up -d && dotnet ef database update --project BoulderLog.Api
```

## Authentication

| Method | Path | Body | Result |
|---|---|---|---|
| POST | `/api/auth/register` | `username`, `email`, `fullName`, `password` | 201. Always creates a `Climber`; a `role` field in the body is ignored. Taken username → 409 |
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
| `PUT` / `DELETE` route | Admin, or the setter who set it |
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
| 409 | two routes with the same name in one gym; a username that is already taken |
| 422 | valid payload that breaks a domain rule (flash with several attempts, ascent before the route was set, stripped before set) |

Errors are returned as RFC 7807 problem details.

## Testing

```bash
newman run postman/BoulderLog.postman_collection.json -e postman/BoulderLog.postman_environment.json
```

Or import both files into Postman, select the **BoulderLog Local** environment and press
Run. The collection covers all 20 endpoints, the error cases and the authorization rules — 63
requests, 251 assertions, about 6 seconds:

- **0. Auth** logs in as the admin, a setter and a climber, and stores `adminToken`, `setterToken` and
  `climberToken`. Later requests use those tokens. It then registers a new climber and takes that account through
  login → refresh → reuse of the rotated token (401) → logout → refresh after logout (401).
  `accessToken` and `refreshToken` are captured into the environment.
- **6. Authorization** shows: 401 without a token, with a malformed token and with an expired token; 403 for a climber
  creating a gym or a route; 403 for editing or deleting someone else's route or ascent; 200 for the owner and for
  an admin; and that `setterId` / `userId` in a request body are ignored.

The run creates a gym, a route and ascents and deletes them again. The only thing left behind is the
climber account each run registers, because the API has no user-delete endpoint.
