set -eu
backup=/var/backups/jumei/notice-20260924
stage=/var/www/jumei/releases/20260924-notice/backend
live=/var/www/jumei/backend
test -s "$backup/backup-complete.json"
test -s "$backup/migration-complete.json"
test ! -f "$backup/cutover-complete.json"
cp -p "$live/routes/services.js" "$backup/services-before.js"
cp -p "$live/.env" "$backup/env-before-cutover"
chmod 600 "$backup/env-before-cutover"
rollback() {
  cp "$backup/services-before.js" "$live/routes/services.js"
  cp "$backup/env-before-cutover" "$live/.env"
  pm2 restart jumei-backend --update-env >/dev/null
  echo 'Cutover failed; previous route and environment restored' >&2
}
trap rollback EXIT
mkdir -p "$live/config"
cp "$stage/config/bookingNotice.json" "$live/config/bookingNotice.json"
cp "$stage/db/production-fix-20260923.sql" "$live/db/production-fix-20260923.sql"
cp "$stage/routes/services.js" "$live/routes/services.js"
node <<'NODE'
const fs=require('fs')
const p='/var/www/jumei/backend/.env'
let env=fs.readFileSync(p,'utf8').replace(/^BOOKING_NOTICE_REQUIRED=.*\r?\n?/gm,'')
fs.writeFileSync(p,env.trimEnd()+'\nBOOKING_NOTICE_REQUIRED=false\n',{mode:0o600})
NODE
BOOKING_NOTICE_REQUIRED=false pm2 restart jumei-backend --update-env >/dev/null
node <<'NODE'
(async()=>{for(let i=0;i<30;i++){try{if((await fetch('http://127.0.0.1:3000/health')).ok)return}catch{}await new Promise(r=>setTimeout(r,300))}process.exitCode=1})()
NODE
NOTICE_TEST_BASE="$live" NOTICE_TEST_URL=https://mjm.jumei2023.com node /tmp/jumei-notice-verify-20260924.cjs > "$backup/live-validation.json"
node <<'NODE'
const fs=require('fs'),cp=require('child_process'),assert=require('assert/strict')
const p=JSON.parse(cp.execFileSync('pm2',['jlist'],{encoding:'utf8'})).find(p=>p.name==='jumei-backend')
assert.equal(p.pm2_env.status,'online');assert.equal(p.pm2_env.BOOKING_NOTICE_REQUIRED,'false')
fs.writeFileSync('/var/backups/jumei/notice-20260924/cutover-complete.json',JSON.stringify({at:new Date().toISOString(),noticeRequired:false,mode:'phased rollout',pm2:'online'},null,2),{mode:0o600})
console.log('Notice deployed; phased rollout verified; PM2 online')
NODE
trap - EXIT
cat "$backup/live-validation.json"
