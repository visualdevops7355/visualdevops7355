#!/usr/bin/env bash
# Check only this known preview in a clean build folder. The ephemeral signer is not a trusted publisher.
set -euo pipefail
mkdir -p artifacts
gh api "repos/$GITHUB_REPOSITORY/actions/artifacts/18412217517/zip" > win.zip
echo '482fc220c62d1801b083d24602ff6dff4f67d22fa5aad0b32f95ee6aced1e4da  win.zip' | sha256sum -c -
file=Velora-0.24.0-Setup-x64.exe
unzip -p win.zip "$file" > "artifacts/$file"
osslsigncode extract-signature -pem -in "artifacts/$file" -out installer.p7b
openssl pkcs7 -in installer.p7b -print_certs -out test-only.pem
openssl x509 -in test-only.pem -subject -noout | grep -F 'Velora Preview Test Only'
osslsigncode verify -CAfile test-only.pem -in "artifacts/$file"
sha256sum "artifacts/$file"
