// Otomatik iş kuralı testleri. Çalıştırma: node tests.js
const assert = require('node:assert/strict');
const {performance} = require('node:perf_hooks');
const M = require('./model.js');
const results=[];
function test(id, name, input, expected, run) {
 const start=performance.now();
 try { const observed=run(); results.push({id,name,input,expected,observed:String(observed),result:'PASS',ms:+(performance.now()-start).toFixed(3)}); }
 catch(e) { results.push({id,name,input,expected,observed:e.message,result:'FAIL',ms:+(performance.now()-start).toFixed(3)}); }
}
function sample(cityId, type='pothole') {
 const c=M.cities.find(x=>x.id===cityId);
 return {cityId,type,description:'Test kaydı',lat:c.lat,lng:c.lng};
}
test('TV-01','Arıza bildirimi','5 İstanbul + 5 Amsterdam; geçerli konum ve açıklama','10/10 kayıt',()=>{
 const db={reports:[],orders:[]};for(let i=0;i<10;i++)M.addReport(db,'cyclist',sample(i<5?1:2));
 assert.equal(db.reports.length,10);assert.equal(new Set(db.reports.map(r=>r.id)).size,10);return '10/10 (%100)';
});
test('TV-02','Öncelik kuralları','5 arıza türü × 2 şehir','10/10 doğru öncelik',()=>{
 const expected=['high','high','medium','medium','low'];const db={reports:[],orders:[]};
 for(let cityId=1;cityId<=2;cityId++)M.types.forEach((t,i)=>assert.equal(M.addReport(db,'cyclist',sample(cityId,t.id)).priority,expected[i]));
 return '10/10 (%100)';
});
test('TV-03','İş emri eşleştirme','10 arıza, bakım ekibi rolü','10/10 eşleşme, tekrar engellenir',()=>{
 const db={reports:[],orders:[]};for(let i=0;i<10;i++){const r=M.addReport(db,'cyclist',sample(i<5?1:2));M.createOrder(db,'crew',r.id);}
 assert.equal(db.orders.length,10);assert.throws(()=>M.createOrder(db,'crew',1),/duplicate/);return '10/10; tekrar engellendi';
});
test('TV-04','Durum güncelleme','Bir arıza: iş emri oluştur, başlat, tamamla','Bekliyor → İşlemde → Tamamlandı',()=>{
 const db={reports:[],orders:[]},r=M.addReport(db,'cyclist',sample(1)),o=M.createOrder(db,'crew',r.id);
 assert.equal(o.status,'waiting');M.updateOrder(db,'crew',o.id,'progress','2026-12-01T10:00:00Z');assert.equal(o.status,'progress');
 M.updateOrder(db,'crew',o.id,'done','2026-12-01T13:30:00Z');assert.equal(o.status,'done');assert.equal(M.summary(db).done,1);return '3/3 durum doğru';
});
test('TV-05','Onarım süresi hesaplama','5 İstanbul + 5 Amsterdam tamamlanmış örnek görev','10/10 dakika hesabı doğru',()=>{
 const db=M.seed(), expected=[90,180,240,120,300,60,150,210,90,270];const completed=db.orders.filter(o=>o.status==='done');
 assert.equal(completed.length,10);completed.forEach((o,i)=>assert.equal(M.duration(o.start,o.end),expected[i]));return '10/10 (%100)';
});
test('TV-06','Şehir karşılaştırma','5 İstanbul, 5 Amsterdam tamamlanmış görev','İstanbul 186 dk; Amsterdam 156 dk',()=>{
 const db=M.seed(),a=M.summary(db,1),b=M.summary(db,2);assert.equal(a.done,5);assert.equal(b.done,5);assert.equal(a.average,186);assert.equal(b.average,156);
 assert.equal(M.mockMunicipality(db,1).average,186);return '186 dk / 156 dk';
});
test('TV-09','Geçersiz veri','Boş açıklama; geçersiz koordinat; bilinmeyen tür','Kayıt reddedilir',()=>{
 const db={reports:[],orders:[]};for(const input of [{...sample(1),description:' '},{...sample(1),lat:90},{...sample(1),type:'bad'}])assert.throws(()=>M.addReport(db,'cyclist',input));assert.equal(db.reports.length,0);return '3/3 reddedildi';
});
test('TV-10','Rol sınırı','Bisikletli iş emri oluşturur; ekip arıza bildirir','Yetkisiz işlemler reddedilir',()=>{
 const db={reports:[],orders:[]};const r=M.addReport(db,'cyclist',sample(1));assert.throws(()=>M.createOrder(db,'cyclist',r.id),/role/);assert.throws(()=>M.addReport(db,'crew',sample(1)),/role/);const o=M.createOrder(db,'crew',r.id);assert.throws(()=>M.updateOrder(db,'cyclist',o.id,'progress',new Date().toISOString()),/role/);return '3/3 reddedildi';
});
test('TV-11','Tarih ve durum sınırı','Geçersiz tarih; ters tarih; doğrudan tamamla','Hata döner, sıfır süre kabul edilir',()=>{
 assert.throws(()=>M.duration('bad','2026-12-01T10:00:00Z'),/date/);assert.throws(()=>M.duration('2026-12-01T11:00:00Z','2026-12-01T10:00:00Z'),/date/);assert.equal(M.duration('2026-12-01T10:00:00Z','2026-12-01T10:00:00Z'),0);
 const db={reports:[],orders:[]};const r=M.addReport(db,'cyclist',sample(1)),o=M.createOrder(db,'crew',r.id);assert.throws(()=>M.updateOrder(db,'crew',o.id,'done','2026-12-01T10:00:00Z'),/status/);return 'Tüm sınır kontrolleri başarılı';
});
test('TV-12','JSON veri aktarımı','Örnek kayıtlar JSON olarak dönüştürülür','13 arıza, 12 iş emri ve ortalama korunur',()=>{
 const a=M.seed(),b=JSON.parse(JSON.stringify(a));assert.equal(b.reports.length,13);assert.equal(b.orders.length,12);assert.deepEqual(M.summary(a),M.summary(b));return '13 arıza / 12 iş emri';
});
console.log(JSON.stringify(results,null,2));
if(results.some(r=>r.result==='FAIL')) process.exitCode=1;
