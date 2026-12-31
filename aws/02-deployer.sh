#!/bin/bash
# Deploiement de l'application et du monitoring sur EKS (Helm doit etre installe)
set -euo pipefail
export AWS_DEFAULT_REGION=us-east-1
cd "$(dirname "$0")"
REG=$(aws sts get-caller-identity --query Account --output text).dkr.ecr.us-east-1.amazonaws.com

helm upgrade --install argocd oci://ghcr.io/argoproj/argo-helm/argo-cd -n argocd --create-namespace \
  --set dex.enabled=false --set notifications.enabled=false --set 'configs.params.server\.insecure=true'
kubectl rollout status deployment/argocd-server -n argocd

kubectl apply -f - <<EOF
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: hospital
  namespace: argocd
spec:
  project: default
  source:
    repoURL: https://github.com/tesnimechriaa/hospital-microservices.git
    targetRevision: main
    path: helm/hospital
    helm:
      parameters:
        - name: image.registry
          value: $REG/hospital
        - name: frontend.serviceType
          value: LoadBalancer
  destination:
    server: https://kubernetes.default.svc
    namespace: hospital
  syncPolicy:
    automated:
      prune: true
      selfHeal: true
    syncOptions:
      - CreateNamespace=true
EOF

helm upgrade --install prometheus oci://ghcr.io/prometheus-community/charts/prometheus -n monitoring --create-namespace \
  --version 31.0.2 --set alertmanager.enabled=false --set prometheus-pushgateway.enabled=false
helm upgrade --install grafana oci://ghcr.io/grafana-community/helm-charts/grafana -n monitoring \
  --version 14.8.0 --set service.type=LoadBalancer -f ../monitoring/grafana-values.yaml

echo "Adresses publiques (attendre 3 a 5 minutes) :"
kubectl get svc frontend -n hospital || true
kubectl get svc grafana -n monitoring
