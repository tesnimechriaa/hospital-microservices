FROM aquasec/trivy:0.69.3 AS trivy
FROM docker:cli AS docker

FROM jenkins/jenkins:lts-jdk21
USER root
COPY --from=trivy /usr/local/bin/trivy /usr/local/bin/trivy
COPY --from=docker /usr/local/bin/docker /usr/local/bin/docker
COPY --from=docker /usr/local/libexec/docker/cli-plugins/docker-buildx /usr/local/libexec/docker/cli-plugins/docker-buildx
RUN jenkins-plugin-cli --plugins workflow-aggregator git credentials-binding pipeline-stage-view