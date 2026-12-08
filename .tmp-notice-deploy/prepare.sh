set -eu
stage=/var/www/jumei/releases/20260924-notice
mkdir -p "$stage/backend"
chmod 700 "$stage"
tar -C /var/www/jumei/backend --exclude=node_modules --exclude=uploads --exclude=backups --exclude=.env -cf - . | tar -C "$stage/backend" -xf -
cp /var/www/jumei/backend/.env "$stage/backend/.env"
chmod 600 "$stage/backend/.env"
if [ ! -e "$stage/backend/node_modules" ]; then ln -s /var/www/jumei/backend/node_modules "$stage/backend/node_modules"; fi
mkdir -p "$stage/backend/config"
cp /tmp/jumei-notice-services-20260924.js "$stage/backend/routes/services.js"
cp /tmp/jumei-notice-20260924.json "$stage/backend/config/bookingNotice.json"
cp /tmp/jumei-notice-migration-20260924.sql "$stage/backend/db/production-fix-20260923.sql"
node --check "$stage/backend/routes/services.js"
node /tmp/jumei-notice-prepare-20260924.cjs
