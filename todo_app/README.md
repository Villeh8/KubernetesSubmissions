# Todo app

Shows a random picture from Lorem Picsum. The picture is cached on a persistent volume and replaced after 10 minutes.

The page loads the todos from `/todos` and creates new ones there (max 140 characters). The requests are routed by the Ingress to the todo-backend service, see ../todo_backend.

## Configuration

All settings are environment variables, and the app stops at startup if one is missing.

| Variable | Defined in | Meaning |
| --- | --- | --- |
| `PORT` | deployment | Port the server listens on (matches the Service `targetPort`) |
| `IMAGE_DIR` | deployment | Directory of the cached image (matches the volume `mountPath`) |
| `ENABLE_SHUTDOWN` | deployment | `true` enables `POST /shutdown`, for testing only |
| `IMAGE_URL` | ConfigMap `todo-app-config` | Where the random image is fetched from |
| `CACHE_SECONDS` | ConfigMap `todo-app-config` | How long the cached image is used |
| `BACKEND_URL` | ConfigMap `todo-app-config` | Address the page uses for the todos (`/todos`, routed by the Ingress) |
| `MAX_TODO_LENGTH` | ConfigMap `todo-app-config` | Length limit of the input field |

## Run

Needs the volume from ../persistentvolumes and the Ingress setup from the earlier exercises.

    kubectl apply -f manifests/

Then open http://localhost:8081

Testing a crash (enabled by `ENABLE_SHUTDOWN` in the deployment): `curl -X POST localhost:8081/shutdown`

Runs in the namespace `exercises` (or `project` for todo_app and todo_backend). Create the namespaces first: `kubectl apply -f ../namespaces/`.