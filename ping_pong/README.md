# Ping-pong

- GET `/pingpong` responds with `pong N`, where N is a counter kept in memory that increases on every request.
- GET `/pings` responds with the number of requests to `/pingpong` so far. Log output uses it.

## Run

    kubectl apply -f manifests/

The Ingress is shared with Log output and is defined in `log_output/manifests/ingress.yaml`.

Runs in the namespace `exercises` (or `project` for todo_app and todo_backend). Create the namespaces first: `kubectl apply -f ../namespaces/`.

## Database

The counter is stored in Postgres, which runs as the StatefulSet `postgres-stset` (one replica, its own volume through `volumeClaimTemplates`) behind the headless Service `postgres-svc`. The app creates its table itself and retries until the database is ready.

The database password is not in git. Create the Secret once, before applying the manifests:

    kubectl create secret generic postgres-secret -n exercises \
      --from-literal=POSTGRES_PASSWORD="$(openssl rand -hex 16)"

| Variable | Defined in | Meaning |
| --- | --- | --- |
| `PORT` | deployment | Port the server listens on |
| `POSTGRES_HOST`, `POSTGRES_PORT` | deployment | Address of the database (`postgres-svc`, 5432) |
| `POSTGRES_DB`, `POSTGRES_USER` | ConfigMap `postgres-config` | Database and user, also used to create the database |
| `POSTGRES_PASSWORD` | Secret `postgres-secret` | Password of the user |