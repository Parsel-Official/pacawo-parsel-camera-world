# Pacawo Production Deployment (API + PostgreSQL)

This is a single-host Docker Compose deployment profile for the Fastify API and PostgreSQL 16. It is a deployment package, not evidence that a public production server has been provisioned.

## Topology and exposure

- PostgreSQL is attached only to the private Compose network. It has no published host port.
- The API listens on port 4317 inside the container and is published only on host loopback (127.0.0.1 by default).
- Put a maintained reverse proxy (for example, Caddy or Nginx) on the host to terminate HTTPS and forward to 127.0.0.1:4317.
- Do not expose PostgreSQL to the public internet. Restrict host firewall access to the HTTPS endpoint.
- The API container runs as the non-root Node user, read-only root filesystem, no Linux capabilities, and no-new-privileges.

## Prerequisites

- Linux server with Docker Engine and Docker Compose v2.
- A DNS name pointing to the server and an HTTPS reverse proxy/certificate.
- A supported Node.js runtime is not required on the host; the API runs in its container.
- Sufficient disk space for PostgreSQL data and off-host backups.

## Configure secrets

From the repository root on the server:

```sh
cp backend/.env.production.example backend/.env.production
chmod 600 backend/.env.production
```

Edit `backend/.env.production` and replace both password placeholders with the same long, cryptographically random URL-safe secret. Do not use spaces, quotes, dollar signs, or URL-reserved characters in this password unless the DATABASE_URL value is correctly URL-encoded. The real `.env.production` file is ignored by Git.

The supplied Compose profile is designed for its private same-host Docker network and sets DATABASE_SSL=false. Do not move database traffic onto an untrusted network. Using an external managed PostgreSQL service requires an adapted Compose deployment, a private database endpoint, and DATABASE_SSL=true with a CA-trusted server certificate.

## Build and start PostgreSQL

```sh
docker compose --env-file backend/.env.production -f backend/compose.production.yaml up -d postgres
docker compose --env-file backend/.env.production -f backend/compose.production.yaml ps
```

Wait until PostgreSQL reports healthy.

## Apply schema and reference geography

Build the API image and run migrations as a one-off container:

```sh
docker compose --env-file backend/.env.production -f backend/compose.production.yaml build api
docker compose --env-file backend/.env.production -f backend/compose.production.yaml run --rm --no-deps api npm run migrate
docker compose --env-file backend/.env.production -f backend/compose.production.yaml run --rm --no-deps api npm run seed:geography
```

Both operations are designed to be repeatable. Confirm the output reports all migrations applied/already applied and the reference geography seed completed.

## Start the API

```sh
docker compose --env-file backend/.env.production -f backend/compose.production.yaml up -d api
docker compose --env-file backend/.env.production -f backend/compose.production.yaml ps
```

Local health checks:

```sh
curl --fail http://127.0.0.1:4317/health/live
curl --fail http://127.0.0.1:4317/health/ready
```

Configure the reverse proxy to forward HTTPS requests to `http://127.0.0.1:4317`. Set `TRUST_PROXY=127.0.0.1` only if the proxy actually connects from that address; otherwise use its exact source address or narrow CIDR. Never trust arbitrary client-supplied forwarded headers. After changing environment variables, recreate the API container:

```sh
docker compose --env-file backend/.env.production -f backend/compose.production.yaml up -d --force-recreate api
```

## Desktop client connection

In the packaged desktop application, configure the public HTTPS API URL (for example, `https://api.example.com`) and a production-issued bearer token. Do not use the development bootstrap token. The current repository still needs a production identity/token issuance and revocation workflow before onboarding real users; provision credentials only through an approved administrative process.

The API accepts HTTPS URLs in the desktop connection flow. It must remain behind TLS in production.

## Backups and restore

Create a PostgreSQL custom-format backup from the host:

```sh
mkdir -p backups
docker compose --env-file backend/.env.production -f backend/compose.production.yaml exec -T postgres sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > "backups/pacawo-$(date -u +%Y%m%dT%H%M%SZ).dump"
```

Copy backups off-host, encrypt them at rest, restrict access, and define a retention policy. A backup is not considered verified until a restore has been tested against an isolated database. Do not restore over production without an approved maintenance window and a verified backup.

## Operations

- Monitor container health, API logs, disk usage, PostgreSQL capacity, and backup age.
- Use `docker compose logs --since=1h api postgres` for operational diagnostics; never share logs containing credentials.
- Keep Docker images and the host OS patched.
- For multiple API replicas, move rate limiting to a shared store; the current Fastify rate limiter is process-local.
- Configure alerting and a documented incident/restore procedure before public launch.
- The current API does not broker camera streams or store camera connection credentials. Camera previews remain simulated.

## Current production blockers

1. No hosting provider/server, DNS name, or TLS endpoint has been selected/provisioned.
2. Production user identity and token lifecycle are not implemented; the development bootstrap credential is not a production account system.
3. Backup restore drills, monitoring/alerting, and operational ownership have not yet been completed.
4. No authorized camera feed endpoints/credentials have been supplied, so live streams remain out of scope.

## Stop services

```sh
docker compose --env-file backend/.env.production -f backend/compose.production.yaml down
```

This preserves the named PostgreSQL volume. Do not add `-v` unless intentionally destroying the database volume.

## Validation performed for this profile

- Docker Compose configuration rendered successfully using the non-secret example environment file.
- The API image built successfully from the public Amazon ECR Node mirror; the image dependency audit reported 0 vulnerabilities.
- An isolated disposable Compose stack was started with a non-production placeholder secret. PostgreSQL became healthy, migrations 001-005 applied, reference geography seeded (174 countries, 193 cities, 8 named places), and the API returned successful liveness/readiness responses. The temporary containers, network, and volume were then removed.
- The real production host, DNS/TLS, production credentials, backups/restore drill, and monitoring are not provisioned by this validation.
