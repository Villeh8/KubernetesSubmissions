# Todo app

A web server that prints its port on startup. Set the port with the `PORT` environment variable (default 3000).

## Run

    kubectl apply -f manifests/deployment.yaml
    kubectl port-forward deployment/todo-app-dep 3003:3000