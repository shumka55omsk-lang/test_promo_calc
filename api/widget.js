export default function handler(req, res) {
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=60');
  res.end(`
(function(){
  const script = document.currentScript;
  const slug = script?.dataset?.client || new URLSearchParams(location.search).get('client') || 'demo';
  const mountId = script?.dataset?.mount || 'soft-window-calc';
  const apiBase = script?.src ? new URL(script.src).origin : location.origin;
  const root = document.getElementById(mountId) || document.body.appendChild(document.createElement('div'));
  root.id = mountId;

  const css = document.createElement('style');
  css.textContent = \`
    .swc{font-family:Arial,sans-serif;max-width:980px;margin:24px auto;padding:18px;border:1px solid #e5e7eb;border-radius:18px;background:#fff;box-shadow:0 10px 30px rgba(0,0,0,.07);color:#111827}.swc *{box-sizing:border-box}.swc h2{margin:0 0 12px;font-size:24px}.swc small{color:#6b7280}.swc-grid{display:grid;grid-template-columns:repeat(6,1fr);gap:10px;align-items:end}.swc label{font-size:12px;color:#374151;display:block;margin-bottom:4px}.swc input,.swc select{width:100%;padding:11px;border:1px solid #d1d5db;border-radius:12px;font-size:15px}.swc button{border:0;border-radius:12px;padding:12px 14px;font-weight:700;cursor:pointer}.swc-primary{background:#111827;color:white}.swc-muted{background:#f3f4f6;color:#111827}.swc-danger{background:#fee2e2;color:#991b1b}.swc-card{background:#f9fafb;border:1px solid #e5e7eb;border-radius:14px;padding:12px;margin-top:12px}.swc-total{font-size:28px;font-weight:800;margin-top:12px}.swc-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:12px}.swc-logo{max-height:44px;max-width:180px;object-fit:contain}.swc-row{margin-top:10px}.swc-blocked{text-align:center;padding:28px}.swc-pay{display:inline-block;background:#111827;color:#fff;text-decoration:none;border-radius:12px;padding:12px 16px;font-weight:700;margin-top:12px}@media(max-width:760px){.swc-grid{grid-template-columns:repeat(2,1fr)}.swc h2{font-size:20px}.swc{margin:10px;padding:12px}.swc-total{font-size:22px}}\`;
  document.head.appendChild(css);

  let settings = null;
  let windows = [{ width: 200, height: 150, count: 1, zipper: true, install: true }];

  function money(n){ return Math.round(n).toLocaleString('ru-RU') + ' ₽'; }
  function area(w){ return (Number(w.width||0)/100) * (Number(w.height||0)/100) * Number(w.count||1); }
  function perimeter(w){ return 2*((Number(w.width||0)/100)+(Number(w.height||0)/100))*Number(w.count||1); }
  function calcWindow(w){
    const a = area(w);
    let total = a * settings.pricePerM2;
    total += perimeter(w) * settings.edgingPricePerM;
    if (w.zipper) total += (Number(w.height||0)/100) * 2 * Number(w.count||1) * settings.zipperPricePerM;
    if (w.install) total += a * settings.installPricePerM2;
    return total;
  }
  function total(){ return windows.reduce((s,w)=>s+calcWindow(w),0); }

  async function load(){
    root.innerHTML = '<div class="swc"><b>Загрузка калькулятора...</b></div>';
    const r = await fetch(apiBase + '/api/check-access?slug=' + encodeURIComponent(slug), { headers: { 'x-origin-page': location.href }});
    const data = await r.json();
    if (!data.ok || !data.allowed) return renderBlocked(data);
    settings = data.settings;
    render();
  }

  function renderBlocked(data){
    root.innerHTML = \`<div class="swc swc-blocked"><h2>Подписка на калькулятор не активна</h2><p>Причина: <b>\${data.reason || data.error || 'access_denied'}</b></p><p>Продлите доступ, чтобы снова принимать заявки и формировать расчеты.</p>\${data.paymentLink ? '<a class="swc-pay" href="'+data.paymentLink+'" target="_blank">Продлить доступ</a>' : ''}</div>\`;
  }

  function render(){
    const rows = windows.map((w,i)=>\`
      <div class="swc-card">
        <div class="swc-grid">
          <div><label>Ширина, см</label><input type="number" value="\${w.width}" data-i="\${i}" data-k="width"></div>
          <div><label>Высота, см</label><input type="number" value="\${w.height}" data-i="\${i}" data-k="height"></div>
          <div><label>Кол-во</label><input type="number" value="\${w.count}" data-i="\${i}" data-k="count"></div>
          <div><label>Молния</label><select data-i="\${i}" data-k="zipper"><option value="true" \${w.zipper?'selected':''}>Да</option><option value="false" \${!w.zipper?'selected':''}>Нет</option></select></div>
          <div><label>Монтаж</label><select data-i="\${i}" data-k="install"><option value="true" \${w.install?'selected':''}>Да</option><option value="false" \${!w.install?'selected':''}>Нет</option></select></div>
          <div><button class="swc-danger" data-remove="\${i}">Удалить</button></div>
        </div>
        <div class="swc-row"><small>Площадь: \${area(w).toFixed(2)} м² · Периметр окантовки: \${perimeter(w).toFixed(1)} м · Расчет: <b>\${money(calcWindow(w))}</b></small></div>
      </div>\`).join('');

    root.innerHTML = \`
      <div class="swc">
        <div style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap">
          <div><h2>Расчет мягких окон</h2><small>\${settings.companyName} · тариф \${settings.plan} · доступ до \${new Date(settings.paidUntil).toLocaleDateString('ru-RU')}</small></div>
          \${settings.logoUrl ? '<img class="swc-logo" src="'+settings.logoUrl+'" alt="logo">' : ''}
        </div>
        \${rows}
        <div class="swc-actions">
          <button class="swc-muted" id="swc-add">Добавить окно</button>
        </div>
        <div class="swc-total">Итого: \${money(total())}</div>
        <div class="swc-card">
          <div class="swc-grid" style="grid-template-columns:repeat(4,1fr)">
            <div><label>Имя</label><input id="swc-name" placeholder="Иван"></div>
            <div><label>Телефон</label><input id="swc-phone" placeholder="+7..."></div>
            <div><label>Мессенджер</label><select id="swc-messenger"><option>WhatsApp</option><option>Telegram</option><option>MAX</option><option>Звонок</option></select></div>
            <div><button class="swc-primary" id="swc-send">Отправить заявку</button></div>
          </div>
          <small id="swc-status"></small>
        </div>
      </div>\`;

    root.querySelectorAll('input[data-k],select[data-k]').forEach(el=>el.addEventListener('input', onEdit));
    root.querySelectorAll('[data-remove]').forEach(el=>el.addEventListener('click',()=>{windows.splice(Number(el.dataset.remove),1); if(!windows.length)windows.push({width:200,height:150,count:1,zipper:true,install:true}); render();}));
    root.querySelector('#swc-add').addEventListener('click',()=>{windows.push({width:200,height:150,count:1,zipper:true,install:true}); render();});
    root.querySelector('#swc-send').addEventListener('click', sendLead);
  }

  function onEdit(e){
    const i = Number(e.target.dataset.i); const k = e.target.dataset.k; let v = e.target.value;
    if (k === 'zipper' || k === 'install') v = v === 'true'; else v = Number(v);
    windows[i][k] = v; render();
  }

  async function sendLead(){
    const status = root.querySelector('#swc-status');
    status.textContent = 'Отправляем...';
    const payload = { slug, customerName: root.querySelector('#swc-name').value, customerPhone: root.querySelector('#swc-phone').value, customerMessenger: root.querySelector('#swc-messenger').value, windows, totalPrice: total(), sourceUrl: location.href };
    const r = await fetch(apiBase + '/api/lead', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload) });
    const data = await r.json();
    status.textContent = data.ok ? 'Заявка отправлена. Мы скоро свяжемся.' : 'Ошибка отправки: ' + (data.error || 'unknown');
  }

  load().catch(err=>{root.innerHTML='<div class="swc">Ошибка загрузки: '+err.message+'</div>';});
})();
`);
}
