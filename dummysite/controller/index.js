'use strict';

// The DummySite controller. For every DummySite it fetches the page of website_url and serves a copy of it with nginx.
// It talks to the Kubernetes API with fetch, there are no dependencies.

const fs = require('fs');

const GROUP = 'stable.dwk';
const VERSION = 'v1';
const LIST_PATH = `/apis/${GROUP}/${VERSION}/dummysites`;

const API = process.env.KUBE_API || 'https://kubernetes.default.svc';
const TOKEN_FILE = process.env.TOKEN_FILE || '/var/run/secrets/kubernetes.io/serviceaccount/token';
const NGINX_IMAGE = process.env.NGINX_IMAGE || 'nginx:1.27-alpine';
const RETRY_MS = Number(process.env.RETRY_SECONDS || 30) * 1000;
const WATCH_SECONDS = Number(process.env.WATCH_SECONDS || 240);
// A ConfigMap can hold 1 MiB
const MAX_PAGE_BYTES = 900 * 1024;
const MANAGER = 'dummysite-controller';

const log = (...args) => console.log(new Date().toISOString(), ...args);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const keyOf = (site) => `${site.metadata.namespace}/${site.metadata.name}`;

// An error that a retry cannot fix, the DummySite has to change first
class PermanentError extends Error {}

function headers(extra = {}) {
  // The token is read every time, Kubernetes renews it
  const token = fs.readFileSync(TOKEN_FILE, 'utf8').trim();
  return { Authorization: `Bearer ${token}`, Accept: 'application/json', ...extra };
}

async function getJson(path) {
  const res = await fetch(`${API}${path}`, { headers: headers(), signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`GET ${path}: ${res.status} ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

// Server-side apply creates the object if it is missing and updates it if it is there
async function apply(path, object) {
  const res = await fetch(`${API}${path}?fieldManager=${MANAGER}&force=true`, {
    method: 'PATCH',
    headers: headers({ 'Content-Type': 'application/apply-patch+yaml' }),
    body: JSON.stringify(object),
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) {
    throw new Error(`${object.kind} ${object.metadata.name} was not applied: ${res.status} ${(await res.text()).slice(0, 300)}`);
  }
}

async function fetchPage(url) {
  const res = await fetch(url, {
    redirect: 'follow',
    signal: AbortSignal.timeout(20000),
    headers: {
      'User-Agent': 'dummysite-controller/1.0 (https://github.com/Villeh8/KubernetesSubmissions)',
      Accept: 'text/html,*/*',
    },
  });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return { html: await res.text(), finalUrl: res.url || url };
}

// The copy is served from another address, so the links in the page would not work. With a base tag
// the browser still loads the stylesheets, scripts and images from the original website.
function addBase(html, baseUrl) {
  if (/<base[\s>]/i.test(html)) return html;
  const tag = `<base href="${baseUrl.replace(/"/g, '%22')}">`;
  if (/<head(\s[^>]*)?>/i.test(html)) return html.replace(/<head(\s[^>]*)?>/i, (head) => head + tag);
  return tag + html;
}

function resourcesFor(site, page) {
  const { name, namespace, uid } = site.metadata;
  const id = `dummysite-${name}`;
  const labels = { 'app.kubernetes.io/name': id, 'app.kubernetes.io/managed-by': MANAGER };
  // The DummySite owns everything below, so Kubernetes removes it all when the DummySite is deleted
  const ownerReferences = [{ apiVersion: `${GROUP}/${VERSION}`, kind: 'DummySite', name, uid, controller: true }];
  const metadata = (objectName) => ({ name: objectName, namespace, labels, ownerReferences });

  return [
    {
      path: `/api/v1/namespaces/${namespace}/configmaps/${id}-html`,
      object: {
        apiVersion: 'v1',
        kind: 'ConfigMap',
        metadata: metadata(`${id}-html`),
        data: { 'index.html': page },
      },
    },
    {
      path: `/apis/apps/v1/namespaces/${namespace}/deployments/${id}`,
      object: {
        apiVersion: 'apps/v1',
        kind: 'Deployment',
        metadata: metadata(id),
        spec: {
          replicas: 1,
          selector: { matchLabels: { 'app.kubernetes.io/name': id } },
          template: {
            metadata: { labels: { 'app.kubernetes.io/name': id } },
            spec: {
              containers: [
                {
                  name: 'nginx',
                  image: NGINX_IMAGE,
                  ports: [{ containerPort: 80, protocol: 'TCP' }],
                  readinessProbe: { httpGet: { path: '/', port: 80 } },
                  resources: { requests: { cpu: '10m', memory: '16Mi' }, limits: { memory: '64Mi' } },
                  volumeMounts: [{ name: 'html', mountPath: '/usr/share/nginx/html', readOnly: true }],
                },
              ],
              volumes: [{ name: 'html', configMap: { name: `${id}-html` } }],
            },
          },
        },
      },
    },
    {
      path: `/api/v1/namespaces/${namespace}/services/${id}`,
      object: {
        apiVersion: 'v1',
        kind: 'Service',
        metadata: metadata(id),
        spec: {
          selector: { 'app.kubernetes.io/name': id },
          ports: [{ port: 80, targetPort: 80, protocol: 'TCP' }],
        },
      },
    },
  ];
}

