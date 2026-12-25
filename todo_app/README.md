# Todo app

Shows a random picture from Lorem Picsum. The picture is cached on a persistent volume and replaced after 10 minutes.

The page loads the todos from `/todos` and creates new ones there (max 140 characters). The requests are routed by the Ingress to the todo-backend service, see ../todo_backend.

## Run

Needs the volume from ../persistentvolumes and the Ingress setup from the earlier exercises.

    kubectl apply -f manifests/

Then open http://localhost:8081

Testing a crash (enabled by `ENABLE_SHUTDOWN` in the deployment): `curl -X POST localhost:8081/shutdown`

Runs in the namespace `exercises` (or `project` for todo_app and todo_backend). Create the namespaces first: `kubectl apply -f ../namespaces/`.