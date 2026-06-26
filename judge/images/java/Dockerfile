FROM eclipse-temurin:21-jdk-alpine

# Create non-root user
RUN adduser -D -s /sbin/nologin judge

# Create sandbox working directory
RUN mkdir /sandbox && chown judge:judge /sandbox

WORKDIR /sandbox

USER judge
