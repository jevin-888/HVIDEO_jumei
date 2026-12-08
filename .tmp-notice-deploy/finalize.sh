set -eu
test -s /var/backups/jumei/notice-20260924/cutover-complete.json
node <<'NODE'
const fs=require('fs'),cp=require('child_process'),assert=require('assert/strict')
const p=JSON.parse(cp.execFileSync('pm2',['jlist'],{encoding:'utf8'})).find(p=>p.name==='jumei-backend')
assert.equal(p.pm2_env.status,'online')
assert.equal(p.pm2_env.BOOKING_NOTICE_REQUIRED,'false')
const at=JSON.parse(fs.readFileSync('/var/backups/jumei/notice-20260924/cutover-complete.json')).at
console.log(JSON.stringify({pm2:'online',uptimeSeconds:Math.floor((Date.now()-p.pm2_env.pm_uptime)/1000),errorLogUpdatedSinceCutover:fs.statSync(p.pm2_env.pm_err_log_path).mtimeMs>Date.parse(at),noticeRequired:false}))
NODE
rm -f -- /tmp/jumei-notice-services-20260924.js /tmp/jumei-notice-20260924.json /tmp/jumei-notice-migration-20260924.sql /tmp/jumei-notice-prepare-20260924.cjs /tmp/jumei-notice-verify-20260924.cjs
