# Todo backend

- GET `/todos` returns the list of todos as JSON.
- POST `/todos` creates a todo from the JSON body `{"text": "..."}` (1 to 140 characters) and returns it with status 201.

The todos are kept in memory for now, so they are lost when the pod restarts.

## Run

    kubectl apply -f manifests/

The Ingress sends `/todos` to this service. The page of the todo app calls it.

Runs in the namespace `exercises` (or `project` for todo_app and todo_backend). Create the namespaces first: `kubectl apply -f ../namespaces/`.