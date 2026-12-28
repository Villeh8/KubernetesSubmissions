# Todo app

Shows a random picture from Lorem Picsum. The picture is cached on a persistent volume and replaced after 10 minutes.

The page loads the todos from `/todos` and creates new ones there (max 140 characters). The requests are routed by the Gateway to the todo-backend service, see ../todo_backend.

## Configuration

All settings are environment variables, and the app stops at startup if one is missing.

| Variable | Defined in | Meaning |
| --- | --- | --- |
| `PORT` | deployment | Port the server listens on (matches the Service `targetPort`) |
| `IMAGE_DIR` | deployment | Directory of the cached image (matches the volume `mountPath`) |
| `ENABLE_SHUTDOWN` | deployment | `true` enables `POST /shutdown`, for testing only |
| `IMAGE_URL` | ConfigMap `todo-app-config` | Where the random image is fetched from |
| `CACHE_SECONDS` | ConfigMap `todo-app-config` | How long the cached image is used |
| `BACKEND_URL` | ConfigMap `todo-app-config` | Address the page uses for the todos (`/todos`, routed by the Gateway) |
| `MAX_TODO_LENGTH` | ConfigMap `todo-app-config` | Length limit of the input field |

## Run

The manifests are in [KubernetesProjectConfig](https://github.com/Villeh8/KubernetesProjectConfig). Argo CD deploys them to the namespaces `staging` and `production`, where a Gateway routes `/` to the todo app and `/todos` to the todo backend.
