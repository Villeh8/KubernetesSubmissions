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