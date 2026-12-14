(async () => {
  const panel = document.querySelector('[data-decision]');
  const add = (parent, tag, text) => {
    const node = document.createElement(tag); if (text != null) node.textContent = text;
    parent.append(node); return node;
  };
  const number = value => value == null ? '—' : value.toLocaleString('cs-CZ', {maximumFractionDigits:1});
  const money = value => value == null ? '—' : `${number(Math.round(value))} Kč`;
  const date = day => new Date(`${day}T12:00:00`).toLocaleDateString('cs-CZ');
  const table = (headers, rows) => {
    const wrap = add(panel,'div'); wrap.className='ux-table-wrap'; wrap.style.overflowX='auto';
    const el=add(wrap,'table'); el.className='table mobile-stack';
    const head=add(add(el,'thead'),'tr'); headers.forEach(label=>add(head,'th',label));
    const body=add(el,'tbody'); rows.forEach(values=>{const row=add(body,'tr'); values.forEach((value,index)=>{add(row,'td',value).dataset.label=headers[index];});});
  };
  try {
    const response=await fetch('../data/current/portal_decisions.json',{cache:'no-cache'});
    if (!response.ok) throw Error();
    const data=await response.json(), key=panel.dataset.decision, view=data[key];
    if (!view) throw Error();
    if (key==='month') {
      const names={revenue:'Tržby s DPH · WPJ',margin:'Hrubá marže · ABRA',cash:'Hotovost · účty a pokladny'};
      table(['Ukazatel','Stav k','Skutečnost','Základ srovnání','Rozdíl'],view.map(row=>[names[row.key],date(row.day),money(row.actual),row.target!=null ? `${money(row.reference)} ${row.key==='cash'?'rezerva':'plán k datu'} (cíl ${money(row.target)})` : row.reference!=null ? `${money(row.reference)} · minulý měsíc ke stejnému dni` : 'Cíl ani srovnatelný stav zatím nejsou',money(row.difference)]));
      const revenue=view.find(row=>row.key==='revenue');
      if (revenue?.difference!=null) add(panel,'p',`${revenue.difference<0?'Tržby zaostávají o':'Tržby jsou nad srovnáním o'} ${money(Math.abs(revenue.difference))}. ${data.revenueDriver || ''}`);
      add(panel,'a','Rozpad tržeb v e-shopu').href='eshop.html'; add(panel,'span',' · '); add(panel,'a','Marže a hotovost ve financích').href='finance.html';
    } else if (key==='cohorts') {
      add(panel,'p',`Stav k ${date(view.asOf)}. Skupiny podle týdne první započtené objednávky v evidenci od března 2023; pouze identifikovaní zákazníci. Marže je součet za zákazníky s kompletní nákupní cenou k datu prodeje, nikoli odhad celé skupiny.`);
      const select=add(panel,'select'); select.setAttribute('aria-label','Vyhodnocované období'); [30,60,90].forEach(days=>{add(select,'option',`${days} dní`).value=days;});
      const render=()=>{panel.querySelector('.ux-table-wrap')?.remove(); table(['Týden od','Skupina','Noví zákazníci','Druhý nákup','Podíl','Hrubá marže','Zákazníci s cenami'],view.rows.filter(row=>row.days===Number(select.value)).map(row=>[date(row.week),row.name,number(row.n),row.repeat==null?'Okno ještě běží':number(row.repeat),row.repeat==null?'—':`${number(100*row.repeat/row.n)} %`,money(row.margin),row.priced==null?'—':`${number(row.priced)} / ${number(row.n)}`]));}; select.onchange=render; render();
    } else {
      add(panel,'p',`Objednáno ${date(view.from)} – ${date(view.to)}, stav k ${date(view.asOf)}. Časy jsou mediány podle historie stavů WPJ, nikoli nezávislé potvrzení dopravce. Osobní odběry a e-mail jsou vynechané.`);
      table(['Trh','Způsob doručení','Objednávky','Expedováno','Doručeno','Objednávka → expedice','Expedice → doručeno','V termínu'],view.rows.map(row=>[row.market,row.method,number(row.n),number(row.dispatched),number(row.delivered),row.warehouse==null?'—':`${number(row.warehouse)} h`,row.carrier==null?'—':`${number(row.carrier)} h`,row.known?`${number(100*row.onTime/row.known)} % (${row.onTime}/${row.known})`:'Bez slíbeného termínu']));
    }
  } catch { add(panel,'p','Data panelu nejsou dostupná. Ostatní přehledy můžeš používat dál.'); }
})();
