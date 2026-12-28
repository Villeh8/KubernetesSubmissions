# DummySite

A custom resource `DummySite` and a controller that copies the website in `spec.website_url`. For each DummySite the controller creates a ConfigMap, an nginx Deployment and a Service.

## Run

From the repository root:

    kubectl apply -f dummysite/manifests/namespace.yaml -f dummysite/manifests/crd.yaml
    kubectl wait --for=condition=Established crd/dummysites.stable.dwk --timeout=60s
    kubectl apply -f dummysite/manifests/serviceaccount.yaml -f dummysite/manifests/clusterrole.yaml -f dummysite/manifests/clusterrolebinding.yaml
    kubectl apply -f dummysite/manifests/deployment.yaml
    kubectl apply -f dummysite/manifests/dummysite.yaml

## Test

    kubectl -n dummysite port-forward service/dummysite-example 8080:80
    curl localhost:8080
