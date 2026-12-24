/* PCB 專區共用程式：進場、滑鼠傾斜、流程線；首頁另有逐層拆解（需要 flow.js） */
{
const $=s=>document.querySelector(s),A=s=>[...document.querySelectorAll(s)],root=document.documentElement,calm=root.classList.contains('calm');
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),sm=v=>v*v*(3-2*v),mix=(a,b,t)=>a+(b-a)*t,scene=$('#scene'),tr=$('#tr'),st=$('.st'),top=$('.top');
if($('.play'))$('.play').onclick=()=>{try{sessionStorage.setItem('cl-play','1');location.reload()}catch(e){}};
/* 影片 */
A('.vd').forEach(d=>{const v=d.querySelector('video'),b=d.querySelector('button');b.hidden=false;v.controls=false;b.onclick=()=>v.play().catch(()=>{v.controls=true;b.hidden=true});v.onplay=()=>{b.hidden=true;v.controls=true;v.focus()};v.onended=()=>{v.controls=false;v.load();b.hidden=false}});
/* 進場 */
if('IntersectionObserver'in window&&!calm){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -12% 0px'});A('.rv').forEach(e=>io.observe(e))}else A('.rv').forEach(e=>e.classList.add('in'));
if(!calm&&matchMedia('(hover:hover)').matches)A('.pic').forEach(e=>{e.onpointermove=v=>{const r=e.getBoundingClientRect();e.style.setProperty('--ry',((v.clientX-r.left)/r.width-.5)*14+'deg');e.style.setProperty('--rx',-((v.clientY-r.top)/r.height-.5)*10+'deg')};e.onpointerleave=()=>{e.style.removeProperty('--rx');e.style.removeProperty('--ry')}});
/* 流程線與頁首 */
const edge=()=>scene?scene.offsetHeight-innerHeight*.5:8,onScroll=()=>{top.classList.toggle('on',scrollY>edge());if(st){const b=st.getBoundingClientRect(),p=calm?1:cl((innerHeight*.85-b.top)/(innerHeight*.55));tr.style.clipPath=`inset(-20px ${(1-p)*100}% -20px 0)`;st.style.setProperty('--p',p)}};
addEventListener('scroll',onScroll,{passive:true});onScroll();
/* 電路板逐層拆解 */
if(scene){
const rig=$('.rig');
/* HTML 裡由下往上排（第 6 層在前），這裡反過來讓 0 = 零件面 */
const ly=A('.ly').reverse();[1,6].forEach(i=>{const c=document.createElement('canvas');c.width=1250;c.height=950;ly[i].append(c)});
const paths=(window.FLOW||[[],[]]).map(g=>g.map(q=>{const p=new Path2D;let l=0;for(let i=0;i<q.length;i+=2){if(i){p.lineTo(q[i]*10,q[i+1]*10);l+=Math.hypot(q[i]-q[i-2],q[i+1]-q[i-1])*10}else p.moveTo(q[0]*10,q[1]*10)}return[p,l,(q[0]*7.3+q[1]*3.1)%1]}));
const flow=(L,t)=>{const c=ly[L].querySelector('canvas'),x=c.getContext('2d');x.clearRect(0,0,1250,950);x.lineCap='round';x.globalCompositeOperation='lighter';paths[L===1?0:1].forEach(([p,l,o])=>{const n=60,cyc=l+n+160;x.setLineDash([n,cyc]);x.lineDashOffset=n-((t*.32+o*cyc)%cyc);x.strokeStyle='#ff7a2459';x.lineWidth=15;x.stroke(p);x.strokeStyle='#ffa35cb0';x.lineWidth=7;x.stroke(p);x.strokeStyle='#fff6e8';x.lineWidth=2.6;x.stroke(p)})};
const caps=A('.cap'),idx=$('.idx');
/* 9 個停留點：0 開場、1–7 各層、8 合起來。每段前 45% 停住，後面才換 */
const S=8,pos=()=>cl(-scene.getBoundingClientRect().top/(scene.offsetHeight-innerHeight));
idx.onclick=e=>{const a=e.target.closest('a');if(a){e.preventDefault();scrollTo({top:scene.offsetTop+(scene.offsetHeight-innerHeight)*(+a.dataset.i)/S,behavior:'smooth'})}};
let cur=pos()*S,mx=0,my=0,tx=0,ty=0,last=-1,seen=false;try{seen=sessionStorage.getItem('clpcb-intro');sessionStorage.setItem('clpcb-intro','1')}catch(e){}
const t0=performance.now(),D=calm||seen||pos()>.02?0:2000;if(D)caps[0].classList.remove('on');
addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5},{passive:true});
function pose(s,intro,now){const k=Math.floor(s),fr=s-k,q=k+sm(cl((fr-.25)/.5)),W=rig.offsetWidth,open=calm?1:sm(cl(q))*(1-sm(cl(q-7)));
 const f=calm?0:cl(q-1,0,6),gap=mix(W*.0035,W*(innerWidth<900?.1:.115),open)+(1-intro)*W*.3;
 const foc=calm?0:open;tx+=(mx-tx)*.06;ty+=(my-ty)*.06;
 rig.style.transform=`rotateX(${mix(52,54-foc*3,open)-ty*7}deg) rotateZ(${-30+q*2.2+tx*9}deg) translateZ(${-(calm?3:mix(3,6-f-1.1,foc))*gap}px)`;
 ly.forEach((e,i)=>{const d=cl(f-i),fade=calm?1:1-d*.95*foc,below=calm?1:mix(1,i>f+.02?cl(1-(i-f)*.17,.25):1,foc);
  e.style.transform=`translateZ(${(6-i)*gap+d*foc*W*.34}px)`;const it=cl(intro*1.9-(6-i)*.12);e.style.opacity=(fade*below*it).toFixed(3);e.style.visibility=fade*it<.06?'hidden':''});
 if(paths[0].length&&!calm){if(open>.05&&f<1.98)flow(1,now);if(f>4.2&&open>.05)flow(6,now)}
 const a=Math.round(q);if(a!==last&&intro>.9){last=a;caps.forEach((c,i)=>calm||c.classList.toggle('on',i===a));A('.idx a').forEach((e,i)=>e.classList.toggle('on',i+1===a))}
 $('.hint').style.opacity=q<.1&&intro>.95?1:0}
function tick(now){const r=scene.getBoundingClientRect();if(r.bottom>0){cur+=(pos()*S-cur)*.18;const i=D?1-Math.pow(1-cl((now-t0)/D),3):1;pose(cur,i,now)}if(!calm)requestAnimationFrame(tick)}
if(calm){pose(0,1,0);tick(0);addEventListener('resize',()=>pose(0,1,0))}else requestAnimationFrame(tick);
}
}
