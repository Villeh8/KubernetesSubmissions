# Monitoring

Prometheus (metrics), Loki (logs), Alloy through k8s-monitoring (collects the pod logs) and Grafana, installed with Helm in the namespace `monitoring`. The values files in this folder are from the course material.

    helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
    helm repo add grafana https://grafana.github.io/helm-charts
    helm repo update
    kubectl create namespace monitoring
    helm upgrade --install prom prometheus-community/prometheus -n monitoring --create-namespace --values monitoring/prom-values.yaml
    helm upgrade --install loki grafana/loki -n monitoring --values monitoring/loki-values.yaml
    helm upgrade --install k8smon grafana/k8s-monitoring -n monitoring --values monitoring/k8smon-values.yaml
    helm upgrade --install grafana grafana/grafana -n monitoring --values monitoring/grafana-values.yaml

Open Grafana with `kubectl port-forward -n monitoring svc/grafana 3000:80` and log in at http://localhost:3000 (admin / admin, a local default).

Todos that the backend refused, in Explore with the Loki data source:

    {namespace="project"} |= "todo rejected"