FROM alpine:3.19

# Install GCC/G++ 13 (available as gcc in Alpine)
RUN apk add --no-cache gcc g++ libc-dev

# Create non-root user
RUN adduser -D -s /sbin/nologin judge

# Create sandbox working directory
RUN mkdir /sandbox && chown judge:judge /sandbox

WORKDIR /sandbox

USER judge
