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
- [3.7.](https://github.com/villeh8/KubernetesSubmissions/tree/3.7)
- [3.8.](https://github.com/villeh8/KubernetesSubmissions/tree/3.8)
- [3.10.](https://github.com/villeh8/KubernetesSubmissions/tree/3.10)
- [3.11.](https://github.com/villeh8/KubernetesSubmissions/tree/3.11)
- [3.12.](https://github.com/villeh8/KubernetesSubmissions/tree/3.12)

## Chapter 5
- [4.1.](https://github.com/villeh8/KubernetesSubmissions/tree/4.1)
- [4.2.](https://github.com/villeh8/KubernetesSubmissions/tree/4.2)
- [4.3.](https://github.com/villeh8/KubernetesSubmissions/tree/4.3)
- [4.4.](https://github.com/villeh8/KubernetesSubmissions/tree/4.4)
- [4.5.](https://github.com/Villeh8/KubernetesSubmissions/tree/4.5)
- [4.7.](https://github.com/Villeh8/KubernetesSubmissions/tree/4.7)
- [4.8.](https://github.com/Villeh8/KubernetesSubmissions/tree/4.8)
- [4.9.](https://github.com/Villeh8/KubernetesSubmissions/tree/4.9)
- [4.10.](https://github.com/Villeh8/KubernetesSubmissions/tree/4.10) and [its configuration](https://github.com/Villeh8/KubernetesProjectConfig/tree/4.10)

## Chapter 6

- [5.1.](https://github.com/Villeh8/KubernetesSubmissions/tree/5.1/dummysite)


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

## Exercise 3.10 – database backups to Cloud Storage

The CronJob `todo-db-backup` (`todo_backup/manifests/cronjob.yaml`) backs up the todo database once per 24 hours, at 02:00 UTC,
and saves the backup to a Google Cloud Storage bucket.

Each run is one pod with two containers that share an `emptyDir` volume:

1. `dump`, an init container with `postgres:17-alpine` (the same image as the database, so `pg_dump` matches the server version).
   It runs `pg_dump`, compresses the result to `todo.sql.gz` and checks that the dump ends with pg_dump's completion line,
   so a truncated dump is never uploaded.
2. `upload`, with the Google Cloud CLI image. It copies the file to `gs://BUCKET/todo-<UTC time>.sql.gz`, trying up to three times.

The host, user and database come from the ConfigMap `todo-db-config` and the password from the Secret `todo-db-secret`, the same
ones the database uses. The password reaches `pg_dump` as the environment variable `PGPASSWORD`, never on a command line. The bucket
name is in the ConfigMap `todo-backup-config`.

**Access to the bucket.** The pod runs as its own Kubernetes ServiceAccount, `todo-backup`. The bucket gives that ServiceAccount, and
nothing else, the roles Storage Object Creator and Storage Object Viewer, using Workload Identity Federation for GKE. There is no key
anywhere: the pod gets short-lived credentials from the GKE metadata server, so there is nothing to store in git or in a Secret and
nothing to rotate. I first tried a service account key, as the exercise suggests, but the organization of the project disables key
creation with the policy `iam.disableServiceAccountKeyCreation`, which is on by default in new organizations. The bucket also has
uniform bucket-level access, public access prevention and a lifecycle rule that deletes backups older than 30 days.

The access is given per namespace and ServiceAccount, so branch environments, which run in their own namespaces, cannot write to the
bucket. The CronJob is deployed there too, but its upload fails, which is harmless because the environment is deleted with its branch.

Run a backup now and look at the result:

    kubectl create job --from=cronjob/todo-db-backup backup-test -n project
    kubectl logs job/backup-test -n project -c dump
    kubectl logs job/backup-test -n project -c upload
    BUCKET=$(kubectl get configmap todo-backup-config -n project -o jsonpath='{.data.BACKUP_BUCKET}')
    gcloud storage ls -l gs://$BUCKET/

Restore a backup into a new, empty database (the dump has no DROP statements, so it is not loaded over the existing tables):

    gcloud storage cp gs://$BUCKET/NAME_OF_THE_BACKUP.sql.gz .
    kubectl exec -n project todo-db-stset-0 -- createdb -U todos todos_restore
    gzip -dc NAME_OF_THE_BACKUP.sql.gz | kubectl exec -i -n project todo-db-stset-0 -- psql -U todos -d todos_restore

## Exercise 3.11 – resource requests and limits

Every container of the project has CPU and memory requests and limits (the `resources:` block under the container in its manifest).
A request is what the scheduler reserves for the container on a node, a limit is the most it may use. A container that goes over its
memory limit is killed and restarted, and one that goes over its CPU limit is only slowed down.

The values were found by looking at `kubectl top pods -n project` when the application was idle and during a burst of 400 requests
to the page and to `/todos`. The requests are about the normal usage, so that all the environments (the branch environments too)
fit on the small nodes of the cluster. The limits leave room for bursts, most of all the memory limits, because exceeding them kills the container.

| Container | CPU request | Memory request | CPU limit | Memory limit |
|---|---|---|---|---|
| todo-app (Deployment) | 25m | 64Mi | 250m | 256Mi |
| todo-backend (Deployment) | 25m | 64Mi | 250m | 256Mi |
| postgres (StatefulSet) | 50m | 128Mi | 500m | 256Mi |
| todo-cronjob (CronJob) | 10m | 32Mi | 100m | 128Mi |
| backup dump (CronJob, init container) | 20m | 64Mi | 500m | 256Mi |
| backup upload (CronJob) | 20m | 128Mi | 500m | 512Mi |

The database has the tightest memory limit relative to its use, so it is the first one to look at if the data grows.
The two containers of the backup CronJob from exercise 3.10 get bigger limits, because they only run once a day for a short while
(the Google Cloud CLI needs more memory than `pg_dump`).

Check the values in the cluster:

    kubectl get pods -n project -o custom-columns='POD:.metadata.name,CPU_REQ:.spec.containers[*].resources.requests.cpu,MEM_REQ:.spec.containers[*].resources.requests.memory,CPU_LIM:.spec.containers[*].resources.limits.cpu,MEM_LIM:.spec.containers[*].resources.limits.memory'
    kubectl top pods -n project

## Exercise 3.12 – application logs in GKE

Logging and monitoring are on by default in GKE, so nothing had to be installed. The cluster sends its system logs and the logs of the
workloads (everything the containers write to stdout and stderr) to Cloud Logging, and its metrics to Cloud Monitoring. The settings
can be checked with:

    gcloud container clusters describe dwk-cluster --zone europe-north1-b --format='value(loggingConfig.componentConfig.enableComponents)'

The logs of the application are in the Google Cloud console under Logging > Logs Explorer. They have the resource type
"Kubernetes Container" (`k8s_container`), and the namespace and container name pick out the one wanted. The query for the logs of the backend is:

    resource.type="k8s_container"
    resource.labels.cluster_name="dwk-cluster"
    resource.labels.namespace_name="project"
    resource.labels.container_name="todo-backend"

The same from the command line:

    gcloud logging read 'resource.type="k8s_container" AND resource.labels.namespace_name="project" AND resource.labels.container_name="todo-backend"' --freshness=30m --limit=10

A workload's page in Kubernetes Engine > Workloads has a "Container logs" link that opens the Logs Explorer with these filters.

The picture shows the logs of todo-backend right after a new todo was created in the application:

![Cloud Logging, todo-backend logs when a todo is created](docs/images/3.12-todo-created-logs.png)

## Exercise 4.1 – readiness probes

Both apps have a `/healthz` endpoint that Kubernetes asks to find out if the pod is ready to get traffic.

- Ping-pong (`ping_pong/index.js`): `/healthz` runs `SELECT 1` against Postgres. It answers 200 when the database answers and 503 when it does not.
  The probe is in `ping_pong/manifests/deployment.yaml`.
- Log output (`log_output/reader/index.js`): `/healthz` asks the Ping-pong app for the number of pings. It answers 200 when it gets the number and 503 when it does not.
  The probe is in the reader container of the Deployment in `log_output/manifests/`.

Both probes ask every 5 seconds, start after 5 seconds and wait at most 5 seconds for the answer. A pod that is not ready is taken out of its Service,
but it is not restarted. The probe calls do not count as pings and are not written to the log.

When the database is not there, the Ping-pong pod shows 0/1 and the Log output pod shows 1/2 (it has two containers and only the reader has a probe).
When the database is started, they become 1/1 and 2/2 by themselves.

## Exercise 4.2 – probes and the break button

The todo backend and the Todo App have endpoints that Kubernetes asks to find out if they work. The probes are in the Deployments in
`todo_backend/manifests/` and `todo_app/manifests/`.

| Container | Probe | Endpoint | Answers 200 when |
|---|---|---|---|
| todo-backend | readiness | `/healthz` | the database answers a `SELECT 1` |
| todo-app | readiness | `/readyz` | the backend answers its `/healthz`, so the database works too |
| todo-app | liveness | `/healthz` | the app has not been broken with the button |

Without the database the backend is not ready, and then the Todo App is not ready either. When the database is started they become ready by
themselves. The probe calls are not written to the log of the backend.

The "Break the app" button at the bottom of the page sends `POST /break`. It sets a variable in the app, and from then on `/healthz`
answers 500 and the page shows "System Failure". The liveness probe asks every 5 seconds, and when it has failed three times in a row
Kubernetes restarts the container. The variable is only in memory, so the restarted app is healthy again, and the page reloads itself back to normal.
The failure page is sent with status 200 on purpose: the health check of the load balancer asks `/` and would otherwise hide the page behind its own error.
Anyone who can open the page can press the button, which is fine for this exercise.

To try the probes:

    kubectl scale statefulset todo-db-stset -n project --replicas=0
    kubectl get po -n project -w
    kubectl scale statefulset todo-db-stset -n project --replicas=1
    kubectl describe pod -n project -l app=todo-app | grep -i liveness

## Exercise 4.3 – a Prometheus query for StatefulSet pods

Prometheus runs in the `monitoring` namespace (installed with Helm, release `prom`). The web UI is reached with a port-forward through the Service:

    kubectl port-forward svc/prom-prometheus-server -n monitoring 9090:80

The query that shows the number of pods created by StatefulSets in the namespace:

    count(kube_pod_info{namespace="monitoring", created_by_kind="StatefulSet"})

`kube_pod_info` has one series for each pod. Its label `created_by_kind` tells what kind of object created the pod, so
`created_by_kind="StatefulSet"` keeps only the pods of StatefulSets, and `count` counts them. The value is 1.

## Exercise 4.4 – a canary release of Ping-pong

Ping-pong is an Argo Rollout now, not a Deployment (`ping_pong/manifests/rollout.yaml`, two replicas). An update goes in two steps:
one of the two pods is replaced with the new version, and then the analysis `cpu-usage` runs. The analysis is the AnalysisTemplate in
`ping_pong/manifests/analysistemplate.yaml`. If it passes, the update goes on to the other pod. If it fails, the update is aborted,
the new pod is removed and the old version keeps running.

The analysis asks Prometheus (the one from exercise 4.3) for the sum of the CPU usage rate of all containers in the `exercises` namespace:

    sum(rate(container_cpu_usage_seconds_total{namespace="exercises", container!="", container!="POD"}[5m]))

The limit is hardcoded: the result must stay under 0.2 CPU cores. There are 5 checks one minute apart, the first one after waiting 1 minute,
so the analysis takes 5 minutes. One check above the limit fails the analysis (`failureLimit: 0`).
If the query finds no data, the check fails as well, so a broken measurement never lets an update through.

To try it, the limit was first set to a value that is too low (`result < 0.0001`) with `kubectl patch analysistemplate`, and the image
was changed to a new tag. The update was stopped, and the pods stayed on the old version. Then the limit of the file (0.2) was applied again
and the image was changed to another new tag. This time the analysis passed and both pods moved to the new version.

With the limit too low, the update was aborted and the pods stayed on the old image:

    Rollout: Progressing  more replicas need to be updated
    AnalysisRun ping-pong-dep-f995479bc-2-1: Running, measured: 
    NAME                             IMAGE
    ping-pong-dep-848fb5c49f-75wml   villeh8/ping-pong:4.1
    ping-pong-dep-f995479bc-52xz2    villeh8/ping-pong:4.4-low

With the limit 0.2, the analysis passed and the pods moved to the new image:

    Rollout: Progressing
    AnalysisRun ping-pong-dep-7d844fdb9d-3-1: Running, measured: 
    AnalysisRun ping-pong-dep-f995479bc-2-1: Successful, measured: 
    NAME                             IMAGE
    ping-pong-dep-7d844fdb9d-fgjfw   villeh8/ping-pong:4.4
    ping-pong-dep-848fb5c49f-75wml   villeh8/ping-pong:4.1

## Exercise 4.5 – the done field

A todo can be marked as done. The backend (`todo_backend/index.js`) has a new endpoint:

    PUT /todos/<id>
    {"done": true}

It answers 200 with the todo, 400 if the body is not valid JSON or `done` is not true or false, and 404 if there is no todo with that id.
`GET /todos` and `POST /todos` have the field `done` now, and a new todo is not done.

The column is added to the table when the backend starts (`ALTER TABLE todos ADD COLUMN IF NOT EXISTS done boolean NOT NULL DEFAULT false`),
so the todos that already exist stay and are not done, and the backend pods of the old version keep working while the update is rolled out.
In the page (`todo_app/index.js`) a todo that is not done has a "Mark done" button, which sends the PUT request. A done todo shows "Done"
and its text is crossed out.

To try it (the address of the Gateway is in `kubectl get gateway project-gateway -n project`):

    curl -s -X PUT -H 'Content-Type: application/json' -d '{"done": true}' http://GATEWAY_ADDRESS/todos/1
## Exercise 4.7

The Log output application is deployed with GitOps. Argo CD keeps the namespace `exercises` in the state that is in git, so a commit is all it takes to update the application.

    git push
      -> GitHub Actions: builds the writer and the reader image (the tag is the commit SHA), pushes them to Docker Hub
         and commits the new tags to log_output/manifests/kustomization.yaml
      -> Argo CD (looks at git every 3 minutes) pulls log_output/manifests from main and syncs it to the namespace exercises

### What is in the repository

- `log_output/manifests/kustomization.yaml` lists the manifests of the app and the tags of its two images. The workflow keeps the tags up to date.
- `.github/workflows/log-output.yaml` builds and pushes the images when the code in `log_output/reader` or `log_output/writer` changes on main, and commits the new tags. It needs the secrets `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN`.
- `log_output/argocd/application.yaml` is the Argo CD Application: path `log_output/manifests` of the branch main, destination namespace `exercises`, automatic sync with prune and self heal.
- The Gateway and the HTTPRoute of the namespace `exercises` are shared with Ping-pong and are not part of this application.

### Set up

    kubectl create namespace argocd
    kubectl apply -n argocd --server-side --force-conflicts -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml
    kubectl rollout status deployment/argocd-server -n argocd
    kubectl apply -f log_output/argocd/application.yaml
    kubectl get applications -n argocd

The UI is reached with `kubectl port-forward svc/argocd-server -n argocd 8080:443` and https://localhost:8080 (user `admin`, the password is in the Secret `argocd-initial-admin-secret`).

### Test

- A change of the configuration: `replicas: 2` in `log_output/manifests/deployment.yaml`, commit and push. Argo CD scales the Deployment by itself, `kubectl get pods -n exercises` shows two Log output pods. Then it is changed back to 1.
- A change of the code: the workflow builds the images, commits the new tags and Argo CD rolls them out. `kubectl get deployment log-output-dep -n exercises -o jsonpath='{.spec.template.spec.containers[*].image}'` shows the commit SHA as the tag of both images.
- A change made by hand is undone: `kubectl scale deployment log-output-dep -n exercises --replicas=3` is set back by Argo CD (self heal).
## Exercise 4.8

The project is deployed with GitOps too. Argo CD keeps the namespace `project` in the state that is in git, so a commit to main is all it takes to update the application. Only the branch main is deployed this way. The other branches still get an environment of their own from `main.yaml`, as in exercise 3.7.

    git push to main
      -> GitHub Actions (project-gitops.yaml): builds the three images (the tag is the commit SHA), pushes them to Docker Hub
         and commits the new tags to kustomization.yaml in the root of the repository
      -> Argo CD (looks at git every 3 minutes) pulls the root kustomization.yaml from main and syncs it to the namespace project

### What is in the repository

- `.github/workflows/project-gitops.yaml` runs on a push to main that changes the code in `todo_app`, `todo_backend` or `todo_cronjob`. A change of a manifest needs no new image, Argo CD deploys it as it is. It needs the secrets `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN`.
- `.github/workflows/main.yaml` does not run for main any more (`"!main"` in the branch list), because Argo CD deploys main. Pushing to main from two places would make them fight.
- `project/argocd/application.yaml` is the Argo CD Application: path `.` (the root `kustomization.yaml`) of the branch main, destination namespace `project`, automatic sync with prune and self heal.
- The Secret `todo-db-secret` is not in git and Argo CD does not touch it. In a new cluster it is made once by hand:

        kubectl create namespace project
        kubectl create secret generic todo-db-secret -n project --from-literal=POSTGRES_PASSWORD="$(openssl rand -hex 16)"

### Set up

Argo CD is installed as in exercise 4.7, then:

    kubectl apply -f project/argocd/application.yaml
    kubectl get applications -n argocd

### Test

- A change of the configuration: `replicas: 2` in `todo_backend/manifests/deployment.yaml`, commit and push. Argo CD scales the backend by itself, `kubectl get pods -n project -l app=todo-backend` shows two pods. Then it is changed back to 1.
- A change of the code: the workflow builds the images, commits the new tags and Argo CD rolls them out. `kubectl get deployment todo-backend-dep -n project -o jsonpath='{.spec.template.spec.containers[0].image}'` shows the commit SHA as the tag.
- A change made by hand is undone: `kubectl scale deployment todo-backend-dep -n project --replicas=3` is set back by Argo CD (self heal).
## Exercise 4.9

The project runs in two environments in the same cluster, each in a namespace of its own. Both are deployed with Argo CD, nobody runs `kubectl apply` for them.

- staging, the namespace `staging`: every commit to the branch main
- production, the namespace `production`: every tagged commit, such as the tag of a GitHub release

    commit to main -> project-staging.yaml builds the three images (the tag is the commit SHA), pushes them to Docker Hub
                      and commits the tags to overlays/staging/kustomization.yaml
                   -> the Argo CD application project-staging (branch main, path overlays/staging) syncs the namespace staging

    tag            -> project-production.yaml builds the images from the tagged commit, pushes them to Docker Hub
                      and writes the branch production: the tagged commit plus one commit with the tags in overlays/production/kustomization.yaml
                   -> the Argo CD application project-production (branch production, path overlays/production) syncs the namespace production

Production follows a branch that only the tag workflow writes, so it changes only when a tag is made. A commit to main never reaches production.

### Files

- `base/kustomization.yaml` lists what the environments have in common: the app, the backend, the database, the cronjob and the gateway. Every folder of manifests has a small `kustomization.yaml`, because a kustomization cannot reach files outside its own folder.
- `overlays/staging/kustomization.yaml` is the base in the namespace `staging`.
- `overlays/production/kustomization.yaml` is the base in the namespace `production`, and it adds `todo_backup/manifests`, the backup of the database to Cloud Storage. Staging has no backup.
- `.github/workflows/project-staging.yaml` and `.github/workflows/project-production.yaml` build the images and write the tags, as in the diagram above.
- `project/argocd/staging.yaml` and `project/argocd/production.yaml` are the two Argo CD applications (automatic sync, prune and self heal).
- The root `kustomization.yaml` is still what `main.yaml` deploys for the other branches (exercise 3.7). The names `staging`, `production` and `argocd` are reserved there, so a branch cannot take over an environment, or delete it.
- Exercise 4.6 (the broadcaster) was not done, so there is no broadcaster in the project. The backup is the only difference between the environments.

### Secrets

Secrets are not in git and Argo CD does not manage them, they are created once in each namespace:

    kubectl create secret generic todo-db-secret -n staging --from-literal=POSTGRES_PASSWORD="$(openssl rand -hex 16)"
    kubectl create secret generic todo-db-secret -n production --from-literal=POSTGRES_PASSWORD="$(openssl rand -hex 16)"

The backup uses Workload Identity, and the permission to write to the bucket is given to a ServiceAccount of one namespace, so the ServiceAccount `todo-backup` of the namespace `production` has been given it.

### Set up

    kubectl apply -f project/argocd/staging.yaml
    kubectl apply -f project/argocd/production.yaml

The production application is created after the first tag, because the branch production exists only after that.

### Test

- A commit to main: the workflow commits new tags (`git log` shows `Staging: deploy ...`), Argo CD syncs and `kubectl get pods -n staging` shows the new pods. A change of a manifest alone is deployed by Argo CD without a build: two backend replicas in `overlays/staging/kustomization.yaml` scaled only staging.
- A tag: `gh release create` makes the tag, the workflow writes the branch production and Argo CD syncs the namespace production, `kubectl get pods -n production`.
- No backup in staging: `kubectl get cronjob -n staging` has no `todo-db-backup`, `kubectl get cronjob -n production` has it.
## Exercise 4.10

The code and the configuration of the project are in different repositories:

- code: this repository. The source code and the Dockerfiles of `todo_app`, `todo_backend` and `todo_cronjob`, and the workflows that build the images.
- configuration: [KubernetesProjectConfig](https://github.com/Villeh8/KubernetesProjectConfig). All the Kubernetes manifests of the project, the two environments as kustomize overlays, and the two Argo CD applications.

    code repository                                    configuration repository                         cluster
    commit to main -> project-staging.yaml builds   -> commit of the new tags to overlays/staging    -> Argo CD syncs the namespace staging
    tag            -> project-production.yaml builds -> commit of the new tags to overlays/production -> Argo CD syncs the namespace production

The Argo CD applications follow only the configuration repository. A change of the configuration itself (replicas, resources, environment variables) is a commit to that repository, and nothing needs to be built for it.

### How the code repository changes the configuration

The workflows check out the configuration repository with a deploy key, and commit the new image tags to it. A deploy key is an SSH key that works for one repository only: its public part is the deploy key of the configuration repository (with write access), and its private part is the secret `CONFIG_DEPLOY_KEY` of this repository. The key is not in git, and this repository itself is only read by the workflows. The configuration repository is public, so Argo CD needs no credentials to read it.

### What moved

The folders `base`, `overlays`, `project`, `todo_backup` and the `manifests` folders of the three apps, and the Argo CD applications (`argocd/` in the configuration repository). The tags of the earlier exercises show them in this repository.

The environments of the other branches (exercise 3.7) still work: the root `kustomization.yaml` takes the manifests from the main branch of the configuration repository (a remote base), and `main.yaml` deploys them as before with the code of the branch.

### Test

- A commit to main with a change in the code: the workflow builds the images and commits the tags to the configuration repository (`Staging: deploy ...`), and Argo CD deploys them to staging.
- A tag: the workflow commits the tags to `overlays/production` (`Production: deploy ...`), and Argo CD deploys them to production.
- A change of the configuration: a commit to the configuration repository, for example the number of replicas in `overlays/staging/kustomization.yaml`, is deployed without a build.
## Exercise 5.1

A custom resource `DummySite` and a controller that makes a copy of a website.

- The CRD `dummysites.stable.dwk` (`dummysite/manifests/crd.yaml`) has the property `spec.website_url`, a web address.
- The controller (`dummysite/controller/index.js`, Node.js without dependencies) watches the DummySites of all namespaces through the Kubernetes API. For every DummySite it fetches the page of `website_url` and creates, with server-side apply:
  - a ConfigMap `dummysite-NAME-html` that holds the page as `index.html`
  - a Deployment `dummysite-NAME` that runs nginx with the ConfigMap as its web root
  - a Service `dummysite-NAME` in front of it
- All three belong to the DummySite (owner reference), so deleting the DummySite deletes them. A changed `website_url` fetches the page again and updates the copy.
- The controller runs in the namespace `dummysite` with a ServiceAccount, a ClusterRole (read the DummySites, create and patch ConfigMaps, Services and Deployments) and a ClusterRoleBinding. Its image `villeh8/dummysite-controller:5.1` is built by `.github/workflows/dummysite-controller.yaml`.

### Run

    kubectl apply -f dummysite/manifests/namespace.yaml -f dummysite/manifests/crd.yaml
    kubectl wait --for=condition=Established crd/dummysites.stable.dwk --timeout=60s
    kubectl apply -f dummysite/manifests/serviceaccount.yaml -f dummysite/manifests/clusterrole.yaml -f dummysite/manifests/clusterrolebinding.yaml
    kubectl apply -f dummysite/manifests/deployment.yaml
    kubectl apply -f dummysite/manifests/dummysite.yaml

### Test

    kubectl -n dummysite get dummysites,configmaps,deployments,services,pods
    kubectl -n dummysite port-forward service/dummysite-example 8080:80
    curl localhost:8080

`dummysite.yaml` copies https://example.com/, and `wikipedia.yaml` copies https://en.wikipedia.org/wiki/Kubernetes. Deleting a DummySite removes its copy:

    kubectl delete -f dummysite/manifests/dummysite.yaml
    kubectl -n dummysite get configmaps,deployments,services

### Notes

- The copy gets a `<base>` tag with the address of the original page, so its stylesheets, scripts and images still load from the original website. The links inside the page also point to the original.
- A ConfigMap holds at most 1 MiB, so the controller refuses pages bigger than 900 KiB.
- The page is fetched when a DummySite is created or changed, not on a schedule.
- The copy is only inside the cluster, the test uses `port-forward`.
