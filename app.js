'use strict';
const sampleDates=['2026-12-18','2026-12-21','2026-12-22','2026-12-23'];
const labels={all:'Tất cả nguồn',app:'Ứng dụng',platform:'Nền tảng'};
const examples={
 'DEMO-101':['Hiển thị trạng thái đồng bộ','Minh','app'],
 'DEMO-102':['Giữ lại bộ lọc khi đổi ngày','An','app'],
 'DEMO-103':['Xử lý phản hồi chậm','Linh','platform'],
 'DEMO-104':['Cải thiện giao diện báo cáo','Minh','app'],
 'DEMO-105':['Bổ sung cảnh báo dữ liệu trống','An','app'],
 'DEMO-106':['Kiểm tra hàng đợi tác vụ','Linh','platform'],
 'DEMO-107':['Bổ sung phân trang danh sách','Hà','app'],
 'DEMO-108':['Rà soát bộ đệm dữ liệu','Hà','platform']
};
function demoStore(){
 const days=Object.fromEntries(sampleDates.map(d=>[d,new Map()]));
 const defs=[{'DEMO-101':'Mở','DEMO-102':'Mở','DEMO-103':'Đang xử lý','DEMO-104':'Mở','DEMO-106':'Mở'},
 {'DEMO-101':'Đang xử lý','DEMO-102':'Mở','DEMO-103':'Đang xử lý','DEMO-104':'Mở','DEMO-105':'Mở'},
 {'DEMO-101':'Hoàn thành','DEMO-102':'Mở','DEMO-103':'Đang kiểm tra','DEMO-105':'Mở','DEMO-107':'Mở','DEMO-108':'Mở'},
 {'DEMO-101':'Hoàn thành','DEMO-102':'Đang xử lý','DEMO-104':'Mở','DEMO-105':'Đang xử lý','DEMO-106':'Mở','DEMO-107':'Mở','DEMO-108':'Đang kiểm tra'}];
 defs.forEach((entries,i)=>Object.entries(entries).forEach(([k,status])=>{const [summary,person,source]=examples[k];days[sampleDates[i]].set(k,{k,summary,person:k==='DEMO-105'&&i===3?'Minh':person,status,source});}));
 return {days,dates:sampleDates,labels,coverage:null};
}
function usable(x){return typeof x==='string'&&x.trim()&&!x.includes('\u0000')&&!x.startsWith('__') }
function changeRows(data,base,day,source){
 const filter=m=>Array.from(m.values()).filter(x=>source==='all'||x.source===source);
 const key=x=>source==='all'&&data.coverage ? x.source+'|'+x.k:x.k;
 const old=new Map(filter(data.days[base]).map(x=>[key(x),x]));
 const now=new Map(filter(data.days[day]).map(x=>[key(x),x]));
 const seen=new Set(data.dates.filter(d=>d<base).flatMap(d=>filter(data.days[d]).map(key)));
 return Array.from(new Set([...now.keys(),...old.keys()])).sort().map(k=>{
  const a=old.get(k),b=now.get(k),v=b||a;
  const statusChanged=a&&b&&usable(a.status)&&usable(b.status)&&a.status!==b.status;
  const personChanged=a&&b&&usable(a.person)&&usable(b.person)&&a.person!==b.person;
  return {v,a,b,statusChanged,personChanged,kind:!b?'removed':!a?(seen.has(k)?'returned':'new'):statusChanged||personChanged?'changed':'same'};
 });
}
const friendly={new:'Mới',returned:'Quay lại',removed:'Rời danh sách',changed:'Có thay đổi',same:'Không đổi'};
if(typeof module!=='undefined')module.exports={demoStore,changeRows};
if(typeof document!=='undefined'){
const $=id=>document.getElementById(id), sel=$('source');
const fmt=d=>d.split('-').reverse().join('/');
let data=demoStore(),filtered=[];
const add=(p,tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;p.append(n);return n;};
function options(el,vals,label){el.replaceChildren();for(const v of vals){const o=add(el,'option',label(v));o.value=v;}}
function initDate(reset=false){
 const s=sel.value;let dates=data.dates;
 if(data.coverage){const all=Object.keys(data.labels).filter(x=>x!=='all'); dates=dates.filter(d=>s==='all'?all.every(k=>data.coverage[k].has(d)):data.coverage[s].has(d));}
 const old=$('day').value,base=$('base').value;
 options($('day'),dates.slice(1),fmt);$('day').disabled=dates.length<2;
 if(dates.length>1)$('day').value=!reset&&dates.slice(1).includes(old)?old:dates.at(-1);
 const earlier=dates.filter(x=>x<$('day').value);options($('base'),earlier,fmt);$('base').disabled=!earlier.length;
 if(earlier.length)$('base').value=!reset&&earlier.includes(base)?base:earlier.at(-1);
 render();
}
function history(k,source,summary){
 $('detailKey').textContent=k;$('detailTitle').textContent=summary;$('timeline').replaceChildren();
 for(const d of data.dates.filter(x=>!data.coverage||data.coverage[source].has(x)).slice().reverse()){
  const x=data.days[d].get(data.coverage?source+'|'+k:k);
  const p=add($('timeline'),'p');add(p,'strong',fmt(d));add(p,'span',' · '+(x?[(usable(x.person)?x.person:'Chưa rõ phụ trách'),(usable(x.status)?x.status:'Chưa rõ trạng thái')].join(' · '):'Vắng trong snapshot'));
 }
 $('detail').showModal();
}
function render(){
 const source=sel.value,b=$('base').value,d=$('day').value,can=Boolean(b&&d);
 const rows=can?changeRows(data,b,d,source):[];
 $('period').textContent=can?fmt(b)+' → '+fmt(d):'Chưa đủ hai ngày để so sánh';
 const cnt=type=>rows.filter(r=>r.kind===type).length;
 $('stats').replaceChildren();
 for(const [name,n,note] of [['Đang theo dõi',rows.filter(r=>r.b).length,'Có trong ngày đang xem'],['Mới / quay lại',cnt('new')+cnt('returned'),cnt('new')+' mới, '+cnt('returned')+' quay lại'],['Có thay đổi',cnt('changed'),'Đổi phụ trách hoặc trạng thái'],['Rời danh sách',cnt('removed'),'Không có trong ngày đang xem']]){
  const e=add($('stats'),'div',undefined,'stat');add(e,'span',name);add(e,'b',can?String(n):'—');add(e,'small',note);
 }
 const q=$('query').value.trim().toLocaleLowerCase('vi'),kind=$('kind').value;
 filtered=rows.filter(r=>(kind==='all'||r.kind===kind)&&(!q||[r.v.k,r.v.summary,r.v.person].some(t=>t.toLocaleLowerCase('vi').includes(q))));
 $('count').textContent=filtered.length+'/'+rows.length+' issue';$('rows').replaceChildren();$('download').disabled=!filtered.length;
 if(!filtered.length){const c=add(add($('rows'),'tr'),'td',can?'Không có issue khớp bộ lọc.':'Chọn một nguồn có ít nhất hai snapshot.','muted');c.colSpan=5;}
 for(const r of filtered){
  const {v,a,kind,statusChanged,personChanged}=r,tr=add($('rows'),'tr');
  const button=add(add(tr,'td'),'button',v.k,'issue');button.type='button';button.onclick=()=>history(v.k,v.source,v.summary);
  const title=add(tr,'td',v.summary);if(source==='all')add(title,'div',data.labels[v.source],'muted');
  add(tr,'td',personChanged?a.person+' → '+v.person:usable(v.person)?v.person:'—');
  add(tr,'td',statusChanged?a.status+' → '+v.status:usable(v.status)?v.status:'—');
  add(add(tr,'td'),'span',friendly[kind],'tag '+kind);
 }
}
function csvText(){
 const safe=v=>'"'+( /^[=+\-@\t\r\n]/.test(v)?"'"+v:v).replaceAll('"','""')+'"';
 return '\ufeff'+[['Issue key','Nội dung','Nguồn','Người phụ trách','Trạng thái','Biến động'],...filtered.map(r=>[r.v.k,r.v.summary,data.labels[r.v.source],r.v.person,r.v.status,friendly[r.kind]])].map(row=>row.map(safe).join(',')).join('\r\n');
}
$('download').onclick=()=>{if(!filtered.length)return;const url=URL.createObjectURL(new Blob([csvText()],{type:'text/csv;charset=utf-8'}));const link=add(document.body,'a');link.href=url;link.download='snapshot-'+$('day').value+'.csv';link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);};
sel.onchange=()=>initDate(true);$('day').onchange=()=>initDate(false);$('base').onchange=render;$('kind').onchange=render;$('query').oninput=render;
async function openLocal(files){
 const selected=Array.from(files),dbs=selected.filter(f=>/\.(sqlite3|db)$/i.test(f.name)),meta=selected.filter(f=>/\.json$/i.test(f.name));
 if(!dbs.length||dbs.length>8||meta.length>1||selected.some(f=>f.size>20*1024*1024))throw Error('Chọn 1–8 tệp SQLite, tối đa một JSON; giới hạn 20 MB mỗi tệp.');
 const names={};let defaultName='Nguồn gốc';
 if(meta.length){const config=JSON.parse(await meta[0].text());if(typeof config.default_name==='string')defaultName=config.default_name;for(const s of Array.isArray(config.sources)?config.sources:[]){if(typeof s.id==='string'&&typeof s.name==='string')names[s.id]=s.name;}}
 const SQL=await initSqlJs({locateFile:name=>name});
 const days={},coverage={},localLabels={all:'Tất cả nguồn'};
 for(const [idx,file] of dbs.entries()){
  const source='local'+idx, db=new SQL.Database(new Uint8Array(await file.arrayBuffer()));
  try{
   const dt=db.exec('SELECT snapshot_date FROM snapshots ORDER BY snapshot_date')[0]?.values??[];
   if(!dt.length||dt.some(([d])=>typeof d!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d)))throw Error('Tệp không có snapshot hợp lệ của Tracker.');
   localLabels[source]=file.name==='tracker.sqlite3'?defaultName:names[file.name.replace(/\.(sqlite3|db)$/i,'')]||file.name;
   coverage[source]=new Set(dt.map(([d])=>d));
   for(const d of coverage[source])days[d]??=new Map();
   for(const [d,k,summary,person,status] of db.exec('SELECT snapshot_date, issue_key, summary, assignee, status FROM issues')[0]?.values??[]){
    if(days[d]&&coverage[source].has(d)&&typeof k==='string')days[d].set(source+'|'+k,{k,summary:String(summary??''),person:String(person??''),status:String(status??''),source});
   }
  }finally{db.close();}
 }
 return {days,dates:Object.keys(days).sort(),labels:localLabels,coverage};
}
function loadData(next,local){data=next;options(sel,Object.keys(data.labels),k=>data.labels[k]);sel.value=local?(Object.keys(data.labels)[1]??'all'):'all';
 const badge=document.querySelector('.badge');badge.textContent=local?'Đang xem dữ liệu cục bộ':'Dữ liệu mô phỏng';badge.classList.toggle('local',local);$('reset').hidden=!local;$('kind').value='all';$('query').value='';initDate(true);}
$('importFiles').onchange=async e=>{if(!e.target.files.length)return;const st=$('importStatus');st.textContent='Đang đọc tệp trong trình duyệt…';e.target.disabled=true;
 try{const next=await openLocal(e.target.files);loadData(next,true);st.textContent='Đã mở '+Object.keys(next.coverage).length+' nguồn SQLite. Khi chọn Tất cả nguồn, chỉ so các ngày có đủ snapshot. Dữ liệu ở lại trong tab.';}catch(err){st.textContent='Không mở được: '+(err instanceof Error?err.message:'Tệp không phù hợp.');}finally{e.target.value='';e.target.disabled=false;}};
$('reset').onclick=()=>{loadData(demoStore(),false);$('importStatus').textContent='Hỗ trợ SQLite của Tracker và tệp JSON tên nguồn (tùy chọn). Không gửi tệp lên máy chủ.';};
loadData(data,false);
}
