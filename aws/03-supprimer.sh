#!/bin/bash
# Suppression complete. L'ordre est important : Load Balancers et disques AVANT le cluster.
set -euo pipefail
export AWS_DEFAULT_REGION=us-east-1

kubectl delete application hospital -n argocd --ignore-not-found
kubectl delete namespace hospital monitoring argocd --ignore-not-found

volumes() { aws ec2 describe-volumes --filters Name=tag-key,Values=kubernetes.io/created-for/pvc/name --query "Volumes[].VolumeId" --output text; }
lbs() { aws elb describe-load-balancers --query "LoadBalancerDescriptions[].LoadBalancerName" --output text; }
while [ -n "$(volumes)$(lbs)" ]; do echo "Attente de la suppression des disques et Load Balancers..."; sleep 15; done

aws eks delete-nodegroup --cluster-name hospital --nodegroup-name nodes --query nodegroup.status --output text
aws eks wait nodegroup-deleted --cluster-name hospital --nodegroup-name nodes
aws eks delete-cluster --name hospital --query cluster.status --output text
aws eks wait cluster-deleted --name hospital
echo "Tout est supprime (les images restent dans ECR)."
