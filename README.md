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
| 404 | the resource, or any parent in its path, does not exist |
| 409 | two routes with the same name in one gym |
| 422 | valid payload that breaks a domain rule (flash with several attempts, ascent before the route was set, unknown setter or climber) |

Errors are returned as RFC 7807 problem details.

## Testing

```bash
newman run postman/BoulderLog.postman_collection.json -e postman/BoulderLog.postman_environment.json
```

Or import both files into Postman, select the **BoulderLog Local** environment and press
Run. The collection covers all 16 endpoints and the error cases above — 37 requests, 137
assertions, about 3 seconds. It creates a gym, a route and an ascent, then deletes them, so
the database is left exactly as seeded.
