// BIKE-BAKIM: veri modeli ve iş kuralları.
// Arıza ve iş emri ayrı listelerde saklanır.
(function (root) {
  const cities = [
    { id: 1, name: 'İstanbul', en: 'Istanbul', country: 'Türkiye', lat: 41.015, lng: 28.979 },
    { id: 2, name: 'Amsterdam', en: 'Amsterdam', country: 'Hollanda', lat: 52.3676, lng: 4.9041 }
  ];
  const types = [
    { id: 'pothole', tr: 'Yol çukuru', en: 'Pothole', priority: 'high' },
    { id: 'obstacle', tr: 'Tehlikeli engel', en: 'Dangerous obstacle', priority: 'high' },
    { id: 'sign', tr: 'Kırık tabela', en: 'Damaged sign', priority: 'medium' },
    { id: 'surface', tr: 'Bozuk yol yüzeyi', en: 'Damaged surface', priority: 'medium' },
    { id: 'marking', tr: 'Silinmiş yol çizgisi', en: 'Faded road marking', priority: 'low' }
  ];
  const users = [
    { id: 1, name: 'Örnek bisikletli', role: 'cyclist' },
    { id: 2, name: 'Örnek bakım ekibi', role: 'crew' }
  ];
  function priority(type) {
    const item = types.find(t => t.id === type);
    if (!item) throw Error('type');
    return item.priority;
  }
  function duration(start, end) {
    if (!start || !end) throw Error('date');
    const a = new Date(start).getTime(), b = new Date(end).getTime();
    if (!Number.isFinite(a) || !Number.isFinite(b) || b < a) throw Error('date');
    return Math.round((b - a) / 60000);
  }
  function nextId(list) { return Math.max(0, ...list.map(x => x.id)) + 1; }
  function addReport(db, role, input) {
    if (role !== 'cyclist') throw Error('role');
    const city = cities.find(c => c.id === Number(input.cityId));
    const lat = Number(input.lat), lng = Number(input.lng);
    const description = (input.description || '').trim();
    if (!city || !description || description.length > 300 || String(input.lat).trim() === '' ||
        String(input.lng).trim() === '' || !Number.isFinite(lat) || !Number.isFinite(lng) ||
        Math.abs(lat - city.lat) > 0.18 || Math.abs(lng - city.lng) > 0.23) throw Error('input');
    const report = { id: nextId(db.reports), userId: 1, cityId: city.id, type: input.type,
      description, lat, lng, priority: priority(input.type), reportedAt: new Date().toISOString() };
    db.reports.push(report);
    return report;
  }
  function createOrder(db, role, reportId) {
    if (role !== 'crew') throw Error('role');
    if (!db.reports.some(r => r.id === reportId)) throw Error('input');
    if (db.orders.some(o => o.reportId === reportId)) throw Error('duplicate');
    const order = { id: nextId(db.orders), reportId, crewId: 2, status: 'waiting', start: null, end: null };
    db.orders.push(order);
    return order;
  }
  function updateOrder(db, role, orderId, newStatus, time) {
    if (role !== 'crew') throw Error('role');
    const order = db.orders.find(o => o.id === orderId);
    if (!order) throw Error('input');
    if (order.status === 'waiting' && newStatus === 'progress') {
      if (!Number.isFinite(new Date(time).getTime()) || !time) throw Error('date');
      order.start = new Date(time).toISOString();
    } else if (order.status === 'progress' && newStatus === 'done') {
      duration(order.start, time); // bitiş başlangıçtan önce olamaz
      order.end = new Date(time).toISOString();
    } else throw Error('status');
    order.status = newStatus;
    return order;
  }
  function summary(db, cityId) {
    const reports = db.reports.filter(r => !cityId || r.cityId === cityId);
    const orders = db.orders.filter(o => reports.some(r => r.id === o.reportId));
    const completed = orders.filter(o => o.status === 'done');
    const minutes = completed.map(o => duration(o.start, o.end));
    return { total: reports.length, waiting: reports.length - orders.filter(o => o.status !== 'waiting').length,
      progress: orders.filter(o => o.status === 'progress').length, done: completed.length,
      average: minutes.length ? Math.round(minutes.reduce((a,b) => a+b,0)/minutes.length) : null };
  }
  // Belediye entegrasyonu: sunucu yerine örnek JSON yanıtı.
  function mockMunicipality(db, cityId) {
    return { source: 'Mock API', simulated: true, cityId, ...summary(db, cityId) };
  }
  function seed() {
    const reports = [], orders = [];
    const points = [
      [41.026,28.974],[41.009,28.962],[41.043,28.994],[40.991,29.028],[41.016,29.011],[41.038,29.003],[41.002,28.951],
      [52.373,4.892],[52.359,4.877],[52.366,4.931],[52.382,4.91],[52.349,4.9],[52.365,4.915]
    ];
    points.forEach(([lat,lng], i) => {
      const cityId = i < 7 ? 1 : 2;
      const local = i < 7 ? i : i - 7;
      const type = types[local % types.length].id;
      const start = Date.UTC(2026,11,1+local,8);
      reports.push({ id:i+1, userId:1, cityId,type,lat,lng, priority:priority(type),
        description: types[local%types.length].tr + ' – örnek pilot kaydı',
        reportedAt:new Date(start-7200000).toISOString() });
      if (local < 5) {
        orders.push({id:orders.length+1, reportId:i+1,crewId:2,status:'done',
          start:new Date(start).toISOString(),end:new Date(start+([90,180,240,120,300][local]+(cityId===2?-30:0))*60000).toISOString()});
      } else if (local === 5) {
        orders.push({id:orders.length+1,reportId:i+1,crewId:2,status:'progress',
          start:new Date().toISOString(),end:null});
      }
    });
    return { users: users.map(x=>({...x})), cities:cities.map(x=>({...x})), reports, orders };
  }
  const api = {cities,types,users,priority,duration,addReport,createOrder,updateOrder,summary,mockMunicipality,seed};
  if (typeof module !== 'undefined') module.exports = api; else root.BikeModel = api;
})(typeof window !== 'undefined' ? window : globalThis);
