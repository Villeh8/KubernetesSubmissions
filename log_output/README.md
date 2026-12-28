# Log output

Two containers in one pod share an `emptyDir` volume.

- `writer` generates a random string on startup and appends a timestamped line with it to a file every 5 seconds.
- `reader` serves the content of that file on GET `/` and `/status`.

The reader gets the pong count over HTTP from ping-pong (`http://ping-pong-svc:2345/pings`), configured with the `PING_PONG_URL` environment variable.

Configuration comes from the ConfigMap `log-output-config` (`manifests/configmap.yaml`): the file `information.txt` is mounted into the reader at `/usr/src/app/config` and the variable `MESSAGE` is set from it. Both are printed above the usual output.

## Run

    kubectl apply -k manifests/
    kubectl apply -f manifests/gateway.yaml -f manifests/route.yaml

The Gateway and the route are shared with Ping-pong. The page is at `/status` on the address of the Gateway.

Logs: `kubectl logs deployment/log-output-dep -c writer`

Runs in the namespace `exercises` (or `project` for todo_app and todo_backend). Create the namespaces first: `kubectl apply -f ../namespaces/`.

## Running in GKE

Exercise 3.3 runs Log output and Ping-pong in a GKE cluster, exposed with the Gateway API instead of an Ingress. `manifests/gateway.yaml` defines a Gateway of the class `gke-l7-global-external-managed` that listens on port 80, and `manifests/route.yaml` is an HTTPRoute that sends `/status` to Log output and `/pingpong` to Ping-pong. The Services are `ClusterIP`. The Gateway API has to be enabled once per cluster:

    gcloud container clusters update dwk-cluster --location=europe-north1-b --gateway-api=standard

The load balancer checks the health of each backend with `GET /` and expects a 200, which both apps answer.

The route rewrites the path `/pingpong` to `/` before the request reaches Ping-pong (exercise 3.4).