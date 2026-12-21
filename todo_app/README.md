# Todo app

A web server that prints its port on startup. Set the port with the `PORT` environment variable (default 3000).

## Run

    kubectl create deployment todo-app-dep --image=villeh8/todo-app:1.2
    kubectl logs -f deployment/todo-app-dep