# Ping-pong

- GET `/pingpong` responds with `pong N`, where N is a counter stored in Postgres that increases on every request.
- GET `/pings` responds with the number of requests to `/pingpong` so far. Log output uses it.

## Run

    kubectl apply -f manifests/

The Gateway is shared with Log output and is defined in `log_output/manifests/gateway.yaml` and `route.yaml`.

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

## Running in GKE

Exercise 3.1 runs Ping-pong in a Google Kubernetes Engine cluster and exposes it with a `LoadBalancer` Service (`manifests/service.yaml`), so GKE gives it a public IP address. The Postgres StatefulSet does not name a storage class, so each cluster uses its own default (`local-path` in k3d, a persistent disk in GKE).

    gcloud container clusters create dwk-cluster --zone=europe-north1-b --cluster-version=1.36 --disk-size=32 --num-nodes=4 --machine-type=e2-small
    kubectl create namespace exercises
    kubectl create secret generic postgres-secret -n exercises --from-literal=POSTGRES_PASSWORD="$(openssl rand -hex 16)"
    kubectl apply -f ping_pong/manifests
    kubectl get svc -n exercises --watch

Then open `http://<EXTERNAL-IP>:2345/pingpong`.

The app answers in the root path: `GET /` returns `pong N` and counts, and `GET /pings` returns the number of pongs so far without counting. The app does not know under which address the cluster shows it. In GKE the HTTPRoute (`log_output/manifests/route.yaml`) rewrites `/pingpong` to `/` with a `URLRewrite` filter. The Gateway's health check is set to `/pings` with a `HealthCheckPolicy` (`manifests/healthcheck.yaml`), because the default health check asks `/` and would count as pings.