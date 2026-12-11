#!/usr/bin/env bash
# يشغّل الـ migrations واختبارات RLS على قاعدة PostgreSQL محلية مؤقتة.
# الاستخدام: PGHOST=... PGPORT=... PGUSER=postgres bash supabase/tests/run.sh
set -euo pipefail
DIR="$(cd "$(dirname "$0")/.." && pwd)"
DB="${TEST_DB:-invoicing_test}"
psql -q -v ON_ERROR_STOP=1 -d postgres -c "drop database if exists $DB" -c "create database $DB"
psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$DIR/tests/shim.sql"
for f in "$DIR"/migrations/*.sql; do
  echo "→ $(basename "$f")"
  psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$f"
done
for t in "$DIR"/tests/[0-9]*.sql; do
  echo "== $(basename "$t")"
  psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$t"
done
echo "✓ كل اختبارات قاعدة البيانات نجحت"
