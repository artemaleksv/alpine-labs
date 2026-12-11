#!/usr/bin/env bash
set -euo pipefail
if [[ $# -ne 1 || ! -f "$1" ]]; then
  echo 'Usage: check-types.sh <pg-lsn tarball>' >&2
  exit 2
fi
tarball="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
source_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
consumer="$(mktemp -d)"
trap 'rm -rf "$consumer"' EXIT
cd "$consumer"
npm install --offline --ignore-scripts --no-audit --no-fund "$tarball" >/dev/null
cp "$source_dir/consumer-types.mts" .
tsc --noEmit --strict --target ES2022 --module NodeNext --moduleResolution NodeNext consumer-types.mts
printf '%s\n' 'Installed tarball: TypeScript contract passed.'
