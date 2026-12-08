const fs=require('fs'),vm=require('vm'),assert=require('assert/strict')
async function main(){
 const base='https://mjm.jumei2023.com'
 const list=await fetch(base+'/api/services/list?limit=1').then(r=>r.json());assert.equal(list.code,0)
 const detail=await fetch(base+'/api/services/'+list.data.list[0]._id).then(r=>r.json());assert.equal(detail.code,0)
 let page,posts=[]
 vm.runInNewContext(fs.readFileSync('miniprogram/pages/services/booking.js','utf8'),{Page:p=>page=p,console,setTimeout(){},wx:{showModal(){},redirectTo(){}},require:n=>n.includes('request')?{get:()=>Promise.resolve(detail),fullUrl:s=>s,post:async(url,data)=>posts.push({url,data})}:n.includes('dataField')?{getData:r=>r.data,getItemImage:()=>''}:n.includes('config')?{}:{checkLogin:()=>true,validatePhone:()=>true,showToast(){},showSuccess(){}}})
 const p={...page,data:JSON.parse(JSON.stringify(page.data)),setData(d){Object.assign(this.data,d)}}
 p.loadServiceDetail(detail.data._id);await new Promise(r=>setImmediate(r))
 assert.equal(p.data.bookingNotice.paragraphs.length,5)
 p.data.formData={name:'Test',phone:'13800000000',address:'Test',serviceTime:'9月25日 09:00',remark:'',images:[]}
 await p.submitBooking();assert.equal(posts.length,0);assert(p.data.noticeVisible)
 p.declineBookingNotice();assert.equal(p.data.noticeAccepted,false)
 p.toggleNoticeAccepted();assert(p.data.noticeVisible);assert.equal(p.data.noticeAccepted,false)
 p.acceptBookingNotice();assert.equal(p.data.noticeAccepted,true)
 await p.submitBooking();assert.equal(posts.length,1);assert.equal(posts[0].data.noticeVersion,'20260923-1');assert.equal(posts[0].data.noticeAccepted,true)
 console.log(JSON.stringify({liveNoticeReceived:true,paragraphs:5,clientChecksPassed:6,orderPost:'mocked; no production write'}))
}
main().catch(e=>{console.error(e);process.exitCode=1})
