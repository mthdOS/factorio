#!/bin/sh
# Serves one pinned open-weight model on localhost. Flags are from the Laguna S 2.1 model card.
# MODEL_REVISION must be a commit hash, so eval results compare like with like.
set -eu
exec vllm serve poolside/Laguna-S-2.1 \
  --revision "${MODEL_REVISION:?set the model commit hash}" \
  --host 127.0.0.1 --port 8000 \
  --tensor-parallel-size 4 \
  --tool-call-parser poolside_v1 --reasoning-parser poolside_v1 --enable-auto-tool-choice
