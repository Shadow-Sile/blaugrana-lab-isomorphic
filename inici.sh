#!/bin/sh
set -eu
# En un únic servei, PostgreSQL només accepta connexions pel sòcol local.
if [ -n "${DATABASE_URL:-}" ]; then exec gosu node node server.js; fi
export PGDATA=/var/lib/postgresql/data/blaugrana
export PGHOST=/var/run/postgresql
install -d -o postgres -g postgres -m 700 "$PGDATA"
install -d -o postgres -g postgres -m 755 "$PGHOST"
if [ ! -s "$PGDATA/PG_VERSION" ]; then
  gosu postgres initdb --auth-local=peer --auth-host=reject --encoding=UTF8 --locale=C
fi
gosu postgres pg_ctl -w start -o "-c listen_addresses='' -c shared_buffers=16MB -c max_connections=15 -c max_wal_size=80MB -c min_wal_size=32MB"
if ! gosu postgres psql -Atc "SELECT 1 FROM pg_roles WHERE rolname='node'" | grep -q 1; then
  gosu postgres createuser node
fi
if ! gosu postgres psql -Atc "SELECT 1 FROM pg_database WHERE datname='lab'" | grep -q 1; then
  gosu postgres createdb -O node lab
fi
export PGUSER=node PGDATABASE=lab
gosu node node server.js &
pid=$!
trap 'kill -TERM "$pid" 2>/dev/null || true' TERM INT
status=0
wait "$pid" || status=$?
gosu postgres pg_ctl -m fast -w stop
exit "$status"
