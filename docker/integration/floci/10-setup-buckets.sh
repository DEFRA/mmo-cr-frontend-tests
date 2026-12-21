#!/bin/bash
# Creates the integration buckets when the S3 emulator starts.
set -euo pipefail

for BUCKET in "${REFERENCE_DATA_BUCKET}" mmo-cr-catch-recording-artifacts; do
  aws s3api create-bucket --bucket "$BUCKET" \
    --create-bucket-configuration "LocationConstraint=${AWS_DEFAULT_REGION}"
  aws s3api put-bucket-versioning --bucket "$BUCKET" \
    --versioning-configuration Status=Enabled
done
