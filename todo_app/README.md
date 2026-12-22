# Todo app

A web server that prints its port on startup. Set the port with the `PORT` environment variable (default 3000).

## Run

    k3d cluster create --port 8082:30080@agent:0 -p 8081:80@loadbalancer --agents 2
    kubectl apply -f manifests/