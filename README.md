# API Gateway with Kong and Keycloak

This project demonstrates an Express REST API running behind Kong, with MongoDB/Mongoose persistence, API-key authentication, Basic Authentication, JWT issuance, and role-based route examples.

It is primarily a local learning project. MongoDB, Keycloak integration, and secure secret handling are not fully production-ready.

## What is included

- User CRUD and age calculation
- Password hashing with bcrypt
- Basic Authentication login with JWT issuance
- API-key creation and validation
- MongoDB Atlas Search autocomplete for user names
- Kong Gateway, Kong Manager, and PostgreSQL via Docker Compose
- Example JWT role parsing for an admin route

## Architecture

```text
Client
  |
  | HTTP
  v
Kong proxy (:8000)
  |
  v
Express API (:5000)
  |
  v
MongoDB (:27017)
```

PostgreSQL (`:5432`) is used internally by Kong. Kong's Admin API is available on `:8001`, and Kong Manager is available on `:8002`.

## Technology stack

| Component | Technology |
|---|---|
| API | Node.js, TypeScript, Express |
| Database | MongoDB, Mongoose |
| Search | MongoDB Atlas Search |
| API gateway | Kong Gateway 3.5 |
| Kong database | PostgreSQL 13 |
| Authentication | bcrypt, Basic Auth, JWT |

## Project structure

```text
src/
  app.ts                 Express routes and authentication
  models/
    user.ts              User schema
    apiKey.ts            API-key schema
  utils/
    age.ts               Age calculation
    age.test.ts          Jest unit tests
docker-compose.yml       Kong and PostgreSQL services
search-index.json        Atlas Search index definition
package.json
```

## Prerequisites

Install the following:

- Docker Desktop or Docker Engine
- Docker Compose
- Node.js 20 or later
- npm
- A MongoDB deployment that supports Atlas Search

## Local setup

### 1. Start MongoDB

The API expects MongoDB at:

```text
mongodb://localhost:27017/myDatabase?directConnection=true
```

MongoDB must be running and accessible before the Express server starts.

> `/api/users/search` requires MongoDB Atlas Search. A standard MongoDB server that does not support `$search` cannot use this endpoint.

### 2. Create the Atlas Search index

Create an index on the `myDatabase.users` collection.

Use the following settings:

| Setting | Value |
|---|---|
| Index name | `user-autocomplete` |
| Collection | `users` |
| Database | `myDatabase` |
| Field | `name` |
| Type | Autocomplete |
| Minimum grams | `2` |
| Maximum grams | `15` |

Copy the index definition from [search-index.json](search-index.json).

Wait until the index status is ready before testing autocomplete.

### 3. Start Kong

From the project root:

```bash
docker compose up -d
```

Check service status:

```bash
docker compose ps
```

Port mappings:

| Service | Address |
|---|---|
| Kong API proxy | `http://localhost:8000` |
| Kong Admin API | `http://localhost:8001` |
| Kong Manager | `http://localhost:8002` |
| PostgreSQL | `localhost:5432` |

### 4. Start the API

Install dependencies:

```bash
npm install
```

Start in development mode:

```bash
npm run dev
```

The API is available at `http://localhost:5000`.

For a compiled build:

```bash
npm run build
npm start
```

## API endpoints

### User endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/users` | Create a user |
| `GET` | `/api/users` | Return all users |
| `GET` | `/api/users/:id` | Return one user |
| `PUT` | `/api/users/:id` | Update one or more user fields |
| `DELETE` | `/api/users/:id` | Delete a user |
| `GET` | `/api/users/:id/age` | Calculate the user's age |
| `GET` | `/api/users/search?q=<text>` | Search names with Atlas Search |

Create a user:

```bash
curl -X POST http://localhost:5000/api/users \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Alex Mercer",
    "role": "Developer",
    "email": "alex@example.com",
    "password": "secure-password",
    "birthDate": "2000-01-15"
  }'
```

Search for a name:

```bash
curl "http://localhost:5000/api/users/search?q=alex"
```

The search endpoint requires the `q` parameter.

Get a user's age:

```bash
curl http://localhost:5000/api/users/<mongodb-user-id>/age
```

### Basic login

Log in using the email and password supplied when the user was created:

```bash
curl -X POST http://localhost:5000/api/login/basic \
  -u "alex@example.com:secure-password"
```

A successful response contains a JWT valid for one hour:

```json
{
  "message": "Login successful",
  "token_type": "Bearer",
  "access_token": "<jwt>"
}
```

For protected requests, send the token as:

```text
Authorization: Bearer <jwt>
```

### API-key authentication

Create an API key by providing an existing MongoDB user ID and a name:

```bash
curl -X POST http://localhost:5000/api/keys \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "<mongodb-user-id>",
    "name": "Learning application"
  }'
```

The raw key is returned once:

```json
{
  "message": "API Key generated successfully",
  "apiKey": "ak_live_<key>",
  "name": "Learning application",
  "createdAt": "<timestamp>"
}
```

Use the key to access the protected data route:

```bash
curl http://localhost:5000/api/v1/data \
  -H "x-api-key: ak_live_<key>"
```

### Demonstration routes

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/public` | Public response |
| `GET` | `/api/v1/user-dashboard` | Demo user route |
| `POST` | `/api/v1/users/create` | Checks for the `admin` role |

The admin route reads a JWT payload and checks `realm_access.roles`:

```bash
curl -X POST http://localhost:5000/api/v1/users/create \
  -H "Authorization: Bearer <jwt>"
```

This is only a role-parsing demonstration. It does not verify the JWT signature or issuer and should not be used as production authorization.

## Using Kong

Kong is available as a proxy on port `8000`. Configure a Kong Service to point to the Express server and add a Route that forwards matching requests to that Service.

Because both Kong and Express run in Docker-related networking contexts, use `host.docker.internal:5000` as the upstream host when running Express on the Docker host.

Administrative options:

- Kong Admin API: `http://localhost:8001`
- Kong Manager: `http://localhost:8002`

## Testing

Run the Jest suite:

```bash
npm test
```

The tests currently cover the age calculation utility.

## Security notes

Before using this project outside a local learning environment:

- Move `JWT_SECRET` and database credentials to environment variables
- Store API keys using a secure one-way hash
- Enforce JWT signature and issuer verification
- Validate incoming request bodies
- Use HTTPS
- Apply CORS and rate limiting
- Restrict the POST update and delete routes

## Docker commands

```bash
# Start Kong and PostgreSQL
docker compose up -d

# Follow service logs
docker compose logs -f

# Stop services
docker compose down

# Stop services and remove the Kong database volume
docker compose down -v
```
