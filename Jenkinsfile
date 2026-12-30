pipeline {
  agent any

  environment {
    SERVICES = 'api-gateway ms-patients ms-rendezvous ms-pharmacie frontend'
    TAG = "${BUILD_NUMBER}"
    AWS_DEFAULT_REGION = 'us-east-1'
  }

  stages {
    stage('Build') {
      steps {
        sh '''
          for s in $SERVICES; do
            docker build -f $s/Dockerfile -t hospital/$s:$TAG .
          done
        '''
      }
    }

    stage('Scan Trivy') {
      steps {
        sh '''
          for s in $SERVICES; do
            trivy image --scanners vuln --severity CRITICAL --exit-code 1 --no-progress hospital/$s:$TAG
          done
        '''
      }
    }

    stage('Push ECR') {
      steps {
        withCredentials([string(credentialsId: 'aws', variable: 'AWS_CREDS')]) {
          sh '''
            set +x
            C=$(printf '%s' "$AWS_CREDS" | tr -d '[:space:]')
            T=${C##*aws_access_key_id=}
            export AWS_ACCESS_KEY_ID=${T%%aws_secret_access_key=*}
            T=${C##*aws_secret_access_key=}
            export AWS_SECRET_ACCESS_KEY=${T%%aws_session_token=*}
            export AWS_SESSION_TOKEN=${C##*aws_session_token=}

            AWS="docker run --rm -e AWS_ACCESS_KEY_ID -e AWS_SECRET_ACCESS_KEY -e AWS_SESSION_TOKEN -e AWS_DEFAULT_REGION amazon/aws-cli"
            ACCOUNT=$($AWS sts get-caller-identity --query Account --output text)
            REGISTRY=$ACCOUNT.dkr.ecr.$AWS_DEFAULT_REGION.amazonaws.com
            $AWS ecr get-login-password | docker login --username AWS --password-stdin $REGISTRY
            for s in $SERVICES; do
              docker tag hospital/$s:$TAG $REGISTRY/hospital/$s:$TAG
              N=0; until docker push -q $REGISTRY/hospital/$s:$TAG; do N=$((N+1)); [ $N -lt 8 ] || exit 1; sleep 10; done
            done
            docker logout $REGISTRY
          '''
        }
      }
    }
  }

  post {
    success { echo 'Images construites, verifiees et publiees sur ECR' }
    failure { echo 'Pipeline arrete : regarder les logs' }
  }
}
