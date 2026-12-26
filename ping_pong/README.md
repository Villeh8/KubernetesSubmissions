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

## Running in GKE

Exercise 3.1 runs Ping-pong in a Google Kubernetes Engine cluster and exposes it with a `LoadBalancer` Service (`manifests/service.yaml`), so GKE gives it a public IP address. The Postgres StatefulSet does not name a storage class, so each cluster uses its own default (`local-path` in k3d, a persistent disk in GKE).

    gcloud container clusters create dwk-cluster --zone=europe-north1-b --cluster-version=1.36 --disk-size=32 --num-nodes=4 --machine-type=e2-small
    kubectl create namespace exercises
    kubectl create secret generic postgres-secret -n exercises --from-literal=POSTGRES_PASSWORD="$(openssl rand -hex 16)"
    kubectl apply -f ping_pong/manifests
    kubectl get svc -n exercises --watch

Then open `http://<EXTERNAL-IP>:2345/pingpong`.

`GET /` answers 200 with `Ping-pong is running`, whether or not the database is ready. The GKE Ingress uses it as the health check, because the app is reached through `/pingpong`.