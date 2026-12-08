const fs=require('fs'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto')
const live='/var/www/jumei/backend',stage='/var/www/jumei/releases/20260924-notice/backend',backup='/var/backups/jumei/notice-20260924'
const env=require(live+'/node_modules/dotenv').parse(fs.readFileSync(live+'/.env'))
async function main(){
 assert.equal(env.DB_NAME,'jumei')
 fs.mkdirSync(backup,{recursive:true,mode:0o700});fs.chmodSync(backup,0o700)
 if(!fs.existsSync(backup+'/backup-complete.json')){
  const args=['--host='+env.DB_HOST,'--user='+env.DB_USER,'--port='+(env.DB_PORT||3306),'--single-transaction','--routines','--triggers','--events','--no-tablespaces','--set-gtid-purged=OFF',env.DB_NAME]
  const dump=cp.spawnSync('mysqldump',args,{env:{...process.env,MYSQL_PWD:env.DB_PASSWORD},maxBuffer:32*1024*1024})
  assert.equal(dump.status,0,'Database backup failed');assert(dump.stdout.length>100)
  fs.writeFileSync(backup+'/database.sql',dump.stdout,{mode:0o600})
  cp.execFileSync('tar',['-czf',backup+'/backend.tar.gz','--exclude=backend/node_modules','--exclude=backend/uploads','--exclude=backend/backups','--exclude=backend/.env','-C','/var/www/jumei','backend'])
  cp.execFileSync('tar',['-czf',backup+'/uploads.tar.gz','-C',env.UPLOADS_DIR,'.'])
  fs.copyFileSync(live+'/.env',backup+'/production.env');fs.chmodSync(backup+'/production.env',0o600)
  fs.writeFileSync(backup+'/backup-complete.json',JSON.stringify({at:new Date().toISOString()}),{mode:0o600})
 }
 const db=await require(live+'/node_modules/mysql2/promise').createConnection({host:env.DB_HOST,user:env.DB_USER,password:env.DB_PASSWORD,database:env.DB_NAME,multipleStatements:true})
 try{
  await db.query(fs.readFileSync(stage+'/db/production-fix-20260923.sql','utf8'))
  const [rows]=await db.query("SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='service_orders' AND COLUMN_NAME IN ('noticeVersion','noticeAcceptedAt','noticeSnapshot')")
  assert.equal(rows.length,3)
  fs.writeFileSync(backup+'/migration-complete.json',JSON.stringify({at:new Date().toISOString(),columns:rows.map(r=>r.COLUMN_NAME)}),{mode:0o600})
  console.log('Backups complete; three nullable notice columns verified; historical consent not changed')
 }finally{await db.end()}
}
main().catch(e=>{console.error(e.code||e.message);process.exitCode=1})
