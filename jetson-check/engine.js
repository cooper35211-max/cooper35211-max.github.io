/* Jetson Orin NX / Nano carrier check. Runs entirely in the browser: nothing is uploaded. */
(function(root){'use strict';
const last=n=>(n||'').split('/').pop();
const isGnd=n=>/^(A|D|P)?GND\w*$|^VSS$/i.test(last(n));
const isPwr=n=>/^(\+|\d+V\d*|V(CC|DD|IN|BUS|SYS|BAT|OUT)|P?\d+V\d)/i.test(last(n))&&!/DET|MON|EN$|_N$/i.test(last(n));
const err=c=>Object.assign(new Error(c),{code:c});
/* ---- reading a KiCad netlist, both formats ---- */
function sexp(s){
  let i=0;const n=s.length,st=[];let cur=[];
  while(i<n){const c=s[i];
    if(c==='('){st.push(cur);cur=[];i++}
    else if(c===')'){if(!st.length)throw err('format');const p=st.pop();p.push(cur);cur=p;i++}
    else if(c==='"'){let o='';i++;while(i<n&&s[i]!=='"'){if(s[i]==='\\')i++;o+=s[i++]}i++;cur.push(o)}
    else if(c<=' ')i++;
    else{let j=i;while(j<n&&s[j]>' '&&s[j]!=='('&&s[j]!==')')j++;cur.push(s.slice(i,j));i=j}}
  if(st.length)throw err('format');return cur[0]}
const kids=(a,k)=>a.filter(x=>Array.isArray(x)&&x[0]===k),val=(a,k)=>{const x=kids(a,k)[0];return x&&typeof x[1]==='string'?x[1]:''};
const ent=s=>s.replace(/&#(x?)([\da-f]+);/gi,(m,x,d)=>String.fromCodePoint(parseInt(d,x?16:10))).replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&');
const attr=t=>{const o={};for(const m of t.matchAll(/([\w:]+)="([^"]*)"/g))o[m[1]]=ent(m[2]);return o};
function parse(text){
  const N={val:Object.create(null),dnp:new Set(),nets:new Map()};text=text.replace(/^\uFEFF/,'').trim();
  const comp=(r,v,d)=>{N.val[r]=v;if(d||/^DN[PIF]|NC$/.test(v))N.dnp.add(r)};
  const net=(name,nodes)=>{if(!name.startsWith('unconnected-'))N.nets.set(name,(N.nets.get(name)||[]).concat(nodes))};
  if(/^\((kicad_sch|kicad_pcb|kicad_pro)/.test(text)||/^\{/.test(text))throw err('notnet');
  if(text.startsWith('(')){
    const e=sexp(text);if(!e||e[0]!=='export')throw err('format');
    for(const c of kids(kids(e,'components')[0]||[],'comp'))comp(val(c,'ref'),val(c,'value'),kids(c,'property').some(p=>val(p,'name').toLowerCase()==='dnp'));
    for(const x of kids(kids(e,'nets')[0]||[],'net'))net(val(x,'name'),kids(x,'node').map(d=>({r:val(d,'ref'),p:val(d,'pin'),f:val(d,'pinfunction'),t:val(d,'pintype')})));
  }else if(/^<\?xml|^<export/.test(text)){
    for(const m of text.matchAll(/<comp ([^>]*)>([\s\S]*?)<\/comp>/g))comp(attr(m[1]).ref,ent((m[2].match(/<value>([\s\S]*?)<\/value>/)||[])[1]||''),/<property name="dnp"/i.test(m[2]));
    for(const m of text.matchAll(/<net ([^>]*[^/])>([\s\S]*?)<\/net>/g))net(attr(m[1]).name||'',[...m[2].matchAll(/<node ([^>]*)>/g)].map(x=>{const a=attr(x[1]);return{r:a.ref,p:a.pin,f:a.pinfunction||'',t:a.pintype||''}}));
  }else throw err('format');
  if(!N.nets.size)throw err('empty');return index(N)}
function index(N){N.at=new Map();N.by=new Map();for(const [n,l] of N.nets){const k=l.filter(x=>!N.dnp.has(x.r));N.nets.set(n,k);for(const x of k){N.at.set(x.r+'|'+x.p,n);if(!N.by.has(x.r))N.by.set(x.r,[]);N.by.get(x.r).push({p:x.p,n,f:x.f})}}return N}
/* the module socket: 260 numbered pins whose ground pins sit where the Orin NX / Nano pinout has them */
function findModule(N,D){
  let best=null;
  for(const [r,q] of N.by){if(q.length<90)continue;const g=D.gnd.filter(p=>isGnd(N.at.get(r+'|'+p))).length/D.gnd.length,v=new Set(D.vdd.map(p=>N.at.get(r+'|'+p))),s=g+(v.size===1&&!v.has(undefined)&&!isGnd([...v][0])?.2:0);if(!best||s>best.s)best={r,s,g}}
  if(!best)throw err('nomodule');if(best.g<.8||best.s<1)throw err('pinout');return best.r}
function look(N,net,mod,hop,seen){
  hop=hop||0;seen=seen||new Set([net]);const o={pull:[],D:[],L:[],conn:[],other:[]};
  for(const {r,p,f,t} of N.nets.get(net)||[]){
    if(r===mod)continue;const k=(r.match(/^[A-Za-z]+/)||[''])[0].toUpperCase(),v=N.val[r]||'';let q=N.by.get(r)||[];const who=(w)=>({r,v,w}),ty=t.split('+')[0];
    if(k==='R'||k==='RN'){
      if(q.length>2){const m=f.match(/^(R\d+)\.[12]/);if(m)q=q.filter(a=>a.f.startsWith(m[1]+'.'))}
      if(q.length===2){const other=q.find(a=>a.p!==p).n;
        if(isGnd(other)||isPwr(other))o.pull.push(isGnd(other)?'down':'up');
        else if(hop<2&&!seen.has(other)){const x=look(N,other,mod,hop+1,new Set([...seen,other]));for(const a in o)o[a].push(...x[a])}
        continue}}
    if(['C','D','TP','FB','L'].includes(k)){if(k==='D'&&q.length===2)o.other.push(who(''));continue}
    if(k==='Q'||k==='M'){const s=q.find(a=>/^S/i.test(a.f));if(/^G/i.test(f))o.L.push(who('gate'));else if(/^D/i.test(f)&&s&&isGnd(s.n))o.D.push(who('drain'));else o.other.push(who(''))}
    else if(['SW','S','BTN'].includes(k))o.D.push(who('switch'));
    else if(/TLP|PC817|LTV|EL\d{3}|opto/i.test(v))o.D.push(who('opto'));
    else if(['J','P','CN','X'].includes(k))o.conn.push(who(''));
    else if(ty==='output'||ty==='open_collector')o.D.push(who('out'));
    else if(ty==='input')o.L.push(who('in'));
    else o.other.push(who(''))}
  return o}
function check(N,D,variant){
  const mod=findModule(N,D),msg=[],chg=[],at=p=>N.at.get(mod+'|'+p),pn=s=>D.names[s]===undefined?undefined:at(D.names[s]);
  const say=(lv,code,pin,sig,x)=>msg.push(Object.assign({lv,code,pin,sig},x)),seen=new Map();
  const over=variant==='DP'?Object.fromEntries(D.dp.map(a=>[a[0],a])):{};
  for(const row of D.pins){
    const [pin,sig,gpio,d0,i0,note]=over[row[0]]||row,net=at(pin);let dir=d0,ini=i0;
    if(!net||N.nets.get(net).length<2){if(!note)chg.push({pin,sig,unused:1,from:[gpio,d0,i0]});continue}
    if(!seen.has(net))seen.set(net,[]);seen.get(net).push(pin+' '+sig);
    const x=look(N,net,mod),pu=x.pull.includes('up'),pd=x.pull.includes('down'),want=x.D.length&&x.L.length?'X':x.D.length?'I':x.L.length?'O':'',ev=[...x.D,...x.L,...x.conn,...x.other];
    if(gpio){
      if(want==='O'){dir='O';if((ini!=='0'&&ini!=='1')||pu||pd)ini=pd&&!pu?'0':pu&&!pd?'1':'';if(!ini)say('ask','level',pin,sig,{ev,from:[gpio,d0,i0]});if(d0!=='O')say('fix','toOut',pin,sig,{ev,ini})}
      else if(want==='I'){dir='I';if(ini==='0'||ini==='1'||((pu||pd)&&ini!=='z'))ini='';if(d0!=='I')say('fix','toIn',pin,sig,{ev})}
      else if(want==='X')say('err','both',pin,sig,{ev});
      else say('ask','dir',pin,sig,{ev,dir:d0,from:[gpio,d0,i0]});
    }else{
      if(dir==='O'&&x.D.length)say('err','fight',pin,sig,{ev:x.D});
      if(dir==='I'&&x.L.length&&!x.D.length)say('err','nodrive',pin,sig,{ev:x.L});
      if((pu||pd)&&(ini==='pu'||ini==='pd'))ini='';
    }
    if(pu&&pd)say('ask','divider',pin,sig,{});
    if(dir!==d0||ini!==i0)chg.push({pin,sig,from:[gpio,d0,i0],to:[gpio,dir,ini],ev});
  }
  for(const [n,l] of seen)if(l.length>1)say('err','short','',l.join(', '),{net:last(n),pins:l.map(x=>x.split(' ')[0])});
  const off=(...n)=>n.filter(x=>!pn(x)).map(x=>String(D.names[x]));
  const ee=Object.keys(N.val).filter(r=>!N.dnp.has(r)&&/24(C|AA|LC|FC|CW)\d|CAT24|AT24|M24/i.test(N.val[r]));
  ee.length?say('ask','eeprom','','EEPROM',{ev:ee.map(r=>({r,v:N.val[r],w:''}))}):say('must','noeeprom','','EEPROM',{});
  if(!(pn('UART2_TXD')&&pn('UART2_RXD')))say('err','nouart','','UART2',{pins:off('UART2_TXD','UART2_RXD')});
  if(!pn('FORCE_RECOVERY*'))say('err','norec','','FORCE_RECOVERY*',{pins:off('FORCE_RECOVERY*')});
  if(!(pn('USB0_D_P')&&pn('USB0_D_N')))say('err','nousb','','USB0',{pins:off('USB0_D_P','USB0_D_N')});else if(!Object.keys(N.val).some(r=>!N.dnp.has(r)&&/FUSB30/i.test(N.val[r])))say('must','usbc','','USB0',{pins:[String(D.names.USB0_D_P),String(D.names.USB0_D_N)]});
  for(const [c,n,nm] of [['PCIE0',4,'C4'],['PCIE1',1,'C1']]){
    const full=[],part=[],sig=`${c} (${nm})`;
    for(let i=0;i<n;i++){const q=['RX','TX'].flatMap(a=>['P','N'].map(b=>pn(`${c}_${a}${i}_${b}`)));q.every(Boolean)?full.push(i):q.some(Boolean)&&part.push(i)}
    if(part.length)say('err','lane','',sig,{lanes:part.join(', '),pins:part.flatMap(i=>off(...['RX','TX'].flatMap(a=>['P','N'].map(b=>`${c}_${a}${i}_${b}`))))});
    if(full.length){if(full.some((a,i)=>a!==i)||full.length===3)say('err','width','',sig,{lanes:full.join(', ')});
      for(const s of ['RST*','CLKREQ*','CLK_P','CLK_N'])if(!pn(`${c}_${s}`))say('err','pcie','',sig,{s,pins:off(`${c}_${s}`)});
      say('info','pciew','',sig,{w:full.length})}
    else if(!part.length)say('tip','pcieoff','',sig,{})}
  /* every pin, for the board view */
  const sg=Object.fromEntries([...Object.entries(D.names).map(([a,b])=>[b,a]),...D.pins.map(a=>[a[0],a[1]])]),pins={};
  for(let p=1;p<=260;p++){const n=at(String(p)),l=n?N.nets.get(n).filter(x=>x.r!==mod):[];pins[p]={sig:sg[p]||(D.gnd.includes(p)?'GND':D.vdd.includes(p)?'VDD_IN':''),net:l.length?last(n):'',to:[...new Set(l.map(x=>x.r))],k:D.gnd.includes(p)?'gnd':D.vdd.includes(p)?'pwr':l.length?'ok':'off'}}
  const o=['err','must','fix','ask','tip','info'];msg.sort((a,b)=>o.indexOf(a.lv)-o.indexOf(b.lv));
  return{mod,msg,chg,pins,parts:Object.keys(N.val).length,nets:N.nets.size}}
const api={parse,index,check};if(typeof module==='object')module.exports=api;else root.JC=api;
})(this);
