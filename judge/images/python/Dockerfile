FROM python:3.12-alpine

# Create non-root user
RUN adduser -D -s /sbin/nologin judge

# Create sandbox working directory
RUN mkdir /sandbox && chown judge:judge /sandbox

WORKDIR /sandbox

USER judge
