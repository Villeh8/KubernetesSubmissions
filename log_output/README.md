# Log output

Prints a random string, generated at startup, with a timestamp every 5 seconds.

## Run

    kubectl apply -f manifests/

Then open http://localhost:8081/status (the cluster needs `-p 8081:80@loadbalancer`)