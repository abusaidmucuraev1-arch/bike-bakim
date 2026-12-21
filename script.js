// Arayüz, harita ve LocalStorage bağlantısı.
const M = BikeModel;
const $ = id => document.getElementById(id);
const KEY = 'bike-bakim-v1';
let db;
try { db = JSON.parse(localStorage.getItem(KEY)) || M.seed(); }
catch { db = M.seed(); }
let lang = 'tr', role = 'cyclist', city = 1, map, pins, detailId = null, toastTimer;
const words = {
 subtitle:['Bisiklet altyapısı bakım takibi','Bicycle infrastructure maintenance'],
 role:['Rol','Role'],cyclist:['Bisikletli','Cyclist'],crew:['Bakım ekibi','Maintenance team'],
 pilot:['P24 · Eğitim amaçlı pilot','P24 · Educational pilot'],dashboard:['Bakım takip panosu','Maintenance dashboard'],
 intro:["İstanbul ve Amsterdam’daki örnek arıza kayıtlarını ve bakım işlerini takip edin.","Track sample infrastructure faults and maintenance tasks in Istanbul and Amsterdam."],
 newReport:['Arıza bildir','Report a fault'],map:['Arıza haritası','Fault map'],
 mapHint:['Şehri seçin, arıza noktasına tıklayarak detayları görün.','Select a city, then click a marker to view details.'],
 high:['Yüksek','High'],medium:['Orta','Medium'],low:['Düşük','Low'],done:['Tamamlandı','Completed'],waiting:['Bekliyor','Waiting'],progress:['İşlemde','In progress'],
 comparison:['Şehir karşılaştırması','City comparison'],comparisonHint:['Tamamlanan örnek görevler','Completed sample tasks'],
 municipality:['Belediye entegrasyonu','Municipal integration'],mockDesc:['Mock API, seçili şehrin örnek bakım verilerini döndürür.','Mock API returns sample maintenance data for the selected city.'],
 mockButton:['Örnek JSON yanıtı','Sample JSON response'],list:['Arıza ve iş emri listesi','Fault and work order list'],city:['Şehir','City'],
 allCities:['Tüm şehirler','All cities'],status:['Durum','Status'],allStatuses:['Tümü','All'],
 record:['Kayıt','Record'],type:['Arıza türü','Fault type'],priority:['Öncelik','Priority'],order:['İş emri','Work order'],repairTime:['Onarım süresi','Repair time'],action:['İşlem','Action'],
 empty:['Kayıt bulunamadı.','No records found.'],footer:['P24 öğrenci prototipi · Gerçek belediye verisi içermez. Kayıtlar bu tarayıcıda saklanır.','P24 student prototype · No real municipal data. Records are stored in this browser.'],
 export:['JSON indir','Download JSON'],restore:['JSON yükle','Import JSON'],reset:['Örnekleri sıfırla','Reset samples'],source:['Kaynak kod','Source code'],tests:['Test raporu','Test report'],
 formHint:['Konum ve arıza türünü belirtin.','Specify the location and fault type.'],latitude:['Enlem','Latitude'],longitude:['Boylam','Longitude'],
 coordinateHint:['Haritadan konum seçebilir veya koordinatları düzenleyebilirsiniz.','Choose a location on the map or edit the coordinates.'],
 description:['Açıklama','Description'],cancel:['İptal','Cancel'],save:['Bildirimi kaydet','Save report'],details:['Arıza detayı','Fault details'],
 total:['Toplam arıza','Total faults'],avg:['Ortalama onarım süresi','Average repair time'],tasks:['tamamlanan görev','completed tasks'],hour:['sa','h'],minute:['dk','min'],
 hintCyclist:['Bisikletli modu: Arıza bildirebilir ve durumu izleyebilirsiniz. Haritada boş bir noktaya tıklayarak da bildirim oluşturabilirsiniz.','Cyclist mode: report faults and view statuses. Click an empty map location to report.'],
 hintCrew:['Bakım ekibi modu: İş emri oluşturabilir, onarımı başlatabilir ve tamamlayabilirsiniz.','Maintenance team mode: create work orders, start and complete repairs.'],
 create:['İş emri oluştur','Create order'],start:['Onarımı başlat','Start repair'],finish:['Tamamla','Complete'],view:['Detay','Details'],none:['Oluşturulmadı','Not created'],
 records:['kayıt','records'],saved:['Arıza bildirimi kaydedildi.','Fault report saved.'],changed:['İş emri güncellendi.','Work order updated.'],
 input:['Geçerli bir açıklama, arıza türü ve şehir sınırlarına yakın koordinat girin.','Enter a valid description, fault type and coordinates near the selected city.'],
 date:['Geçerli tarih girin. Bitiş başlangıçtan önce olamaz.','Enter a valid date. End cannot be before start.'],
 duplicate:['Bu arızanın zaten bir iş emri var.','This fault already has a work order.'],roleError:['Bu işlem için uygun rolü seçin.','Choose the correct role for this action.'],
 statusError:['Bu durum değişikliğine izin verilmez.','This status transition is not allowed.'],
 storageError:['Tarayıcı depolaması kullanılamıyor.','Browser storage is unavailable.'],mapError:['Harita katmanı yüklenemedi. Koordinatlarla bildirim yapabilirsiniz.','Map tiles unavailable. Reports can still be submitted using coordinates.'],
 resetConfirm:['Kayıtlar silinip örnek veriler yeniden yüklensin mi?','Replace all records with the sample data?'],resetDone:['Örnekler yüklendi.','Samples restored.'],
 importConfirm:['Mevcut kayıtlar bu JSON dosyasıyla değiştirilsin mi?','Replace existing records with this JSON file?'],importError:['JSON dosyası geçersiz.','Invalid JSON file.'],
 started:['Başlangıç','Started'],ended:['Bitiş','Ended'],location:['Konum','Location'],reported:['Bildirim tarihi','Reported at']
};
function tr(key) { return (words[key] || [key,key])[lang === 'tr' ? 0 : 1]; }
function cityName(id) { const c = M.cities.find(c=>c.id===id);return c ? (lang==='tr'?c.name:c.en):'—'; }
function typeName(id) { const t=M.types.find(t=>t.id===id);return t?t[lang]:'—'; }
function escapeHtml(value) { return String(value ?? '').replace(/[&<>"']/g, s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s])); }
function timeLabel(min) { return min===null?'—':Math.floor(min/60)+' '+tr('hour')+' '+(min%60)+' '+tr('minute'); }
function stamp(date) { return date?new Date(date).toLocaleString(lang==='tr'?'tr-TR':'en-GB'):'—'; }
function orderOf(report) { return db.orders.find(o=>o.reportId===report.id); }
function statusOf(report) { return orderOf(report)?.status || 'waiting'; }
function chip(key) { return '<span class="chip '+key+'">'+tr(key)+'</span>'; }
function persist() { try{localStorage.setItem(KEY,JSON.stringify(db));}catch{notify(tr('storageError'));} }
function notify(message) { $('toast').textContent=message;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3500); }
function errorText(error) { return tr(({role:'roleError',status:'statusError',type:'input'})[error.message] || (words[error.message]?error.message:'input')); }
function showStats() {
 const s=M.summary(db);
 $('stats').innerHTML=['total','waiting','progress','done'].map(k=>'<article class="stat"><span>'+tr(k)+'</span><strong>'+s[k]+'</strong></article>').join('');
 const data=M.cities.map(c=>({c,...M.summary(db,c.id)}));
 const max=Math.max(1,...data.map(x=>x.average||0));
 $('comparison').innerHTML=data.map(x=>'<div class="city-result"><div class="city-row"><strong>'+cityName(x.c.id)+'</strong><span class="muted">'+x.done+' '+tr('tasks')+'</span></div><div class="time">'+timeLabel(x.average)+'</div><p>'+tr('avg')+'</p><div class="bar"><div style="width:'+((x.average||0)/max*100)+'%"></div></div></div>').join('');
}
function showRows() {
 const filterCity=Number($('filterCity').value), filterStatus=$('filterStatus').value;
 const list=db.reports.filter(r=>(!filterCity||r.cityId===filterCity)&&(filterStatus==='all'||statusOf(r)===filterStatus)).sort((a,b)=>b.id-a.id);
 $('recordCount').textContent=list.length+' '+tr('records');
 $('empty').hidden=list.length!==0;
 $('rows').innerHTML=list.map(r=>{
  const o=orderOf(r), state=statusOf(r);
  const action=!o?'create':state==='waiting'?'start':state==='progress'?'finish':'view';
  const btn=role==='crew'&&action!=='view'?'<button class="secondary action" data-action="'+action+'" data-id="'+r.id+'">'+tr(action)+'</button>':'<button class="secondary action" data-action="view" data-id="'+r.id+'">'+tr('view')+'</button>';
  return '<tr><td><button class="record-link" data-action="view" data-id="'+r.id+'">AR-'+String(r.id).padStart(3,'0')+'</button></td><td>'+typeName(r.type)+'</td><td>'+cityName(r.cityId)+'</td><td>'+chip(r.priority)+'</td><td>'+(o?'IE-'+String(o.id).padStart(3,'0'):tr('none'))+'</td><td>'+chip(state)+'</td><td>'+timeLabel(state==='done'?M.duration(o.start,o.end):null)+'</td><td>'+btn+'</td></tr>';
 }).join('');
}
const colors={high:'#bc4141',medium:'#c88724',low:'#367eb0',done:'#23815c'};
function initMap(){
 if(typeof L==='undefined'){ $('mapMessage').hidden=false;$('mapMessage').textContent=tr('mapError');return; }
 map=L.map('map',{scrollWheelZoom:false}).setView([M.cities[0].lat,M.cities[0].lng],12);
 const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);
 tiles.on('tileerror',()=>{$('mapMessage').hidden=false;$('mapMessage').textContent=tr('mapError');});
 tiles.on('loading',()=>{$('mapMessage').hidden=true;});
 pins=L.layerGroup().addTo(map);
 map.on('click',e=>{if(role==='cyclist')openReport(e.latlng.lat,e.latlng.lng);});
}
function showPins(){
 if(!map) return;
 pins.clearLayers();
 db.reports.filter(r=>r.cityId===city).forEach(r=>{
  const state=statusOf(r);const color=colors[state==='done'?'done':r.priority];
  L.circleMarker([r.lat,r.lng],{radius:9,color:'#fff',weight:2,fillColor:color,fillOpacity:1}).addTo(pins)
    .bindTooltip('AR-'+r.id+' · '+typeName(r.type)).on('click',()=>openDetail(r.id));
 });
}
function selectCity(id) {
 city=id;document.querySelectorAll('[data-city]').forEach(b=>b.classList.toggle('active',Number(b.dataset.city)===city));
 if(map) {const c=M.cities.find(c=>c.id===city); map.setView([c.lat,c.lng],12);}
 $('mockOutput').hidden=true;showPins();
}
function render() {
 $('roleHint').textContent=tr(role==='cyclist'?'hintCyclist':'hintCrew');
 $('newReport').disabled=role!=='cyclist';
 showStats();showRows();showPins();
}
function translate(){
 document.documentElement.lang=lang;
 document.querySelectorAll('[data-i]').forEach(el=>el.textContent=tr(el.dataset.i));
 $('language').textContent=lang==='tr'?'EN':'TR';
 const selected=$('reportType').value;
 $('reportType').innerHTML=M.types.map(t=>'<option value="'+t.id+'">'+typeName(t.id)+'</option>').join('');
 if(selected) $('reportType').value=selected;
 updatePriority();render();
 if(!$('mapMessage').hidden)$('mapMessage').textContent=tr('mapError');
 if(detailId!==null&&$('detailDialog').open)renderDetail(detailId);
}
function updatePriority(){const p=M.priority($('reportType').value);$('priorityPreview').innerHTML=chip(p);}
function fillCoordinates(id){const c=M.cities.find(c=>c.id===id);$('lat').value=c.lat.toFixed(5);$('lng').value=c.lng.toFixed(5);}
function openReport(lat,lng){
 if(role!=='cyclist')return;
 $('reportForm').reset();$('reportCity').value=city;fillCoordinates(city);
 if(typeof lat==='number'){ $('lat').value=lat.toFixed(5);$('lng').value=lng.toFixed(5); }
 $('formError').hidden=true;updatePriority();$('reportDialog').showModal();
}
function makeChange(name,id){
 try{
  const o=db.orders.find(o=>o.reportId===id);
  if(name==='create') M.createOrder(db,role,id);
  else M.updateOrder(db,role,o.id,name==='start'?'progress':'done',new Date().toISOString());
  persist();render();notify(tr('changed'));
  if($('detailDialog').open)renderDetail(id);
 }catch(e){notify(errorText(e));}
}
function renderDetail(id){
 const r=db.reports.find(r=>r.id===id);if(!r)return;
 const o=orderOf(r), st=statusOf(r);
 const line=(k,v)=>'<div class="detail-row"><span>'+tr(k)+'</span><b>'+escapeHtml(v)+'</b></div>';
 const action=!o?'create':st==='waiting'?'start':st==='progress'?'finish':null;
 $('detailBody').innerHTML=line('record','AR-'+r.id)+line('city',cityName(r.cityId))+line('type',typeName(r.type))+line('priority',tr(r.priority))+line('status',tr(st))+line('order',o?'IE-'+o.id:tr('none'))+line('location',r.lat.toFixed(5)+', '+r.lng.toFixed(5))+line('reported',stamp(r.reportedAt))+line('started',stamp(o?.start))+line('ended',stamp(o?.end))+line('repairTime',timeLabel(st==='done'?M.duration(o.start,o.end):null))+'<p class="detail-description">'+escapeHtml(r.description)+'</p>'+(role==='crew'&&action?'<button class="primary" data-action="'+action+'" data-id="'+r.id+'">'+tr(action)+'</button>':'');
}
function openDetail(id){detailId=id;renderDetail(id);$('detailDialog').showModal();}
function download(data,name){const url=URL.createObjectURL(new Blob([data],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);}
function validBackup(x){
 if(!x||!Array.isArray(x.reports)||!Array.isArray(x.orders))return false;
 const reportIds=new Set(),orderIds=new Set(),linked=new Set();
 for(const r of x.reports){if(!Number.isInteger(r.id)||reportIds.has(r.id)||r.userId!==1||!M.cities.some(c=>c.id===r.cityId)||typeof r.description!=='string'||!Number.isFinite(r.lat)||!Number.isFinite(r.lng)||!Number.isFinite(new Date(r.reportedAt).getTime()))return false;
 try{if(M.priority(r.type)!==r.priority)return false;}catch{return false;}reportIds.add(r.id);}
 for(const o of x.orders){if(!Number.isInteger(o.id)||orderIds.has(o.id)||linked.has(o.reportId)||!reportIds.has(o.reportId)||o.crewId!==2||!['waiting','progress','done'].includes(o.status))return false;
 if(o.status==='progress'&&(!o.start||!Number.isFinite(new Date(o.start).getTime())))return false;
 if(o.status==='done'){try{M.duration(o.start,o.end);}catch{return false;}}orderIds.add(o.id);linked.add(o.reportId);}
 return true;
}
$('language').onclick=()=>{lang=lang==='tr'?'en':'tr';translate();};
$('role').onchange=e=>{role=e.target.value;render();};
$('cityToggle').onclick=e=>{const b=e.target.closest('[data-city]');if(b)selectCity(Number(b.dataset.city));};
$('filterCity').onchange=showRows;$('filterStatus').onchange=showRows;
$('newReport').onclick=()=>openReport();$('reportType').onchange=updatePriority;
$('reportCity').onchange=e=>fillCoordinates(Number(e.target.value));
$('reportForm').onsubmit=e=>{e.preventDefault();try{M.addReport(db,role,Object.fromEntries(new FormData(e.target)));persist();$('reportDialog').close();selectCity(Number($('reportCity').value));$('filterCity').value='0';$('filterStatus').value='all';render();notify(tr('saved'));}catch(err){$('formError').textContent=errorText(err);$('formError').hidden=false;}};
document.addEventListener('click',e=>{const btn=e.target.closest('[data-action]');if(btn){const id=Number(btn.dataset.id);if(btn.dataset.action==='view')openDetail(id);else makeChange(btn.dataset.action,id);}const close=e.target.closest('[data-close]');if(close)$(close.dataset.close).close();});
$('mock').onclick=()=>{$('mockOutput').hidden=!$('mockOutput').hidden;$('mockOutput').textContent=JSON.stringify(M.mockMunicipality(db,city),null,2);};
$('export').onclick=()=>download(JSON.stringify(db,null,2),'bike-bakim-veriler.json');
$('restore').onclick=()=>$('importFile').click();
$('importFile').onchange=async e=>{try{if(!e.target.files[0])return;const data=JSON.parse(await e.target.files[0].text());if(!validBackup(data))throw Error('invalid');if(confirm(tr('importConfirm'))){db={...M.seed(),reports:data.reports,orders:data.orders};persist();render();notify(tr('saved'));}}catch{notify(tr('importError'));}finally{e.target.value='';}};
$('reset').onclick=()=>{if(confirm(tr('resetConfirm'))){db=M.seed();persist();render();notify(tr('resetDone'));}};
if(!validBackup(db))db=M.seed();
persist();initMap();translate();
