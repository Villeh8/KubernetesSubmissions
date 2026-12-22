# Todo app

Shows a random picture from Lorem Picsum. The picture is cached on a persistent volume and replaced after 10 minutes.

The page has an input field (max 140 characters), a Send button that does not send anything yet, and a list of hardcoded todos.

## Run

Needs the volume from ../persistentvolumes and the Ingress setup from the earlier exercises.

    kubectl apply -f manifests/

Then open http://localhost:8081

Testing a crash (enabled by `ENABLE_SHUTDOWN` in the deployment): `curl -X POST localhost:8081/shutdown`