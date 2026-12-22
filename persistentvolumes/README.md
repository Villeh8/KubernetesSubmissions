# Persistent volumes

Cluster-level storage shared by ping-pong and log output (a local volume on the `k3d-k3s-default-agent-0` node).

## Setup

    docker exec k3d-k3s-default-agent-0 sh -c "mkdir -p /tmp/kube && chmod 777 /tmp/kube"
    kubectl apply -f persistentvolumes/