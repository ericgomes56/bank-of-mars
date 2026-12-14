# Deployment

## Compose

Use Docker Compose v2 with optional env-file support. Copy .env.example to .env, set the passwords and any AI credentials you want, then run `docker compose up --build -d --wait`. Open https://localhost:8443 and select Explore demo banking. The app creates a development certificate in the bank-data volume. Export it with `docker compose cp bank:/data/tls/dev.crt ./dev.crt` and verify readiness with `curl --cacert dev.crt https://localhost:8443/readyz`. For a trusted browser experience, install a customer-issued certificate with a matching SAN, or explicitly trust the development certificate in your isolated browser profile.

The database accepts Unix socket connections only from the Compose services. To supply your own TLS files, bind-mount the containing directory read-only into the bank container, set TLS_CERT_PATH and TLS_KEY_PATH and ensure the non-root UID can read the files. Set HEALTH_TLS_NAME to a certificate SAN and HEALTH_CA_PATH to its issuing CA for the Compose readiness check.

## Kubernetes

Use a cluster with dynamic persistent storage. First create the namespace, provision credentials and certificates, and then install the workload. The single manifest also creates the namespace for a credential-free demo.

```sh
kubectl apply -f kubernetes/manifests/namespace.yaml
kubectl create secret generic bank-of-mars-ai -n bank-of-mars \
  --from-file=OPENAI_API_KEY=./openai-api-key.txt \
  --from-file=ADMIN_PASSWORD=./admin-password.txt
kubectl apply -f https://raw.githubusercontent.com/ericgomes56/bank-of-mars/main/kubernetes/bank-of-mars.yaml
kubectl rollout status -n bank-of-mars deploy/bank-of-mars
kubectl get svc bank-of-mars -n bank-of-mars -w
```

Create password files without a trailing newline. For customer access add CUSTOMER_PASSWORD. After changing a Secret, restart the deployment. Keep these files outside the repository. Use the LoadBalancer's EXTERNAL-IP or hostname on HTTPS port 443. Default development certificates cover localhost only. Use a matching certificate for the external hostname.

## Helm and customer certificates

```sh
kubectl create namespace bank-of-mars
kubectl create secret tls bank-tls -n bank-of-mars --cert=server-chain.pem --key=server-key.pem
helm upgrade --install bank-of-mars helm/bank-of-mars -n bank-of-mars --set tlsSecret=bank-tls
```

With cert-manager installed and a working ClusterIssuer, use `--set certificate.enabled=true,tlsSecret=bank-tls,certificate.issuer=my-issuer,certificate.dnsName=bank.example.com`. Point DNS at the service and restart the pod after certificate rotation. To terminate at an NGINX Ingress, set `ingress.enabled=true,ingress.host=bank.example.com,ingress.secret=bank-edge-tls,serviceType=ClusterIP,https=false`. Provision the edge Secret first. Restrict direct access to the internal HTTP service. For other cloud load balancers, configure the controller's TLS listener and target the internal HTTP port. Secure session cookies require an HTTPS browser origin.

EKS, GKE and AKS require the platform's Service controller, storage class and appropriate quota. For OpenShift, use the project-assigned supplemental group (`--set fsGroup=<group>`) or omit fsGroup with `--set fsGroup=null` to let the SCC supply it. The image supports a non-root UID with writable mounted storage. For Kind use port forwarding. Minikube also supports minikube tunnel.

```sh
kubectl port-forward -n bank-of-mars svc/bank-of-mars 8443:443
```

## Uninstall

For Compose use `docker compose down`. Add `-v` only when all synthetic data and development TLS files should be erased. For Helm use `helm uninstall bank-of-mars -n bank-of-mars`. For raw manifests use `kubectl delete -f kubernetes/bank-of-mars.yaml` only in a dedicated namespace. That command deletes the namespace and its contents, including the PVC and Secrets.
