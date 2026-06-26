#!/usr/bin/env bash
# Build all judge language images
# Usage: ./judge/build-images.sh [--no-cache]

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
IMAGES_DIR="$SCRIPT_DIR/images"

LANGUAGES=(cpp c java python node)

echo "Building JUST-CODE judge images..."

for lang in "${LANGUAGES[@]}"; do
  echo ""
  echo "--- Building justcode-judge-${lang} ---"
  docker build \
    "$@" \
    -t "justcode-judge-${lang}" \
    "$IMAGES_DIR/$lang"
  echo "justcode-judge-${lang} built successfully"
done

echo ""
echo "All judge images built successfully!"
echo ""
echo "Images:"
docker images --filter "reference=justcode-judge-*" --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}"
