FROM alpine:3.19

# Install GCC for C (same image as C++, different entry)
RUN apk add --no-cache gcc libc-dev musl-dev

# Create non-root user
RUN adduser -D -s /sbin/nologin judge

# Create sandbox working directory
RUN mkdir /sandbox && chown judge:judge /sandbox

WORKDIR /sandbox

USER judge
