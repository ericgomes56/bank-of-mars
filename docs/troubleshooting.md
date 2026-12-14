# Troubleshooting

| Symptom | Check |
|---|---|
| Browser certificate warning | The local certificate is self-signed. Trust it for the demo host or install a certificate with the correct SAN and CA chain. |
| Live mode unavailable | Sign out of the guest session. Sign in using a configured customer or admin password. |
| 401 or 403 from provider | Check the key, provider endpoint and model access. Restart the workload after updating Secrets. |
| Quota or rate limit | Check provider billing or retry later. Select Demo explicitly to continue offline. |
| Model listed but request rejected | Choose a supported text model, omit temperature, or select the matching OpenAI endpoint. Azure uses deployment names. |
| Endpoint pending | Check the cloud load balancer controller, quota and firewall. Use port-forward for local testing. |
| Pod pending | Inspect PVC events and the provisioner. Select a working storage class. |
| ImagePullBackOff | Check the release tag, GHCR package visibility and image pull credentials. |
| Application readiness fails | Check database connectivity, volume permissions and certificate/key paths. |
| No Aqua telemetry | Confirm enforcer health, scope, policy mode and time window independently. Only Live sends outbound model traffic. |

## Validation scope

The implementation was exercised with PostgreSQL under Docker Compose, a persistent SQLite deployment in Kind, and a separate Helm installation using a supplied TLS Secret. Chrome browser checks covered login, transfers, history, card freeze/unfreeze, analytics, profile changes, assistant responses, lab fixtures, application policy, reset, mobile navigation and theme switching. TLS 1.2 and 1.3 were checked locally. OpenAI discovery, Responses, Chat Completions, unavailable models and quota handling were tested against mocked provider replies. Live provider credentials, customer Aqua telemetry, managed cloud clusters, OpenShift routing and cert-manager issuance were unavailable for this validation.
