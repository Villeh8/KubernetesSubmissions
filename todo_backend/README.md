# Todo backend

- GET `/todos` returns the list of todos as JSON.
- POST `/todos` creates a todo from the JSON body `{"text": "..."}` (1 to 140 characters) and returns it with status 201.

The todos are kept in memory for now, so they are lost when the pod restarts.

## Database

The todos are stored in Postgres, which runs as the StatefulSet `todo-db-stset` (one replica, its own volume through `volumeClaimTemplates`) behind the headless Service `todo-db-svc`. The backend creates its table itself and retries until the database is ready.

The database password is not in git. Create the Secret once, before applying the manifests:

    kubectl create secret generic todo-db-secret -n project \
      --from-literal=POSTGRES_PASSWORD="$(openssl rand -hex 16)"

## Configuration

All settings are environment variables, and the app stops at startup if one is missing.

| Variable | Defined in | Meaning |
| --- | --- | --- |
| `PORT` | deployment | Port the server listens on (matches the Service `targetPort`) |
| `POSTGRES_HOST`, `POSTGRES_PORT` | deployment | Address of the database (`todo-db-svc`, 5432) |
| `MAX_TODO_LENGTH` | ConfigMap `todo-backend-config` | Longest allowed todo text |
| `MAX_BODY_BYTES` | ConfigMap `todo-backend-config` | Largest accepted request body |
| `DB_CONNECT_TIMEOUT_SECONDS` | ConfigMap `todo-backend-config` | How long one connection attempt may take |
| `DB_RETRY_SECONDS` | ConfigMap `todo-backend-config` | Wait between connection attempts at startup |
| `POSTGRES_DB`, `POSTGRES_USER` | ConfigMap `todo-db-config` | Database and user, also used to create the database |
| `POSTGRES_PASSWORD` | Secret `todo-db-secret` | Password of the user |

## Run

    kubectl apply -f manifests/

The Ingress sends `/todos` to this service. The page of the todo app calls it.

Runs in the namespace `exercises` (or `project` for todo_app and todo_backend). Create the namespaces first: `kubectl apply -f ../namespaces/`.

## Logging

Every request is written to stdout as one JSON line with `method`, `path`, `status` and `durationMs`. For `POST /todos` the line also tells what happened to the todo: `msg` is `todo created`, `todo rejected` (with `reason`) or `todo not saved` (database problem), together with `todoLength` and `todoText`. Text from outside is cut to `LOG_MAX_TEXT_LENGTH` characters in the log. Todos longer than `MAX_TODO_LENGTH` (140) are refused with status 400.