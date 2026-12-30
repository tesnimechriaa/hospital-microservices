pipeline {
  agent any

  environment {
    SERVICES = 'api-gateway ms-patients ms-rendezvous ms-pharmacie frontend'
    TAG = "${BUILD_NUMBER}"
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
  }

  post {
    success { echo 'Images construites et verifiees' }
    failure { echo 'Pipeline arrete : regarder les logs' }
  }
}