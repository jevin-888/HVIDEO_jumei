const fs=require('fs'),assert=require('assert/strict')
const base=process.env.NOTICE_TEST_BASE||'/var/www/jumei/releases/20260924-notice/backend'
Object.assign(process.env,require(base+'/node_modules/dotenv').parse(fs.readFileSync(base+'/.env')))
const db=require(base+'/db'),jwt=require(base+'/node_modules/jsonwebtoken'),notice=require(base+'/config/bookingNotice.json')
let server
async function main(){
 const live=!!process.env.NOTICE_TEST_URL
 const service=(await db.query('SELECT _id FROM services WHERE status=1 LIMIT 1'))[0];assert(service)
 const user=(await db.query('SELECT _id FROM users LIMIT 1'))[0];assert(user)
 const token=jwt.sign({userId:user._id},process.env.JWT_SECRET,{expiresIn:'3m'})
 const orders=require(base+'/services/serviceOrderService');let saved=[]
 if(!live){orders.create=async data=>{saved.push(data);return {...data,_id:0}};server=await new Promise(r=>{const s=require(base+'/app').listen(3102,'127.0.0.1',()=>r(s))})}
 const url=process.env.NOTICE_TEST_URL||'http://127.0.0.1:3102'
 let passed=0
 async function post(body,status){const r=await fetch(url+'/api/services/orders',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});const j=await r.json();assert.equal(r.status,status,JSON.stringify({status:r.status,message:j.message}));passed++;return j}
 const response=await fetch(url+'/api/services/'+service._id,{signal:AbortSignal.timeout(15000)}).then(r=>r.json())
 assert.equal(response.code,0);assert.deepEqual(response.data.bookingNotice,notice);passed++
 const columns=await orders.getTableColumns();for(const c of ['noticeVersion','noticeAcceptedAt','noticeSnapshot'])assert(columns.includes(c));passed++
 for(const consent of [{noticeAccepted:false,noticeVersion:notice.version},{noticeAccepted:'true',noticeVersion:notice.version},{noticeAccepted:true,noticeVersion:'expired'},{noticeVersion:notice.version}]) await post({serviceId:service._id,...consent},400)
 if(!live){
  process.env.BOOKING_NOTICE_REQUIRED='false'
  await post({serviceId:service._id},200);assert.equal(saved[0].noticeVersion,undefined)
  await post({serviceId:service._id,noticeAccepted:true,noticeVersion:notice.version,noticeSnapshot:'forged'},200)
  assert.equal(saved[1].noticeVersion,notice.version);assert.deepEqual(JSON.parse(saved[1].noticeSnapshot),notice);assert(saved[1].noticeAcceptedAt instanceof Date)
  process.env.BOOKING_NOTICE_REQUIRED='true';await post({serviceId:service._id},400)
  delete process.env.BOOKING_NOTICE_REQUIRED;await post({serviceId:service._id},400)
 }else{
  // 无效 ID 在读取/创建订单之前拒绝；验证旧版与新版校验路径，不创建订单。
  await post({serviceId:-1},400)
  const valid=await post({serviceId:2147483647,noticeAccepted:true,noticeVersion:notice.version},404);assert.equal(valid.message,'服务不存在')
 }
 console.log(JSON.stringify({target:live?'production':'candidate',passed,noticeVersion:notice.version,paragraphs:notice.paragraphs.length,businessOrdersCreated:0}))
}
main().catch(e=>{console.error(e.message);process.exitCode=1}).finally(async()=>{if(server)await new Promise(r=>server.close(r));await db.pool.end()})
