# Log output

Two containers in one pod share an `emptyDir` volume.

- `writer` generates a random string on startup and appends a timestamped line with it to a file every 5 seconds.
- `reader` serves the content of that file on GET `/` and `/status`.

## Run

    kubectl apply -f manifests/

Then open http://localhost:8081/status (the Ingress is shared with ping-pong).

Logs: `kubectl logs deployment/log-output-dep -c writer`