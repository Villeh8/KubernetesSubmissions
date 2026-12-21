# Log output

Prints a random string, generated at startup, with a timestamp every 5 seconds.

## Run

    kubectl create deployment log-output-dep --image=villeh8/log-output:1.1
    kubectl logs -f deployment/log-output-dep