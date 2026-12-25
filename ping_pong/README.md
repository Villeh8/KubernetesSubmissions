# Ping-pong

- GET `/pingpong` responds with `pong N`, where N is a counter kept in memory that increases on every request.
- GET `/pings` responds with the number of requests to `/pingpong` so far. Log output uses it.

## Run

    kubectl apply -f manifests/

The Ingress is shared with Log output and is defined in `log_output/manifests/ingress.yaml`.

Runs in the namespace `exercises` (or `project` for todo_app and todo_backend). Create the namespaces first: `kubectl apply -f ../namespaces/`.