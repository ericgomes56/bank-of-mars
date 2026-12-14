#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
cat > kubernetes/manifests/namespace.yaml <<'YAML'
apiVersion: v1
kind: Namespace
metadata:
  name: bank-of-mars
YAML
helm template bank-of-mars helm/bank-of-mars -n bank-of-mars > kubernetes/manifests/application.yaml
cat kubernetes/manifests/namespace.yaml kubernetes/manifests/application.yaml > kubernetes/bank-of-mars.yaml
