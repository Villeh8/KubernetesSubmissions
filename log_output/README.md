# Log output

Two containers in one pod share an `emptyDir` volume.

- `writer` generates a random string on startup and appends a timestamped line with it to a file every 5 seconds.
- `reader` serves the content of that file on GET `/` and `/status`.

The reader gets the pong count over HTTP from ping-pong (`http://ping-pong-svc:2345/pings`), configured with the `PING_PONG_URL` environment variable.

Configuration comes from the ConfigMap `log-output-config` (`manifests/configmap.yaml`): the file `information.txt` is mounted into the reader at `/usr/src/app/config` and the variable `MESSAGE` is set from it. Both are printed above the usual output.

## Run

    kubectl apply -f manifests/

Then open http://localhost:8081/status (the Ingress is shared with ping-pong).

Logs: `kubectl logs deployment/log-output-dep -c writer`

Runs in the namespace `exercises` (or `project` for todo_app and todo_backend). Create the namespaces first: `kubectl apply -f ../namespaces/`.