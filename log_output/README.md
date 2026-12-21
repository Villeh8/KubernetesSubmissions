# Log output

Prints a random string, generated at startup, with a timestamp every 5 seconds.

## Run

    kubectl apply -f manifests/deployment.yaml
    kubectl logs -f deployment/log-output-dep