# Todo app

A web server that prints its port on startup. Set the port with the `PORT` environment variable (default 3000).

## Run

    kubectl apply -f manifests/

Then open http://localhost:8081 (the cluster needs `-p 8081:80@loadbalancer`)