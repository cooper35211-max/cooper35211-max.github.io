(function(){'use strict';
const zh=document.documentElement.lang.startsWith('zh'),$=s=>document.querySelector(s),calm=document.documentElement.classList.contains('calm'),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e},btn=(c,x,f)=>{const b=el('button',c,x);b.type='button';b.onclick=f;return b};
const L=(a,b)=>zh?a:b,EVW={gate:[' 閘極',' gate'],drain:[' 汲極',' drain'],switch:[' 按鍵',' switch'],opto:[' 光耦輸出',' optocoupler output'],out:[' 輸出腳',' output pin'],in:[' 輸入腳',' input pin'],'':['','']};
const ev=a=>{const s=[...new Set((a||[]).map(e=>`${e.r}${e.v?` (${e.v.slice(0,28)})`:''}${EVW[e.w][zh?0:1]}`))];return s.length?s.slice(0,4).join(L('、',', ')):L('只有電阻或保護元件','only resistors or protection parts')};
const DR={I:L('輸入','input'),O:L('輸出','output'),B:L('雙向','bidirectional'),'':'—'},ST={0:L('低電位','low'),1:L('高電位','high'),pu:L('內部上拉','internal pull-up'),pd:L('內部下拉','internal pull-down'),z:L('浮接','floating'),'':'—'};
const LV={err:L('接線錯誤','Wiring errors'),set:L('要改的設定','Settings to change'),ask:L('請你確認','To confirm'),etc:L('其他','Notes')},GR={err:'err',must:'set',fix:'set',ask:'ask',tip:'etc',info:'etc'},one=(n,a,b)=>`${n} ${n===1?a:b}`;
const M={
toOut:m=>L(`這裡接到 ${ev(m.ev)}，要設成輸出${m.ini?`，開機先${ST[m.ini]}`:''}。官方預設是輸入，照用的話這條線不會動作。`,`Connected to ${ev(m.ev)}, so it must be an output${m.ini?`, starting ${ST[m.ini]}`:''}. The default is input, which leaves this line dead.`),
toIn:m=>L(`${ev(m.ev)} 會推這條線，要設成輸入。官方預設是輸出，照用會兩邊互推。`,`${ev(m.ev)} drives this line, so it must be an input. The default is output, so both sides would drive it.`),
level:m=>L(`接到 ${ev(m.ev)}，是輸出，但沒有電阻決定開機時的高低。要先高還是先低？`,`Drives ${ev(m.ev)}, but no resistor sets its level at power-up. Should it start high or low?`),
both:m=>L(`同一條線上既有輸出又有輸入：${ev(m.ev)}。`,`This line has both a driver and a load: ${ev(m.ev)}.`),
dir:m=>L(`接到 ${ev(m.ev)}。官方預設是${DR[m.dir]}，你的板子是哪一種？`,`Connected to ${ev(m.ev)}. The default is ${DR[m.dir]}. Which is it on your board?`),
fight:m=>L(`模組會輸出，但 ${ev(m.ev)} 也在推同一條線。`,`The module drives this line, and so does ${ev(m.ev)}.`),
nodrive:m=>L(`模組和 ${ev(m.ev)} 都在等輸入，沒有人推這條線。`,`Both the module and ${ev(m.ev)} are inputs. Nothing drives this line.`),
divider:()=>L('同時有上拉和下拉電阻，請確認是刻意的。','Has both a pull-up and a pull-down. Check that this is intended.'),
short:m=>L(`這些模組腳接在同一條線 ${m.net}。`,`These module pins share one net, ${m.net}.`),
eeprom:m=>L(`有 ${ev(m.ev)}，請確認內容和位址符合 NVIDIA 的格式。`,`Found ${ev(m.ev)}. Check that its contents and address match the NVIDIA format.`),
noeeprom:()=>L('板上沒有 EEPROM，要把 tegra234-mb2-bct-misc-p3767-0000.dts 的 cvb_eeprom_read_size 由 <0x100> 改成 <0x0>。','No EEPROM on this carrier. In tegra234-mb2-bct-misc-p3767-0000.dts, change cvb_eeprom_read_size from <0x100> to <0x0>.'),
nouart:m=>L(`除錯序列埠沒接好，少了第 ${m.pins.join('、')} 腳。開不了機時會看不到任何訊息。`,`The debug serial port is not fully connected (pin ${m.pins.join(', ')}). If the board does not boot, you will see no log.`),
norec:()=>L('沒有接出來，無法進入燒錄模式。','Not connected, so the module cannot enter recovery mode for flashing.'),
nousb:m=>L(`USB0 沒有接好，少了第 ${m.pins.join('、')} 腳，無法從電腦燒錄。`,`USB0 is not fully connected (pin ${m.pins.join(', ')}), so the module cannot be flashed over USB.`),
usbc:()=>L('沒看到官方開發套件用的 FUSB301 控制器。設備樹裡 USB0 的 Type-C 設定要照你的電路改。','The FUSB301 controller used on the developer kit was not found. The USB0 Type-C part of the device tree must match your circuit.'),
lane:m=>L(`第 ${m.lanes} 組差動線不完整，少了第 ${m.pins.join('、')} 腳。`,`Lane ${m.lanes} is incomplete (pin ${m.pins.join(', ')}).`),width:m=>L(`接了第 ${m.lanes} 組，這個寬度不合規格。`,`Lanes ${m.lanes} are connected, which is not a valid width.`),
pcie:m=>L(`資料線有接，但第 ${m.pins[0]} 腳 ${m.s} 沒接。`,`Data lanes are connected, but ${m.s} (pin ${m.pins[0]}) is not.`),pciew:m=>L(`使用 x${m.w}。`,`Used as x${m.w}.`),pcieoff:()=>L('沒用到，可以在設備樹停用。','Not used. You can disable it in the device tree.'),
gnd:m=>L(`第 ${m.pins.join('、')} 腳要接地，現在沒有。`,`Pin ${m.pins.join(', ')} must be ground, but is not.`),
vdd:m=>L(`第 ${m.pins.join('、')} 腳沒有接到主電源。10 支電源腳都要接，電流才夠分。`,`Pin ${m.pins.join(', ')} is not on the main supply. All ten supply pins must be connected to share the current.`),
vddv:m=>L(`主電源 ${m.net} 是 ${m.v} V，模組只能吃 5 到 20 V。`,`The supply ${m.net} is ${m.v} V. The module accepts 5 V to 20 V.`),
bulk:m=>L(`主電源 ${m.net} 上沒看到電容。`,`No capacitors were found on the supply ${m.net}.`),
poweren:m=>L(`沒有接。模組內部把這支腳拉低，載板不推高就不會開機。`,`Not driven. The module pulls this pin low, so it stays off until the carrier drives it high.`),
powerseq:m=>L(`只用電阻拉高。要等主電源穩定後才能變高，請確認有延遲。`,`Only pulled up by a resistor. It must go high after the main supply is stable, so check that there is a delay.`),
shdn:m=>L(`沒有接。模組要求關機時，載板必須切斷 POWER_EN。`,`Not connected. When the module requests shutdown, the carrier must turn POWER_EN off.`),
rst:m=>L(`沒有接。官方用這條線在模組就緒後才打開載板的 3.3 V 和 1.8 V。`,`Not connected. NVIDIA uses this line to enable the carrier 3.3 V and 1.8 V supplies once the module is ready.`),
btn:m=>L(`沒有接電源鍵或喚醒來源，不影響自動開機的板子。`,`No power button or wake source. Fine for a board that powers on by itself.`),
rtc:m=>L(`沒有接備用電池，斷電後時間會歸零。`,`No backup battery, so the clock resets when power is removed.`),
vbus:m=>L(`沒有接 USB 電源偵測。USB0 要當裝置端使用時需要它。`,`USB power detection is not connected. USB0 needs it to work as a device port.`),
rail:m=>L(`直接接到 ${m.net}，這支腳是訊號腳。`,`Tied straight to ${m.net}, but this is a signal pin.`),
noend:m=>L(`第 ${m.pins.join('、')} 腳的線沒有接到任何晶片或接頭。`,`The line from pin ${m.pins.join(', ')} does not reach any chip or connector.`),
capdiff:m=>L(`兩條線只有一條串了電容，兩條都要一樣。`,`Only one of the two lines has a series capacitor. Both must match.`),
nocap:m=>L(`直接接到 ${m.to}，中間少了串聯電容。`,`Goes straight to ${m.to}. The series capacitors are missing.`),
nocapic:m=>L(`到 ${m.to} 之間沒有串聯電容，請確認放在後面那一段。`,`No series capacitors before ${m.to}. Check that they sit further along the line.`),
capval:m=>L(`串聯電容是 ${m.v}，官方建議 ${m.want}。`,`The series capacitor is ${m.v}. NVIDIA specifies ${m.want}.`),
swap:m=>L(`在 ${m.to} 這端正負接反了。`,`Positive and negative are swapped at ${m.to}.`),
swapname:m=>L(`線名 ${m.to} 跟模組腳的正負相反，請確認是刻意的。`,`The net name ${m.to} has the opposite polarity to the module pin. Check that this is intended.`),
swapok:m=>L(`正負對調了，這個介面允許，不用改。`,`Positive and negative are swapped. This interface allows it, so no change is needed.`),
mixed:m=>L(`這一對接到不同組的線：${m.a} 和 ${m.b}。`,`The two lines belong to different pairs: ${m.a} and ${m.b}.`),
txrx:m=>L(`傳送和接收接反了，現在接到 ${m.to} 的 ${m.f}。`,`Transmit and receive are crossed. It goes to ${m.f} on ${m.to}.`),
order:m=>L(`線道順序不對（${m.got}）。只能照順序，或整組倒過來。`,`The lane order is wrong (${m.got}). Lanes must be in order or fully reversed.`),
hdmimap:m=>L(`接到 HDMI 的 ${m.got}，應該接 ${m.want}。`,`Goes to HDMI ${m.got}, but should go to ${m.want}.`),
csi:m=>L(`相機線不完整，少了第 ${m.pins.join('、')} 腳。`,`The camera port is incomplete (pin ${m.pins.join(', ')} missing).`),
csipol:m=>L(`模組內部把 ${m.bits} 的正負對調了。照腳名接線時，設備樹的 lane_polarity 要設 "6"，否則收不到畫面。`,`The module swaps the polarity of ${m.bits} internally. If you wired by pin name, set lane_polarity to "6" in the device tree, or the camera will not stream.`),
cami2c:m=>L(`有接相機資料線，但沒有任何完整的 I2C 可以設定相機。`,`Camera data is connected, but no complete I2C bus is available to configure the camera.`),
dplane:m=>L(`${m.sig} 影像線不完整，少了第 ${m.pins.join('、')} 腳。`,`The ${m.sig} output is incomplete (pin ${m.pins.join(', ')} missing).`),
dpaux:m=>L(`第 ${m.pins.join('、')} 腳沒接好，讀不到螢幕資訊。`,`Pin ${m.pins.join(', ')} is not connected, so the display cannot be identified.`),
dphpd:m=>L(`沒有接螢幕插入偵測，接上螢幕不會有反應。`,`Hot-plug detect is not connected, so a display will not be noticed.`),
eth:m=>L(`網路線不完整，少了第 ${m.pins.join('、')} 腳。`,`The Ethernet pairs are incomplete (pin ${m.pins.join(', ')} missing).`),
eth100:m=>L(`只接了兩對，網路最快 100 Mbps。`,`Only two pairs are connected, which limits Ethernet to 100 Mbps.`),
ss:m=>L(`USB 線不完整，少了第 ${m.pins.join('、')} 腳。`,`The USB lines are incomplete (pin ${m.pins.join(', ')} missing).`),
ssusb2:m=>L(`有 ${m.n} 個 USB 3 埠，但只接了 ${m.m} 組 USB 2。每個埠都要搭配一組。`,`${m.n} USB 3 ports but only ${m.m} USB 2 pairs. Each port needs its own pair.`),
buspair:m=>L(`只接了一半，少了第 ${m.pins.join('、')} 腳。`,`Only half connected (pin ${m.pins.join(', ')} missing).`),
i2cpu:m=>L(`模組上已經有上拉電阻，載板又加了一組，總電阻會變小。`,`The module already has pull-ups. The extra ones on the carrier lower the total resistance.`),
busclk:m=>L(`有接資料線，但少了時脈（第 ${m.pins.join('、')} 腳）。`,`Data is connected, but the clock is not (pin ${m.pins.join(', ')}).`),
uartx:m=>L(`接到 ${m.to} 的 ${m.f}。傳送要接對方的接收，兩條要交叉。`,`Goes to ${m.f} on ${m.to}. Transmit must go to receive, so cross the two lines.`),
volt:m=>m.lv==='err'?L(`這是 ${m.vt} 的腳，卻被拉到 ${m.net}，會損壞模組。`,`This is a ${m.vt} pin pulled up to ${m.net}, which can damage the module.`):L(`這是 ${m.vt} 的腳，被電阻拉到 ${m.net}。要在腳位設定打開 3.3 V 耐壓，並用開汲極輸出。`,`This is a ${m.vt} pin pulled up to ${m.net}. Enable 3.3 V tolerance for it in the pinmux and use it as open-drain.`),
voltd:m=>L(`這是 ${m.vt} 的腳，卻由 ${m.v} V 供電的 ${m.to} 直接推，會損壞模組。`,`This is a ${m.vt} pin driven directly by ${m.to}, which runs from ${m.v} V. That can damage the module.`),
stub:m=>L(`這些線有一端沒接到東西，常見原因是漏接或名稱打錯：${m.nets.slice(0,8).join('、')}${m.nets.length>8?` 等 ${m.nets.length} 條`:''}。`,`These nets have a loose end, usually a missing wire or a mistyped name: ${m.nets.slice(0,8).join(', ')}${m.nets.length>8?` and ${m.nets.length-8} more`:''}.`),
deadend:m=>L(`${m.net} 上只有電阻或保護元件，沒有接到晶片或接頭。`,`${m.net} only has resistors or protection parts. It does not reach a chip or connector.`),
named:m=>L(`有一條線叫 ${m.net}，但沒有接到模組的這支腳。`,`A net named ${m.net} exists, but it does not reach this module pin.`),
othername:m=>L(`接到的線叫 ${m.net}，那是另一支腳的名稱。`,`Connected to ${m.net}, which is the name of a different module pin.`),
uphy:m=>L(`第二條線道當成獨立的 x1 使用，燒錄設定檔的 ODMDATA 要改成 gbe-uphy-config-9。`,`The second lane is used as its own x1 port. Set gbe-uphy-config-9 in ODMDATA in the flash configuration.`)};
const TT={stub:L('懸空的線','Loose nets')};
const E={format:L('看不懂這個檔案。請選 KiCad 匯出的網路表（.net 或 .xml）。','This file could not be read. Choose a netlist exported from KiCad (.net or .xml).'),notnet:L('這是 KiCad 的設計檔，不是網路表。請在原理圖編輯器選「檔案 → 匯出 → 網表」，再選匯出的 .net 檔。','This is a KiCad design file, not a netlist. In the Schematic Editor choose File → Export → Netlist, then pick the .net file.'),empty:L('檔案裡沒有任何接線，請重新匯出一次。','The file has no connections. Export it again.'),nomodule:L('找不到 260 腳的 Jetson 模組插座。','No 260-pin Jetson module socket was found.'),pinout:L('有大型插座或晶片，但接地腳的位置不符合 Orin NX／Orin Nano。目前只支援這兩款模組。','A large connector or chip was found, but its ground pins do not match Orin NX / Orin Nano. Only these two modules are supported.'),big:L('檔案超過 30 MB，請確認選的是網路表。','The file is over 30 MB. Check that it is a netlist.')};
const stage=$('#jc'),box=$('#jc-drop'),out=$('#jc-out'),st=$('#jc-st'),inp=$('#jc-file'),res=$('#jc-res'),read=$('#jc-read'),find=$('#jc-find');
let cur=null,R=null,last=null,states=null,held=[],filter='all',picks={},job=0;
const sample=$('#jc-sample').textContent,fixed=()=>[['DBG_TXD','236'],['PE_RST_N','181']].reduce((t,[n,p])=>t.replace(`(name "${n}")`,`(name "${n}")(node (ref "J1") (pin "${p}"))`),sample);
const board=JCBoard($('#jc-cv'),box,calm,(n,click)=>{if(click){held=n?[String(n)]:[];board.hot(held);info(held)}else{const a=n?[String(n)]:held;board.hot(a);info(a)}});
const key=m=>[m.code,m.pin,m.sig,m.s||'',m.lanes||'',m.nets||'',m.pins||''].join('|'),pinsOf=m=>m.pins||(m.pin?[m.pin]:[]),title=m=>TT[m.code]||(m.pin?m.pin+' ':'')+m.sig;
/* ---- pin read-out under the board ---- */
function info(a){if(!R)return;read.replaceChildren();
  if(!a.length){read.append(el('span','',matchMedia('(hover:hover)').matches?L('滑到任一支腳上，看它接到哪裡。','Point at any pin to see where it goes.'):L('點亮起來的腳，或輸入腳位編號。','Tap a lit pin, or enter a pin number.')));return}
  if(a.length>1){read.append(el('b','',L('第 ','Pins ')+a.join(L('、',', '))+L(' 腳','')));return}
  const p=R.pins[a[0]],m=R.msg.filter(x=>pinsOf(x).includes(a[0]))[0];read.append(el('b','',`${a[0]} ${p.sig||p.net}`),el('span','',p.net?`${L('接到','to')} ${p.net}${p.to.length?` · ${p.to.slice(0,5).join(', ')}${p.to.length>5?` +${p.to.length-5}`:''}`:''}`:L('沒有接線','Not connected')));if(m)read.append(el('em',GR[m.lv],LV[GR[m.lv]]))}
/* ---- running a check ---- */
function fail(c){job++;board.set(null);R=null;out.hidden=true;stage.dataset.s='idle';st.textContent=E[c]||E.format;box.classList.remove('shake');void box.offsetWidth;box.classList.add('shake')}
async function run(quick){if(!cur)return;let r;const me=++job;try{r=JC.check(JC.parse(cur.text),JC_DATA,$('input[name=jc-v]:checked').value)}catch(e){return fail(e.code)}
  const old=R;R=r;R.name=cur.name;st.textContent='';held=[];filter='all';if(!quick)last=old&&same(old,r)?old:null;if(!old||!same(old,r))picks={};
  states={};for(let p=1;p<=260;p++)states[p]=r.pins[p].k;for(const l of ['ask','must','fix','err'])for(const m of r.msg)if(m.lv===l)for(const p of pinsOf(m))states[p]=l;
  if(quick)board.set(states);else{out.classList.add('old');stage.dataset.s='scan';const y=stage.getBoundingClientRect();if(y.top<-20||y.bottom>innerHeight+200)scrollTo({top:scrollY+y.top-72,behavior:calm?'auto':'smooth'});
    const num=$('#jc-n'),sg=$('#jc-sig');await board.scan(states,old?1300:2300,t=>{const n=Math.max(1,Math.round(t*260));num.textContent=n;sg.textContent=r.pins[n].sig||r.pins[n].net||' '});if(me!==job)return}
  show()}
const same=(a,b)=>{const s=new Set(Object.values(a.pins).map(p=>p.net).filter(Boolean)),q=Object.values(b.pins).map(p=>p.net).filter(Boolean);return q.filter(n=>s.has(n)).length>q.length/2};
function show(){const n=g=>R.msg.filter(m=>GR[m.lv]===g).length,bad=n('err'),chg=n('set');stage.dataset.s='done';res.replaceChildren();
  const h=el('h2','',bad?L(`${bad} 個接線錯誤`,one(bad,'wiring error','wiring errors')):L('沒找到接線錯誤','No wiring errors found'));h.tabIndex=-1;if(bad)h.classList.add('bad');res.append(h);
  res.append(el('p','',chg?L(`另有 ${chg} 個開機設定要改`,`${one(chg,'boot setting','boot settings')} to change`):L('開機設定沒有要改的','No boot settings to change')));
  const a=el('div','jc-b');if(cur.demo===1)a.append(btn('go',L('看修好的版本','Check the fixed version'),()=>{cur={name:L('範例載板（修好）','Sample carrier, fixed'),text:fixed(),demo:2};run()}));
  const c=el('label','go'+(cur.demo===1?' line':''),cur.demo?L('檢查我的檔案','Check my file'):L('放進改好的版本','Check a new version'));c.htmlFor='jc-file';a.append(c);res.append(a);res.append(el('small','',`${R.name} · ${R.mod} · ${R.parts} ${L('個零件','parts')} · ${R.nets} ${L('條網路','nets')}`));
  info([]);path();list();out.hidden=false;out.classList.remove('old');h.focus({preventScroll:true})}
/* ---- boot path ---- */
function path(){const has=(...c)=>R.msg.filter(m=>c.includes(m.code)),pc=l=>R.msg.filter(m=>m.lv===l&&/^PCIE/.test(m.sig)),PW=['gnd','vdd','vddv','poweren','powerseq','shdn','rst','bulk'],pw=has(...PW),hs=R.msg.filter(m=>!m.pin&&m.code!=='short'&&!PW.includes(m.code)&&!/^(PCIE|USB0$|EEPROM$)/.test(m.sig)&&!/^(nouart|norec|nousb)$/.test(m.code)),io=R.msg.filter(m=>m.pin||m.code==='short'),S=[
  [L('電源','Power'),pw.filter(m=>m.lv==='err'),[],pw.filter(m=>m.lv==='ask')],
  [L('燒錄','Flash'),has('norec','nousb'),has('usbc')],[L('開機設定','Boot config'),[],has('noeeprom')],[L('除錯訊息','Debug log'),has('nouart'),[]],['PCIe',pc('err'),[]],[L('影像、相機、網路','Display, camera, LAN'),hs.filter(m=>m.lv==='err'),hs.filter(m=>m.lv==='must')],[L('控制腳位','I/O pins'),io.filter(m=>m.lv==='err'),io.filter(m=>m.lv==='fix'),io.filter(m=>m.lv==='ask')]];
  const w=$('#jc-path');w.replaceChildren();S.forEach(([t,b,s,q],i)=>{const none=t==='PCIe'&&!b.length&&!R.msg.some(m=>m.code==='pciew'),k=b.length?'err':s.length?'set':none?'none':'ok',li=el('li',k),all=[...b,...s,...(q||[])];li.style.setProperty('--i',i);
    const d=btn('','',()=>{const a=[...new Set(all.flatMap(pinsOf))];held=a;board.hot(a);info(a);stage.scrollIntoView({block:'nearest',behavior:calm?'auto':'smooth'})});const ic=el('i');ic.append(el('u','',{err:'✕',set:'!',ok:'✓',none:'–'}[k]));d.append(ic,el('b','',t),el('span','',b.length?L('要改接線','Fix the wiring'):s.length?L('要改設定','Change settings'):none?L('沒用到','Not used'):L('接線正常','Connected')));if(!all.some(m=>pinsOf(m).length))d.disabled=true;li.append(d);w.append(li)})}
/* ---- findings ---- */
const rows=()=>{const a=R.chg.map(c=>({...c}));for(const m of R.msg){const v=picks[m.pin];if(!v||!m.from)continue;let c=a.find(q=>q.pin===m.pin);if(m.code==='dir'){if(v===m.from[1]){continue}if(!c)a.push(c={pin:m.pin,sig:m.sig,from:m.from,ev:m.ev});c.to=[m.from[0],v,'']}else if(m.code==='level'){if(!c)a.push(c={pin:m.pin,sig:m.sig,from:m.from,ev:m.ev});c.to=[m.from[0],'O',v]}}return a};
function list(){const f=$('#jc-f'),u=$('#jc-list'),dl=$('#jc-delta');f.replaceChildren();u.replaceChildren();dl.replaceChildren();dl.hidden=!last;
  if(last){const a=new Set(last.msg.map(key)),b=new Set(R.msg.map(key)),w=m=>m.lv!=='info'&&m.lv!=='tip',gone=last.msg.filter(m=>w(m)&&!b.has(key(m))),add=R.msg.filter(m=>w(m)&&!a.has(key(m)));dl.append(el('b','',L(`跟「${last.name}」比：修好 ${gone.length} 項，新增 ${add.length} 項`,`Compared with ${last.name}: ${gone.length} fixed, ${add.length} new`)));if(gone.length)dl.append(el('span','',L('修好：','Fixed: ')+gone.map(m=>title(m)+(m.s?' '+m.s:'')).join(L('、',', '))));if(add.length)dl.append(el('span','new',L('新增：','New: ')+add.map(m=>title(m)+(m.s?' '+m.s:'')).join(L('、',', '))))}
  for(const g of ['all',...Object.keys(LV)]){const n=g==='all'?R.msg.length:R.msg.filter(m=>GR[m.lv]===g).length;if(!n)continue;const b=btn('f-'+g,'',()=>{filter=g;list();$('#jc-f .f-'+g).focus()});b.append(el('span','',g==='all'?L('全部','All'):LV[g]),el('b','',n));b.setAttribute('aria-pressed',filter===g);f.append(b)}
  R.msg.filter(m=>filter==='all'||GR[m.lv]===filter).forEach((m,i)=>{const g=GR[m.lv],li=el('li',g),ps=pinsOf(m);li.style.setProperty('--i',Math.min(i,10));const hd=el('div','h');hd.append(el('b','',title(m)),el('em',g,LV[g]));li.append(hd,el('p','',M[m.code](m)));const a=el('div','a');
    if(ps.length)a.append(btn('see',L('在板子上看','Show on board'),()=>{held=ps;board.hot(ps);info(ps);stage.scrollIntoView({block:'start',behavior:calm?'auto':'smooth'})}));
    if(m.from){const q=el('div','pk');q.setAttribute('role','group');q.setAttribute('aria-label',title(m));for(const [v,t] of m.code==='dir'?[['I',DR.I],['O',DR.O]]:[['0',ST[0]],['1',ST[1]]]){const b=btn('',t,()=>{picks[m.pin]=picks[m.pin]===v?undefined:v;for(const o of q.children)o.setAttribute('aria-pressed',picks[m.pin]===o.dataset.v);tally()});b.dataset.v=v;b.setAttribute('aria-pressed',picks[m.pin]===v);q.append(b)}a.append(q)}
    if(a.children.length)li.append(a);li.onpointerenter=e=>{if(e.pointerType==='mouse'&&!held.length)board.hot(ps)};li.onpointerleave=()=>{if(!held.length)board.hot([])};u.append(li)});tally()}
function tally(){const a=rows(),q=R.msg.filter(m=>m.from),d=q.filter(m=>picks[m.pin]).length;$('#jc-sum').textContent=L(`${a.length} 支腳的設定跟官方開發套件不同，其中 ${a.filter(c=>c.unused).length} 支沒有接線。`,`${a.length} pins differ from the developer kit settings, ${a.filter(c=>c.unused).length} of them unconnected.`)+(q.length?L(` 方向已確認 ${d}／${q.length}。`,` Pins confirmed: ${d} of ${q.length}.`):'')}
const f3=a=>[a[0]?'GPIO':L('專用功能','Function'),DR[a[1]],ST[a[2]]].join(' / ');
$('#jc-csv').onclick=()=>{const q=s=>`"${String(s).replace(/^([=+\-@])/,"'$1").replace(/"/g,'""')}"`,c='\uFEFF'+[[L('腳','Pin'),L('訊號','Signal'),L('官方預設','Default'),L('改成','Change to'),L('接到','Connected to')],...rows().map(c=>[c.pin,c.sig,f3(c.from),c.unused?L('未使用','Unused'):f3(c.to),c.unused?L('沒有接線','Not connected'):ev(c.ev)])].map(a=>a.map(q).join(',')).join('\r\n'),a=el('a');a.href=URL.createObjectURL(new Blob([c],{type:'text/csv;charset=utf-8'}));a.download='jetson-pin-changes.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5e3)};
const report=()=>{let t=`# ${L('Jetson 載板檢查','Jetson carrier check')}: ${R.name}\n`;for(const g in LV){const a=R.msg.filter(m=>GR[m.lv]===g);if(a.length)t+=`\n## ${LV[g]} (${a.length})\n`+a.map(m=>`- **${title(m)}**: ${M[m.code](m)}${picks[m.pin]&&m.from?` → ${L('已確認','confirmed')}: ${(m.code==='dir'?DR:ST)[picks[m.pin]]}`:''}`).join('\n')+'\n'}return t+`\n${L('檢查範圍是電路圖的接線。佈線、零件品質和軟體不在內。','Covers schematic connections. Layout, part quality and software are outside its scope.')}\n`};
$('#jc-copy').onclick=async e=>{const b=e.currentTarget,t=b.dataset.t||(b.dataset.t=b.textContent),x=$('#jc-txt');try{await navigator.clipboard.writeText(report());b.textContent=L('已複製','Copied');setTimeout(()=>b.textContent=t,1800)}catch(_){x.hidden=false;x.value=report();x.focus();x.select()}};
/* ---- inputs ---- */
async function take(f){if(!f)return;if(f.size>30e6)return fail('big');try{cur={name:f.name,text:await f.text()};run()}catch(e){fail('format')}}
inp.onchange=()=>{take(inp.files[0]);inp.value=''};let deep=0;
addEventListener('dragenter',e=>{e.preventDefault();deep++;stage.classList.add('over');board.speed(6)});addEventListener('dragover',e=>e.preventDefault());const off=()=>{deep=0;stage.classList.remove('over');board.speed(1)};addEventListener('dragleave',()=>{if(--deep<=0)off()});addEventListener('drop',e=>{e.preventDefault();off();take(e.dataTransfer.files[0])});
document.querySelectorAll('input[name=jc-v]').forEach(i=>i.onchange=()=>R&&run(true));$('#jc-demo').onclick=()=>{cur={name:L('範例載板','Sample carrier'),text:sample,demo:1};run()};$('#jc-skip').onclick=()=>board.skip();
find.oninput=()=>{if(!R)return;const q=find.value.trim().toUpperCase(),a=q?Object.keys(R.pins).filter(p=>/^\d+$/.test(q)?p===q:(R.pins[p].sig+' '+R.pins[p].net).toUpperCase().includes(q)):[];held=a;board.hot(a.length?a:[]);if(q&&!a.length){read.replaceChildren(el('span','',L('找不到這支腳。','No such pin.')))}else info(a)};
})();
