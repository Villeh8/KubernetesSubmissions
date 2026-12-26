# DevOps with Kubernetes submissions

## Chapter 2

- [1.1.](https://github.com/villeh8/KubernetesSubmissions/tree/1.1/log_output)
- [1.2.](https://github.com/villeh8/KubernetesSubmissions/tree/1.2/todo_app)
- [1.3.](https://github.com/villeh8/KubernetesSubmissions/tree/1.3/log_output)
- [1.4.](https://github.com/villeh8/KubernetesSubmissions/tree/1.4/todo_app)
- [1.5.](https://github.com/villeh8/KubernetesSubmissions/tree/1.5/todo_app)
- [1.6.](https://github.com/villeh8/KubernetesSubmissions/tree/1.6/todo_app)
- [1.7.](https://github.com/villeh8/KubernetesSubmissions/tree/1.7/log_output)
- [1.8.](https://github.com/villeh8/KubernetesSubmissions/tree/1.8/todo_app)
- [1.9.](https://github.com/villeh8/KubernetesSubmissions/tree/1.9/ping_pong)
- [1.10.](https://github.com/villeh8/KubernetesSubmissions/tree/1.10/log_output)
- [1.11.](https://github.com/villeh8/KubernetesSubmissions/tree/1.11/log_output)
- [1.12.](https://github.com/villeh8/KubernetesSubmissions/tree/1.12/todo_app)
- [1.13.](https://github.com/villeh8/KubernetesSubmissions/tree/1.13/todo_app)

## Chapter 3

- [2.1.](https://github.com/villeh8/KubernetesSubmissions/tree/2.1/log_output)
- [2.2.](https://github.com/villeh8/KubernetesSubmissions/tree/2.2/todo_backend)
- [2.3.](https://github.com/villeh8/KubernetesSubmissions/tree/2.3/namespaces)
- [2.4.](https://github.com/villeh8/KubernetesSubmissions/tree/2.4/todo_app)
- [2.5.](https://github.com/villeh8/KubernetesSubmissions/tree/2.5/log_output)
- [2.6.](https://github.com/villeh8/KubernetesSubmissions/tree/2.6/todo_app)
- [2.7.](https://github.com/villeh8/KubernetesSubmissions/tree/2.7/ping_pong)
- [2.8.](https://github.com/villeh8/KubernetesSubmissions/tree/2.8/todo_backend)
- [2.9.](https://github.com/villeh8/KubernetesSubmissions/tree/2.9/todo_cronjob)
- [2.10.](https://github.com/villeh8/KubernetesSubmissions/tree/2.10/todo_backend)

## Chapter 4

- [3.1.](https://github.com/villeh8/KubernetesSubmissions/tree/3.1/ping_pong)
- [3.2.](https://github.com/villeh8/KubernetesSubmissions/tree/3.2/log_output)
- [3.3.](https://github.com/villeh8/KubernetesSubmissions/tree/3.3/log_output)
- [3.4.](https://github.com/villeh8/KubernetesSubmissions/tree/3.4/ping_pong)
- [3.5.](https://github.com/villeh8/KubernetesSubmissions/tree/3.5)
- [3.6.](https://github.com/villeh8/KubernetesSubmissions/tree/3.6)
- [3.7.](https://github.com/Villeh8/KubernetesSubmissions/tree/3.7)
- [3.8.](https://github.com/Villeh8/KubernetesSubmissions/tree/3.8)

## Exercise 3.5 – the project on GKE with Kustomize

The whole project is deployed from the repository root. `kustomization.yaml` lists the manifests,
sets the namespace and replaces the placeholder images (`PROJECT/TODO_APP` and so on) with the
real ones.

```bash
kubectl apply -f project/namespace.yaml
kubectl create secret generic todo-db-secret -n project \
  --from-literal=POSTGRES_PASSWORD="$(openssl rand -hex 16)"
kubectl apply -k .
```

The Secret is not in git. Create it once, before the database starts, and do not re-create it afterwards.
The address of the project is the IP of the Gateway:

```bash
kubectl get gateway project-gateway -n project -o jsonpath="{.status.addresses[0].value}"
```

`/` goes to todo-app and `/todos` to todo-backend. Render the result without applying it:
`kubectl kustomize .`

## Exercise 3.6 – automatic deployment

A push to any branch runs `.github/workflows/main.yaml`:

1. build the images of todo-app, todo-backend and todo-cronjob
2. push them to Artifact Registry (`europe-north1-docker.pkg.dev/<project>/my-repository`), tagged `main-<commit sha>`
3. set the images in `kustomization.yaml` with `kustomize edit set image` and apply the project with `kustomize build . | kubectl apply -f -`
4. wait for the todo-app and todo-backend rollouts

The workflow logs in to Google Cloud without keys, using Workload Identity Federation. The environment
`GKE_PROJECT` of the repository holds the secrets `GKE_PROJECT`, `SERVICE_ACCOUNT` and
`WORKLOAD_IDENTITY_PROVIDER`. The database Secret `todo-db-secret` is created by hand once and is not in git.
## Exercise 3.7 – a separate environment for each branch

A push to any branch runs the same workflow. The branch decides the namespace:

- `main` is deployed to the namespace `project`
- any other branch, for example `featx`, is deployed to a namespace with the name of the branch

The workflow creates the namespace if it is missing, sets it with `kustomize edit set namespace`, and
creates the database Secret `todo-db-secret` with a random password the first time (it never overwrites it).
Every environment has its own database, its own disk and its own Gateway with its own IP. The address of
a branch environment: `kubectl get gateway project-gateway -n featx -o jsonpath="{.status.addresses[0].value}"`

Branch names must be valid namespace names. Names of other namespaces (`project`, `exercises`,
`monitoring`, `default`, `kube-*`, `gke-*`, `gmp-*`) are refused. To remove an environment: `kubectl delete namespace featx`

## Exercise 3.8 – deleting a branch deletes the environment

The workflow `.github/workflows/delete.yaml` runs when a branch is deleted. It deletes the namespace
of that branch, which removes the whole environment: the app, the database, its disks, the Secret and
the Gateway with its load balancer.

GitHub runs a `delete` workflow from the default branch, so the file lives on `main`. In that run
`github.ref_name` is `main`, so the deleted branch is read from `github.event.ref`.
`main`, `project` and the namespaces `exercises`, `monitoring`, `default`, `kube-*`, `gke-*` and `gmp-*` are never
deleted, and branch names that are not valid namespace names are skipped.

To try it: `git push origin --delete featx`
