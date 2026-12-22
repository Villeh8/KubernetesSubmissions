# Ping-pong

Responds to GET /pingpong with `pong N`, where N is a counter kept in memory that increases on every request.

## Run

    kubectl apply -f manifests/
    kubectl apply -f ../log_output/manifests/

The Ingress is shared with Log output and is defined in `log_output/manifests/ingress.yaml`. Then open http://localhost:8081/pingpong

The reader also shows `Ping / Pongs: N`, read from `pingpong.txt` on a persistent volume shared with ping-pong (see ../persistentvolumes).