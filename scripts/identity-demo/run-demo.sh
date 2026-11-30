#!/usr/bin/env bash
# Live demo of the story a–o (exercise "The Finished, Tested ERP"), Admin & Identity setup.
# Runbook: src/features/admin-identity/docs/demo-step-a.md
#
#   bash scripts/identity-demo/run-demo.sh            fresh database, build, start, set up, check
#   bash scripts/identity-demo/run-demo.sh --no-build  same, but reuse the last build (faster)
#
# 1. fresh PostgreSQL in Docker and all migrations
# 2. build and start the shop with the demo configuration
# 3. identity reset, then one demo account with every module's staff role
# 4. check that every module accepts the demo account, then open the browser
# The app keeps running until Ctrl+C; the database is removed then.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
envfile="$here/.env.demo"

# First run: create .env.demo (ignored by Git) with random passwords. The
# database is new on every run, so any passwords work.
if [ ! -f "$envfile" ]; then
  gen() { node -e "console.log(require('crypto').randomBytes(9).toString('base64url'))"; }
  sed -e "s#^IDENTITY_TEST_PASSWORD=.*#IDENTITY_TEST_PASSWORD=Test-$(gen)#" \
      -e "s#^DEMO_PASSWORD=.*#DEMO_PASSWORD=Demo-$(gen)#" \
      "$here/demo.env.example" > "$envfile"
  echo "== Created scripts/identity-demo/.env.demo"
fi
set -a; . "$envfile"; set +a
: "${IDENTITY_TEST_PASSWORD:?set it in .env.demo}" "${DEMO_PASSWORD:?set it in .env.demo}"
DEMO_EMAIL="${DEMO_EMAIL:-demo@test.local}"
PORT="${PORT:-3100}"
BASE="http://localhost:$PORT"
DB_PORT=55435

cd "$root"
echo "== Shop checkout: $(git branch --show-current) @ $(git log --oneline -1)"

# Dependencies and the browser for the setup script (quick when present).
if [ ! -d node_modules/.pnpm ]; then
  echo "== Installing dependencies (first run, a few minutes)"
  npx -y pnpm@12.14.0 install --frozen-lockfile >/dev/null
fi
PNPM="node node_modules/.pnpm/pnpm@12.14.0/node_modules/pnpm/bin/pnpm.mjs"
$PNPM exec playwright install chromium >/dev/null

echo "== 1/4 Database"
docker info >/dev/null 2>&1 || { echo "Docker is not running. Start Docker Desktop and try again."; exit 1; }
docker rm -f shop-demo-pg >/dev/null 2>&1 || true
docker run -d --rm --name shop-demo-pg -e POSTGRES_USER=shop -e POSTGRES_PASSWORD=shop \
  -e POSTGRES_DB=shop_demo -p "127.0.0.1:$DB_PORT:5432" postgres:17-alpine >/dev/null
until docker exec shop-demo-pg pg_isready -U shop -d shop_demo >/dev/null 2>&1; do sleep 1; done
export DATABASE_URL="postgresql://shop:shop@localhost:$DB_PORT/shop_demo"
$PNPM db:deploy >/dev/null 2>&1
echo "   migrations applied"

if [ "${1:-}" != "--no-build" ] || [ ! -d .next ]; then
  echo "== 2/4 Build (about 2 minutes)"
  # The first run may stop on Next.js's upgrade notice; the second run continues.
  $PNPM build >/dev/null 2>&1 || $PNPM build >/dev/null 2>&1
  echo "   build done"
fi

# Demo configuration: the demo account and each module's test staff account
# are accepted by the modules that still decide by email list.
export BETTER_AUTH_URL="$BASE"
export BETTER_AUTH_SECRET="$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")"
export ENABLE_TEST_RESET=true NODE_ENV=test
export LOGISTICS_STAFF_EMAILS="staff-logistics@test.local,$DEMO_EMAIL"
export MARKETING_AUTH_MODE=local
export MARKETING_MANAGER_EMAILS="staff-marketing@test.local,$DEMO_EMAIL"
export MARKETPLACE_MODERATOR_EMAILS="staff-marketplace@test.local,$DEMO_EMAIL"
export ACCOUNTING_STAFF_EMAILS="staff-accounting@test.local,$DEMO_EMAIL"

echo "== 3/4 Start app on $BASE"
log="$root/.next/identity-demo-app.log"
node node_modules/next/dist/bin/next start -p "$PORT" >"$log" 2>&1 &
app=$!
cleanup() { kill "$app" 2>/dev/null || true; docker stop shop-demo-pg >/dev/null 2>&1 || true; echo; echo "Demo stopped."; }
trap cleanup EXIT
until curl -s -o /dev/null "$BASE/login"; do
  kill -0 "$app" 2>/dev/null || { echo "App did not start, see $log"; exit 1; }
  sleep 1
done

echo "== 4/4 Demo account and checks"
export BASE DEMO_EMAIL
node "$here/setup-demo-account.mjs"
node "$here/check-demo.mjs"

cmd //c start "" "$BASE/" >/dev/null 2>&1 || open "$BASE/" >/dev/null 2>&1 || true
echo
echo "Ready. Sign in once as $DEMO_EMAIL (password: DEMO_PASSWORD in scripts/identity-demo/.env.demo)."
echo "Press Ctrl+C to stop the demo."
wait "$app"
