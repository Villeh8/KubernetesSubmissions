# todo_cronjob

A CronJob that adds the todo "Read <URL>" every hour, where the URL is a random Wikipedia article. The article comes from the `Location` header of the redirect that `https://en.wikipedia.org/wiki/Special:Random` answers with. The todo is created through the todo backend.

If the backend refuses the text (for example because the address is too long for a todo), the job picks another article, up to `MAX_ATTEMPTS` times. If something else goes wrong, the job fails and Kubernetes retries it (`backoffLimit: 2`).

Run it once without waiting for the hour:

    kubectl create job --from=cronjob/todo-cronjob todo-cronjob-test -n project

## Configuration

All settings are environment variables from the ConfigMap `todo-cronjob-config`, and the job stops at startup if one is missing.

| Variable | Meaning |
| --- | --- |
| `RANDOM_ARTICLE_URL` | The address that redirects to a random article |
| `BACKEND_URL` | Where the todo is created (`todo-backend-svc`, port 2345) |
| `REQUEST_TIMEOUT_SECONDS` | Timeout of each request |
| `MAX_ATTEMPTS` | How many articles to try if the backend refuses the todo |
| `USER_AGENT` | Sent to Wikipedia, which asks clients to identify themselves |