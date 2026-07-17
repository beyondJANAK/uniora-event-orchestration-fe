#!/usr/bin/env bash
# ════════════════════════════════════════════════════════════════════════════
#  Frontend deploy script (this repo ONLY — the backend repo has its own).
#
#  Pulls the latest frontend code from GitHub and (re)deploys the frontend
#  stack (Next.js + Caddy) with docker compose.
#
#  Requires the backend stack to be running first — it creates the shared
#  docker network "uniora-network" that this stack joins.
#
#  Usage:  deploy/deploy.sh            # deploys origin/staging
#          DEPLOY_BRANCH=dev deploy/deploy.sh
# ════════════════════════════════════════════════════════════════════════════
set -euo pipefail

BRANCH="${DEPLOY_BRANCH:-staging}"
FRONTEND_DIR="${UNIORA_FRONTEND_DIR:-/opt/uniora/uniora-event-orchestration-fe}"

log() { echo "[frontend-deploy $(date +%H:%M:%S)] $*"; }

log "Pulling frontend @ origin/$BRANCH"
git -C "$FRONTEND_DIR" fetch origin
git -C "$FRONTEND_DIR" reset --hard "origin/$BRANCH"

if ! docker network inspect uniora-network >/dev/null 2>&1; then
  log "ERROR: docker network 'uniora-network' not found — start the backend stack first"
  exit 1
fi

log "Deploying frontend stack (frontend + caddy)"
cd "$FRONTEND_DIR"
docker compose up -d --build

log "Pruning dangling images"
docker image prune -f >/dev/null

log "Done. Frontend containers:"
docker compose ps --format 'table {{.Name}}\t{{.Status}}'
