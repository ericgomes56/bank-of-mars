# Bank of Mars

A standalone synthetic banking application for Aqua Secure AI demonstrations and customer proof-of-value workshops. Explore a shared customer account, move simulated funds, manage a card, inspect spending, and exercise AI workload policies through an HTTPS request simulator.

![Bank of Mars account overview](docs/screenshots/overview.png)

## Start a demo

```sh
git clone https://github.com/ericgomes56/bank-of-mars.git
cd bank-of-mars
docker compose up -d --build --wait
```

Open **https://localhost:8443** and select **Explore demo banking**. The first launch generates a local self-signed certificate. Demo mode runs offline after the images have been built. All sessions share one synthetic workspace. Configure passwords and disable guest access before exposing a private workshop to a wider audience.

| Mode | Access | Behavior |
|---|---|---|
| Demo | Guest or signed-in user | Simulated AI responses, local model inventory, no API charges |
| Live | Password-authenticated customer or admin | Real HTTPS discovery and inference using server-side provider configuration |

To enable sign-in, copy .env.example to .env, set ADMIN_PASSWORD or CUSTOMER_PASSWORD, then rerun Compose. Use username admin or customer respectively. Configure OPENAI_API_KEY to enable OpenAI calls. Administration provides provider defaults, model policy, request history and a demo reset.

## Architecture

```mermaid
flowchart LR
  Browser[React banking workspace] -->|HTTPS| App[Node.js banking API]
  App --> Store[(SQLite PVC or PostgreSQL)]
  App --> Lab[AI request simulator]
  Lab --> Demo[Local fixtures]
  Lab -->|Verified HTTPS| Provider[Configured model provider]
  Enforcer[Aqua Enforcer] -. observes workload .-> App
```

The non-root image serves the frontend and backend on one TLS port. Compose includes PostgreSQL. The single Kubernetes manifest uses SQLite on a persistent volume. Sessions expire after eight hours. See the [architecture](docs/architecture.md).

## Kubernetes

```sh
kubectl apply -f https://raw.githubusercontent.com/ericgomes56/bank-of-mars/main/kubernetes/bank-of-mars.yaml
kubectl rollout status -n bank-of-mars deploy/bank-of-mars
kubectl get svc bank-of-mars -n bank-of-mars
```

Use the LoadBalancer address on port 443 with a matching customer certificate. For local access, run `kubectl port-forward -n bank-of-mars svc/bank-of-mars 8443:443`. To supply an AI key, create the namespace first and then create the optional Secret before starting the deployment.

```sh
kubectl create secret generic bank-of-mars-ai \
  --from-file=OPENAI_API_KEY=./openai-api-key.txt \
  --from-file=ADMIN_PASSWORD=./admin-password.txt \
  -n bank-of-mars
```

For Helm, run `helm upgrade --install bank-of-mars ./helm/bank-of-mars -n bank-of-mars --create-namespace`. The [deployment guide](docs/deployment.md) covers TLS Secrets, cert-manager, Ingress, OpenShift, managed clusters, local clusters and database configuration.

## Demonstrate AI workload visibility

1. Open **AI Security Lab**. Select a provider, model, operating mode and predefined scenario.
2. Send a sensitive-data fixture. Inspect the redacted request, response, duration, token count and request ID. Run the same fixture in Live mode to generate provider traffic.
3. In **Administration**, change the application policy between audit and enforce. Repeat the unauthorized-model fixture and compare the outcomes.
4. Verify any Aqua event separately in the customer’s Aqua console using workload identity and time. Provider errors, simulated results and application decisions have explicit source labels.

![AI Security Lab request details](docs/screenshots/lab.png)

OpenAI supports Responses and Chat Completions, with model IDs discovered at runtime. Azure OpenAI, Anthropic, Gemini, Ollama, vLLM and custom compatible endpoints have configurable adapters. See [AI configuration](docs/ai-configuration.md), the [walkthrough](docs/secure-ai-demo.md) and the [mobile screenshot](docs/screenshots/mobile.png).

## Development and release

Use Node.js 24 and OpenSSL. Run `npm ci && npm test && npm run build && npm start`. Generated SQLite and TLS files live under .data. To run browser checks, point TEST_URL at a disposable instance with Chrome installed and run `node tests/browser.mjs`. TEST_ADMIN_PASSWORD enables administrative checks. The suite modifies synthetic data.

GitHub Actions tests the app, scans secrets and the image with Trivy, and builds AMD64 and ARM64 GHCR images with SPDX SBOM attestations. The image version comes from package.json. Maintain the matching chart and regenerate raw manifests using scripts/manifests.sh when releasing.

## Troubleshooting and removal

For browser trust errors, model access, pending services or provisioning failures, see [troubleshooting](docs/troubleshooting.md). Stop Compose with `docker compose down`. Use `helm uninstall bank-of-mars -n bank-of-mars` for Helm. For an isolated manifest installation, `kubectl delete -f kubernetes/bank-of-mars.yaml` deletes the entire demo namespace and its data.

Mars imagery is credited to NASA/JPL/Malin Space Science Systems. [Mars 2003](https://science.nasa.gov/photojournal/mars-2003/). Bank of Mars is an independent demo project. Aqua controls and telemetry require a separately configured Aqua deployment.