async function reconcile(site) {
  const { name, namespace } = site.metadata;
  const url = site.spec && site.spec.website_url;
  if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) {
    throw new PermanentError(`website_url is missing or is not an http or https address: ${url}`);
  }

  log(`DummySite ${namespace}/${name}: fetching ${url}`);
  const { html, finalUrl } = await fetchPage(url);
  const page = addBase(html, finalUrl);
  if (Buffer.byteLength(page) > MAX_PAGE_BYTES) {
    throw new PermanentError(`the page is ${Buffer.byteLength(page)} bytes, too big for a ConfigMap (${MAX_PAGE_BYTES} at most)`);
  }

  for (const { path, object } of resourcesFor(site, page)) {
    await apply(path, object);
  }
  log(`DummySite ${namespace}/${name}: the copy of ${url} (${Buffer.byteLength(page)} bytes) is served by service dummysite-${name}`);
}

// One DummySite at a time. A DummySite that changes while it waits is handled once, with the newest version.
const latest = new Map();
const pending = new Set();
const retries = new Map();
let queue = Promise.resolve();

function enqueue(site) {
  const key = keyOf(site);
  clearTimeout(retries.get(key));
  retries.delete(key);
  latest.set(key, site);
  if (pending.has(key)) return;
  pending.add(key);
  queue = queue.then(() => handle(key));
}

function forget(key) {
  clearTimeout(retries.get(key));
  retries.delete(key);
  if (latest.delete(key)) log(`DummySite ${key} is gone, Kubernetes removes what belonged to it`);
}

async function handle(key) {
  pending.delete(key);
  const site = latest.get(key);
  if (!site) return;
  try {
    await reconcile(site);
  } catch (err) {
    log(`DummySite ${key}: ${err.message}`);
    if (!(err instanceof PermanentError)) {
      log(`DummySite ${key}: trying again in ${RETRY_MS / 1000} seconds`);
      retries.set(key, setTimeout(() => latest.has(key) && enqueue(latest.get(key)), RETRY_MS));
    }
  }
}

let resourceVersion = null;

// Reads the events of the DummySites until the server ends the watch
async function watch() {
  const query = `watch=true&allowWatchBookmarks=true&timeoutSeconds=${WATCH_SECONDS}&resourceVersion=${resourceVersion}`;
  const res = await fetch(`${API}${LIST_PATH}?${query}`, {
    headers: headers(),
    signal: AbortSignal.timeout((WATCH_SECONDS + 30) * 1000),
  });
  if (!res.ok) {
    const err = new Error(`watch: ${res.status} ${(await res.text()).slice(0, 300)}`);
    err.gone = res.status === 410;
    throw err;
  }
  const decoder = new TextDecoder();
  let buffer = '';
  for await (const chunk of res.body) {
    buffer += decoder.decode(chunk, { stream: true });
    let newline;
    while ((newline = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (!line) continue;
      const event = JSON.parse(line);
      if (event.type === 'ERROR') {
        const err = new Error(`watch: ${event.object.code} ${event.object.message}`);
        err.gone = event.object.code === 410;
        throw err;
      }
      if (event.object.metadata && event.object.metadata.resourceVersion) {
        resourceVersion = event.object.metadata.resourceVersion;
      }
      if (event.type === 'ADDED' || event.type === 'MODIFIED') enqueue(event.object);
      if (event.type === 'DELETED') forget(keyOf(event.object));
    }
  }
}

async function run() {
  let failures = 0;
  for (;;) {
    try {
      if (resourceVersion === null) {
        const list = await getJson(LIST_PATH);
        const existing = new Set(list.items.map(keyOf));
        for (const key of [...latest.keys()]) if (!existing.has(key)) forget(key);
        list.items.forEach(enqueue);
        resourceVersion = list.metadata.resourceVersion;
        log(`${list.items.length} DummySites found, watching for changes`);
      }
      await watch();
      failures = 0;
      await sleep(1000);
    } catch (err) {
      if (err.gone) resourceVersion = null;
      failures += 1;
      log(`${err.message}`);
      await sleep(Math.min(1000 * 2 ** failures, 30000));
    }
  }
}

process.on('SIGTERM', () => process.exit(0));
process.on('SIGINT', () => process.exit(0));
log(`DummySite controller started, the API is ${API}`);
run().catch((err) => {
  log(`fatal: ${err.stack}`);
  process.exit(1);
});
