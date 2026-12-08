#!/usr/bin/env bash
# 将已验证的 20260919 候选版本切换为正式版；须先完成配套小程序发布/旧版更新。
# 在目标服务器运行：bash /var/www/jumei/releases/20260919-api-cleanup/switch-verified-release.sh
set -euo pipefail
root=/var/www/jumei
stage="$root/releases/20260919-api-cleanup"
record=/var/backups/jumei/deploy-20260919
test -s "$record/backup-complete.json"
test -s "$record/migration-complete.json"
test -s "$stage/candidate-verified.json"
test ! -e "$record/cutover-complete.json"
nginx -t
node - "$stage" <<'NODE'
const fs=require('fs'),assert=require('assert/strict'),crypto=require('crypto')
const stage=process.argv[2],manifest=JSON.parse(fs.readFileSync(stage+'/candidate-manifest.json'))
for(const [p,h] of Object.entries(manifest)) {
 assert(/^(backend|admin\/dist)\//.test(p)&&!p.includes('..'))
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(stage+'/'+p)).digest('hex'),h,p)
}
console.log('Candidate manifest verified')
NODE
rollback="$record/cutover-$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -m 700 "$rollback"
tar -czf "$rollback/backend.tar.gz" --exclude=backend/node_modules --exclude=backend/uploads --exclude=backend/backups --exclude=backend/.env --exclude='*.log' -C "$root" backend
cp -a "$root/admin/dist" "$rollback/admin-dist"
cp -a "$stage/admin/dist" "$rollback/new-dist"
rollback_code() {
  trap - ERR
  set +e
  pm2 stop jumei-backend >/dev/null
  # 删除本次新增源码，再恢复旧源码；不触碰数据库、生产配置、上传文件和依赖。
  node - "$root" "$stage" "$rollback" <<'NODE'
const fs=require('fs'),cp=require('child_process')
const [root,stage,rollback]=process.argv.slice(2)
const old=new Set(cp.execFileSync('tar',['-tzf',rollback+'/backend.tar.gz'],{encoding:'utf8'}).split('\n'))
for(const p of Object.keys(JSON.parse(fs.readFileSync(stage+'/candidate-manifest.json')))) {
 if(p.startsWith('backend/')&&!old.has(p)&&fs.existsSync(root+'/'+p)) fs.unlinkSync(root+'/'+p)
}
NODE
  tar -xzf "$rollback/backend.tar.gz" -C "$root"
  if [ -d "$root/admin/dist" ]; then mv "$root/admin/dist" "$rollback/failed-dist"; fi
  cp -a "$rollback/admin-dist" "$root/admin/dist"
  pm2 restart jumei-backend >/dev/null
  echo "Cutover failed; old code restored. Backup: $rollback" >&2
  exit 1
}
trap rollback_code ERR
pm2 stop jumei-backend >/dev/null
node - "$root" "$stage" <<'NODE'
const fs=require('fs'),path=require('path')
const [root,stage]=process.argv.slice(2)
for(const p of Object.keys(JSON.parse(fs.readFileSync(stage+'/candidate-manifest.json')))) {
 if(!p.startsWith('backend/')) continue
 fs.mkdirSync(path.dirname(root+'/'+p),{recursive:true})
 fs.copyFileSync(stage+'/'+p,root+'/'+p)
}
for(const p of ['config/api.js','routes/payment.js','services/productService.js','services/userPointsService.js']) {
 const file=root+'/backend/'+p;if(fs.existsSync(file))fs.unlinkSync(file)
}
NODE
mv "$root/admin/dist" "$rollback/previous-dist"
mv "$rollback/new-dist" "$root/admin/dist"
pm2 restart jumei-backend >/dev/null
node <<'NODE'
async function main(){
 for(let i=0;i<20;i++){
  try{const r=await fetch('http://127.0.0.1:3000/health');if(r.ok&&(await r.json()).status==='ok')return}catch{}
  await new Promise(r=>setTimeout(r,500))
 }
 throw new Error('Health check failed')
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
NODE
JUMEI_SMOKE_BASE="$root/backend" JUMEI_SMOKE_URL=https://mjm.jumei2023.com node "$stage/smoke.cjs" > "$record/live-smoke.json"
node - "$root" "$record" "$rollback" <<'NODE'
const fs=require('fs'),crypto=require('crypto'),assert=require('assert/strict'),cp=require('child_process')
const [root,record,rollback]=process.argv.slice(2)
async function main(){
 const r=await fetch('https://mjm.jumei2023.com/',{headers:{'Cache-Control':'no-cache'}})
 assert(r.ok)
 assert.equal(crypto.createHash('sha256').update(Buffer.from(await r.arrayBuffer())).digest('hex'),crypto.createHash('sha256').update(fs.readFileSync(root+'/admin/dist/index.html')).digest('hex'))
 const p=JSON.parse(cp.execFileSync('pm2',['jlist'],{encoding:'utf8'})).find(p=>p.name==='jumei-backend')
 assert.equal(p.pm2_env.status,'online')
 fs.writeFileSync(record+'/cutover-complete.json',JSON.stringify({timestamp:new Date().toISOString(),rollback,adminHashVerified:true,processStatus:p.pm2_env.status},null,2),{mode:0o600})
 console.log('PASS: HTTPS API, admin build hash, PM2 online')
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
NODE
trap - ERR
echo "Release switched successfully. Record: $record/cutover-complete.json"
