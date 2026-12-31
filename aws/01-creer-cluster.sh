#!/bin/bash
# Creation du cluster EKS (a lancer dans AWS CloudShell). Attention : payant.
set -euo pipefail
export AWS_DEFAULT_REGION=us-east-1
cd "$(dirname "$0")"

CLUSTER_ROLE=$(aws iam list-roles --query "Roles[?contains(RoleName,'LabEksClusterRole')].Arn" --output text)
NODE_ROLE=$(aws iam get-role --role-name LabRole --query Role.Arn --output text)
SUBNETS=$(aws ec2 describe-subnets --filters Name=default-for-az,Values=true --query "Subnets[?AvailabilityZone!='us-east-1e'] | [:3].SubnetId" --output text | tr '\t' ',')

aws eks create-cluster --name hospital --kubernetes-version 1.36 --role-arn "$CLUSTER_ROLE" \
  --resources-vpc-config subnetIds="$SUBNETS" --upgrade-policy supportType=STANDARD \
  --query cluster.status --output text
aws eks wait cluster-active --name hospital

aws eks create-nodegroup --cluster-name hospital --nodegroup-name nodes \
  --node-role "$NODE_ROLE" --subnets $(echo "$SUBNETS" | tr ',' ' ') \
  --instance-types t3.large --disk-size 20 \
  --scaling-config minSize=2,maxSize=2,desiredSize=2 \
  --query nodegroup.status --output text
aws eks wait nodegroup-active --cluster-name hospital --nodegroup-name nodes
aws eks update-kubeconfig --name hospital

# Le driver EBS doit pouvoir lire le role IAM du node : hop limit a 2
for i in $(aws ec2 describe-instances --filters Name=tag:eks:cluster-name,Values=hospital Name=instance-state-name,Values=running --query "Reservations[].Instances[].InstanceId" --output text); do
  aws ec2 modify-instance-metadata-options --instance-id "$i" --http-put-response-hop-limit 2 --http-tokens required --query InstanceId --output text
done

aws eks create-addon --cluster-name hospital --addon-name aws-ebs-csi-driver --query addon.status --output text
aws eks wait addon-active --cluster-name hospital --addon-name aws-ebs-csi-driver
kubectl apply -f storageclass.yaml
kubectl get nodes
