const el = id => document.getElementById(id);
function add(parent, tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  parent.append(node);
  return node;
}
const label = word => word[0].toUpperCase()+word.slice(1);
const time = value => value.slice(5,10).replace('03-','Mar ')+' '+value.slice(11,16);
function render() {
  const {result:r,events,request} = cases[el('scenario').value];
  const decision = el('decision'), list = el('timeline');
  decision.replaceChildren();
  list.replaceChildren();
  decision.className = r.amounts ? '' : 'hold';
  const line = add(decision,'div','','line');
  if (r.amounts) {
    add(line,'h2','Ready for human review');
    for (const [title,count] of [['Covered',r.amounts.covered],['Excess for review',r.amounts.excessForReview]]) {
      const box=add(line,'div','');
      add(box,'strong',String(count));
      add(box,'p',title);
    }
    add(add(decision,'div','','bar'),'div','').style.width = (100*r.amounts.covered/request)+'%';
  } else {
    add(line,'h2',r.outcome === 'refuse' ? 'Controlling prohibition' : 'Clarification required');
    add(decision,'p',r.question);
  }
  el('digest').textContent = r.visibleDigest;
  el('dates').textContent = 'Effective through '+time(r.T)+' · Known by '+time(r.K)+' UTC';
  if (r.amounts) {
    const row = add(list,'div','','columns');
    for (const col of ['Event','Held','Used','Available']) add(row,'span',col);
  }
  const findings = new Map(r.findings.map(f => [f.event,f]));
  for (const event of events) {
    const finding = findings.get(event.id);
    const button = add(list,'button','');
    button.dataset.event = event.id;
    button.setAttribute('aria-pressed','false');
    const title = add(button,'span',label(event.action));
    add(title,'em',time(event.at).slice(0,6)+' · '+event.id);
    const step = r.steps?.find(s=>s.event===event.id);
    if (step) for (const n of [step.held,step.consumed,step.available]) add(button,'span',String(n));
    else add(button,'span',label(finding.verdict),'status');
    button.onclick = () => {
      for (const item of list.querySelectorAll('button')) item.setAttribute('aria-pressed',String(item===button));
      const panel = el('proof');
      panel.replaceChildren();
      add(panel,'h3',label(event.action)+' · '+label(finding.verdict));
      add(panel,'p',finding.reason.toLowerCase().replaceAll('_',' '));
      for (const [heading,refs] of [['Event and mandate',finding.supporting],['Adverse evidence',finding.opposing]]) {
        if (!refs.length) continue;
        add(panel,'h3',heading);
        for (const ref of refs) {
          const quote = add(panel,'blockquote',ref.quote,refs===finding.opposing?'bad':'');
          add(quote,'small',ref.sourceId+' · '+ref.revision+' · UTF-8 ['+ref.startByte+', '+ref.endByte+')');
        }
      }
    };
  }
  list.querySelector('[data-event="a"]').click();
}
el('scenario').onchange = render;
render();
