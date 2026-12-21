const $ = s => document.querySelector(s);
const nav = $('nav');
function toggleMenu(open){
  nav.classList.toggle('open',open);
  $('#menu').setAttribute('aria-expanded',open);
}
$('#menu').onclick=()=>toggleMenu(!nav.classList.contains('open'));
nav.onclick=()=>toggleMenu(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggleMenu(false)});
const breath=$('#breath'),orb=$('#orb');
let timer;
$('#play').onclick=()=>{
  breath.showModal();
  let step=0;
  function cycle(){
    orb.classList.toggle('in',step%2===0);
    orb.textContent=step===20?'پایان':step%2?'بازدم':'دم';
    if(step++<20)timer=setTimeout(cycle,3000);
    else orb.classList.remove('in');
  }
  cycle();
};
breath.onclose=()=>{clearTimeout(timer);orb.classList.remove('in')};
document.querySelectorAll('.close,#stop').forEach(btn=>btn.onclick=()=>btn.closest('dialog').close());
const groups=[
 ['حرکت و قدرت در بارداری',['تمرین‌های کمردرد','تمرین‌های درد لگن','تقویت عضلات','قدرت و انعطاف','تمرین‌های مربوط به یبوست و سوزش سر دل'],[40,40,40,40,40]],
 ['آرامش و تعادل',['تکنیک‌های کاهش استرس','تمرین‌های تعادلی','مراقبه و تن‌آرامی'],[40,30,20]],
 ['در اتاق زایمان',['آمادگی برای باز شدن دهانه رحم','قرارگیری سر جنین در لگن','تنفس در زایمان','حرکت‌های اتاق زایمان','شروع درد زایمان','کار با توپ زایمان'],[40,20,20,40,30,20]],
 ['تمرین‌های القای زایمان',['بخش اول','بخش دوم','بخش سوم','بخش چهارم','بخش پنجم'],[30,30,30,20,20]]
];
const fa=n=>n.toLocaleString('fa-IR');
groups.forEach(([title,lessons,times],i)=>{
  const group=document.createElement('details');
  group.name='lessons';
  group.open=!i;
  group.innerHTML='<summary>'+fa(i+1)+'　'+title+'</summary>'+
    (i>1?'<p>فقط با تأیید و راهنمایی مستقیم تیم درمان.</p>':'')+
    lessons.map((l,k)=>'<div>'+l+'<span>'+fa(times[k])+' دقیقه</span></div>').join('');
  $('#modules').append(group);
});
const clamp=x=>Math.max(0,Math.min(x,1));
function ease(x){x=clamp(x);return x*x*(3-2*x)}
// Keyframes in viewport percentages. Hermite tangents keep turns continuous.
const widePath=[[46,29],[53,39],[50,58],[38,72],[19,73],[11,61],[14,51],[23,57],[39,79],[51,75],[56,50],[54,29],[47,19],[33,10],[14,20],[9,31],[16,38]];
const narrowPath=[[88,56],[80,70],[57,74],[22,61],[10,43],[13,35],[22,45],[35,55],[62,54],[86,43],[88,26],[76,14],[58,10],[36,11],[14,16],[16,22],[23,20]];
const flyer=$('.flight');
let heading=130,bank=0,previousP=0,lastTime=0,viewportW,viewportH,portraitSize;
function point(path,p){
  const t=clamp(p)*(path.length-1), i=Math.min(path.length-2,Math.floor(t)), u=t-i;
  return [0,1].map(axis=>{
    const at=k=>path[Math.max(0,Math.min(path.length-1,k))][axis];
    const a=at(i), b=at(i+1), m=(b-at(i-1))/2, n=(at(i+2)-a)/2;
    return (a+(b-a)*u*u*(3-2*u)+u*(1-u)*((1-u)*m-u*n))*(axis?viewportH:viewportW)/100;
  });
}
// Resample by distance, so a longer bend does not suddenly accelerate.
let distances=[],route,direction=1;
function measureRoute(){
  route=viewportW<=840?narrowPath:widePath;
  const steps=384;
  distances=[0];
  let prev=point(route,0);
  for(let i=1;i<=steps;i++){
    const next=point(route,i/steps);
    distances.push(distances[i-1]+Math.hypot(next[0]-prev[0],next[1]-prev[1]));
    prev=next;
  }
}
function distanceAt(p){
  let lo=0,hi=distances.length-1;
  const goal=p*distances[hi];
  while(hi-lo>1){
    const mid=(lo+hi)>>1;
    if(distances[mid]<goal)lo=mid;else hi=mid;
  }
  return (lo+(goal-distances[lo])/(distances[hi]-distances[lo]))/(distances.length-1);
}

function fly(p,dt){
  const path=route;
  const rest=ease((p-.86)/.10);
  const travel=clamp(p/.96);
  // Ease into the last flower, leaving room to settle before the story unpins.
  p=distanceAt(travel<.8?travel:.8+.2*(1-Math.pow(1-(travel-.8)*5,2))*(.5+(travel-.8)*2.5));
  const [x,y]=point(path,p);
  const [x0,y0]=point(path,p-.001),[x1,y1]=point(path,p+.001);
  const delta=p-previousP;
  if(Math.abs(delta)>.000001)direction=Math.sign(delta);
  previousP=p;
  const tangent=Math.atan2((y1-y0)*direction,(x1-x0)*direction)*180/Math.PI+90;
  const target=tangent+(((36-tangent)%360+540)%360-180)*rest;
  const turn=((target-heading)%360+540)%360-180;
  heading+=turn*(1-Math.exp(-dt*12));
  bank+=(Math.max(-38,Math.min(38,turn*.55))-bank)*(1-Math.exp(-dt*7));
  flyer.style.setProperty('--rest',rest);
  flyer.classList.toggle('landed',rest>.98);
  const size=.92-.03*rest+.15*Math.sin(p*5*Math.PI)+.14*clamp(Math.abs(delta)/dt*3);
  flyer.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%) perspective(420px) rotateZ('+heading+'deg) rotateY('+bank+'deg) scale('+size+')';
  if(Math.abs(turn)>.15||Math.abs(bank)>.15)update();
}
const intro=$('.intro'),film=$('.film'), chapters=[...document.querySelectorAll('[data-ch]')];
const scenes=[...film.querySelectorAll('figure')];
let frame=0,span=0,y=scrollY;
const portrait=$('.portrait'),orbit=$('.orbit'),nearBloom=$('.near'),farBloom=$('.far');
const mainCopy=$('main'),topBar=$('header');
const captions=scenes.map(el=>el.querySelector('figcaption'));
const perch=$('.perch'),curtain=$('.curtain');
const petals=Array.from({length:9},(_,i)=>{
  const el=document.createElement('div');
  el.style.setProperty('--hue',i%2?'#e1b8e7':'#b59ce3');
  curtain.append(el);
  return el;
});
function transition(p){
  const second=p>.59;
  const t=clamp((p-(second ? .655 : .34))/.16);
  const phase=p<.42?0:p<.735?1:2;
  const burst=Math.sin(t*Math.PI);
  const origin=viewportW<=840?.50:.31;
  petals.forEach((el,i)=>{
    el.hidden=!(t>0&&t<1);
    if(el.hidden)return;
    const d=(i-4)/4;
    const u=clamp((t-.09*Math.abs(d))/.91);
    const radius=viewportW<=840?viewportW:viewportH;
    const size=(1.08-.78*Math.abs(d))*Math.pow(Math.sin(u*Math.PI),2);
    const x=viewportW*origin+radius*((u-.5)*3.4*(second?-1:1)+d*.3);
    const y=viewportH*(viewportW<=840?.36:.5)+radius*(d*.62+.12*Math.sin(6*u+i));
    el.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%) rotate('+(u*155+i*56)+'deg) scale('+size+')';
  });
  portrait.style.opacity=1-ease((burst-.69)/.29);

  const open=ease((p-.805)/.135);
  perch.style.transform='translate(-50%,-50%) scale('+open+') rotate('+((1-open)*-78)+'deg)';
  perch.style.opacity=open;
  $('.garden').style.backgroundColor=phase===1?'#c5b3eb':phase===2?'#f9e3ee':'transparent';
  setPose(phase,p);
  return burst;
}

let lastScene=-1;
function render(now){
  frame=0;
  if(!span)return;
  const dt=Math.max(.001,Math.min(.05,(now-lastTime)/1000));
  lastTime=now;
  const goal=Math.min(scrollY,span);
  y+=(goal-y)*(1-Math.exp(-dt*10));
  if(Math.abs(goal-y)>.15)update();else y=goal;
  const p=clamp(y/span),out=ease(p/.145);
  fly(p,dt);
  if(p===lastScene)return;
  if(!playFrame && (lastScene<0 || (lastScene>.97)!==(p>.97)))movie.textContent=p>.97?"پخش دوباره":"پخش داستان";
  lastScene=p;
  const burst=transition(p);
  const zoom=ease(p/.27),mobile=viewportW<=840;
  const endSize=mobile?Math.min(viewportW*1.04,viewportH*.59):Math.min(viewportW*.54,viewportH*.86);
  const closeUp=ease((p-.69)/.16);
  const scale=1+(endSize/portraitSize-1)*zoom+.19*burst+
    closeUp*(endSize/portraitSize)*(mobile?.31:.42);
  const x=(mobile?0:viewportW*.035*zoom)+burst*viewportW*(p<.59?-.05:.05);
  const lift=mobile?viewportH*(.32*zoom-.029*closeUp):viewportH*(.025*zoom-.065*closeUp);
  portrait.style.transform='translate3d('+x+'px,'+(-lift)+'px,0) scale('+scale+')';
  orbit.style.transform='scale('+(1+3.4*ease(p/.29))+')';
  orbit.style.opacity=1-ease((p-.17)/.23);
  nearBloom.style.transform='translateY('+(-out*45)+'%) rotate('+out*32+'deg)';
  farBloom.style.transform='translateY('+(out*80)+'%) rotate('+(-out*42)+'deg)';
  mainCopy.style.transform='translateY('+(-110*out)+'px)';
  mainCopy.style.opacity=1-out;
  topBar.style.transform='translateY('+(-130*out)+'%)';
  topBar.inert=mainCopy.inert=out>.85;
  film.style.opacity=ease((p-.095)/.145);
  intro.classList.toggle('dark',p>.145);
  scenes.forEach((scene,i)=>{
    const a=p-[.20,.46,.77][i];
    const chapter=[1-ease((p-.35)/.13),ease((p-.35)/.13)*(1-ease((p-.66)/.14)),ease((p-.66)/.14)];
    scene.style.opacity=chapter[i];

    const caption=captions[i];
    caption.style.transform='translateY('+(35-72*clamp((a+.05)/.36))+'px)';
    caption.style.opacity=ease((a+.03)/.1)*(i===2?1:1-ease((a-.125)/.075));
    chapters[i].setAttribute('aria-pressed',i===(p<.45?0:p<.76?1:2));
    chapters[i].style.setProperty('--progress',clamp((p-[0,.45,.76][i])/[.45,.31,.24][i]));
  });
}
function update(){if(!frame && (scrollY<=span || lastScene!==1 || Math.abs(bank)>.15))frame=requestAnimationFrame(render)}
function measure(){
  span=Math.max(0,$('.journey').offsetHeight-intro.offsetHeight);
  viewportW=intro.clientWidth;
  viewportH=intro.clientHeight;
  measureRoute();
  portraitSize=$('.portrait').offsetWidth;
  lastScene=-1;
  y=Math.min(scrollY,span);
  if(!span){
    for(const el of document.querySelectorAll('.garden,.portrait,.orbit,.bloom,.flight'))el.removeAttribute('style');
    [intro,film,$('header'),$('main'),...film.querySelectorAll('figure,img,figcaption')].forEach(e=>{e.removeAttribute('style');e.inert=false});
    intro.classList.remove('dark');
  }
  update();
}
chapters.forEach((btn,i)=>btn.onclick=()=>scrollTo({top:span*[.276,.565,.97][i]}));
$('.skip').onclick=()=>$('#course').scrollIntoView();
$('#watch').onclick=()=>{
  $('#course').scrollIntoView();
  const btn=$('#course .cover');
  if(btn)btn.click();else $('#course video').play().catch(()=>{});
};
addEventListener('scroll',update,{passive:true});
// Ignore mobile browser chrome changes that leave the sticky scene untouched.
new ResizeObserver(measure).observe(intro);
new IntersectionObserver(([entry])=>{
  intro.classList.toggle('outside',!entry.isIntersecting);
}).observe(intro);
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',measure);
measure();
function step(second){
  $('#choose').hidden=second;
  $('#contact').hidden=!second;
  (second?$('#first'):$('#next')).focus();
}
$('#next').onclick=()=>step(true);
$('#back').onclick=()=>step(false);
$('#request').onsubmit=event=>{
  event.preventDefault();
  if($('#contact').hidden)return step(true);
  const first=$('#first').value.trim();
  const phone=$('#phone').value.replace(/[۰-۹٠-٩]/g,n=>n.charCodeAt(0)%16);
  const topic=$('#choose input:checked').value;
  const message='سلام، '+(first?first+' هستم. ':'')+'برای '+topic+' راهنمایی می‌خواهم. '+(phone?'شماره تماس من '+phone:'لطفاً در واتساپ پاسخ بدهید.');
  location.assign('https://wa.me/989197478690?text='+encodeURIComponent(message));
};
const players=[...document.querySelectorAll('audio,video')];
players.forEach(player=>{
  player.addEventListener('play',()=>players.forEach(other=>{if(other!==player)other.pause()}));
  function unavailable(){
    if(player.parentElement.querySelector('.fallback'))return;
    const link=document.createElement('a');
    link.className='fallback';
    link.href='https://moshaver-mamaei.com/landing-varzesh/';
    link.textContent='پخش از سایت اصلی ↗';
    player.after(link);
  }
  player.addEventListener('error',unavailable);
  if(player.error)unavailable();
});

document.querySelectorAll('video').forEach((video,index)=>{
  const cover=document.createElement('button');
  cover.className='cover';
  cover.style.backgroundImage='linear-gradient(0deg,#1b082ee0,transparent 70%),url('+['mother','birth','cuddle'][index]+'.webp)';
  cover.setAttribute('aria-label','پخش '+video.getAttribute('aria-label'));
  cover.innerHTML='<b><svg viewBox="0 0 24 24"><path fill="currentColor" d="M6 4L19 12L6 20Z"/></svg></b>'+['معرفی دوره  ·  ۲:۱۸','تجربه اول  ·  ۳:۳۹','تجربه دوم  ·  ۲:۵۳'][index];
  video.before(cover);
  video.hidden=true;
  cover.onclick=()=>{
    cover.remove();
    video.hidden=false;
    video.focus();
    video.play().catch(()=>{ /* Native controls remain available. */ });
  };
});

const quotes=[
  ['سمانه','با این که زایمان اولم بود زود زایمان کردم'],
  ['مریم','قبل از شروع ورزش ها بلند شدن نشستن برام سخت بود و درد های لگنی خیلی اذیتم می کرد وقتی ورزشها رو با شما شروع کردم این دردها کم شد و از بین رفت.'],
  ['سارا','با پشتیبانی ایشون من کاملا خیالم راحت بود و نگرانی نداشتم']
];
let selected=0;
function changeQuote(delta){
  selected=(selected+delta+quotes.length)%quotes.length;
  const [author,words]=quotes[selected];
  $('blockquote').innerHTML='«'+words+'»<cite>'+author+'　·　'+fa(selected+1)+' از '+fa(quotes.length)+'</cite>';
}
$('.quotes button').onclick=()=>changeQuote(-1);
$('.quotes button:last-child').onclick=()=>changeQuote(1);
changeQuote(0);

// Petals are independent of the portrait and move at different depths.
for(const flower of document.querySelectorAll('.bloom')){
  for(let i=0;i<10;i++){
    const petal=document.createElement('div');
    petal.style.setProperty('--spin',i*36+'deg');
    flower.append(petal);
  }
}
for(const wing of document.querySelectorAll('.wing')){
  wing.innerHTML='<svg viewBox="0 0 80 100"><path d="M3 58C14 28 52 2 73 4Q84 41 49 58C76 93 29 112 4 68Z"/><path d="M5 60Q38 28 69 10M6 59Q46 44 74 25M7 62L49 58M7 64Q40 68 49 86M7 64Q25 75 31 93" fill="none" stroke="#fff" opacity=".7"/><g fill="ivory" stroke="none"><circle cx="65" cy="16" r="4"/><circle cx="68" cy="28" r="2.5"/><circle cx="61" cy="41" r="3"/><circle cx="44" cy="81" r="4"/><circle cx="34" cy="86" r="2"/></g></svg>';
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
intro.addEventListener('pointermove',e=>{
  if(reduced.matches||lastScene>.84||e.pointerType!=='mouse')return;
  $('.butterfly').style.translate=((e.clientX/innerWidth-.5)*28)+'px '+((e.clientY/innerHeight-.5)*22)+'px';
});
const entrance=new IntersectionObserver(items=>{
  for(const item of items)if(item.isIntersecting){
    item.target.classList.add('arrived');
    entrance.unobserve(item.target);
  }
},{rootMargin:'0px 0px -4% 0px'});
document.querySelectorAll('section.wrap').forEach(section=>entrance.observe(section));
const bands=document.querySelectorAll('.curriculum,.leadBand');
function drift(){
  if(reduced.matches)return;
  for(const band of bands){
    const rect=band.getBoundingClientRect();
    if(rect.bottom>0&&rect.top<innerHeight)band.style.setProperty('--depth',(rect.top*.18)+'px');
  }
}
addEventListener('scroll',drift,{passive:true});

// Native scrolling always takes precedence over playback.
const movie=$('#movie');
let playFrame=0;
function stopMovie(){
  cancelAnimationFrame(playFrame);
  playFrame=0;
  movie.textContent=lastScene>.97?'پخش دوباره':'پخش داستان';
  movie.setAttribute('aria-pressed','false');
}
movie.onclick=()=>{
  if(playFrame)return stopMovie();
  const initial=lastScene>.97?0:Math.max(0,lastScene);
  if(initial===0){scrollTo({top:0,behavior:"instant"});measure()}
  const start=performance.now();
  movie.textContent='توقف پخش';
  movie.setAttribute('aria-pressed','true');
  function tick(time){
    const progress=clamp(initial+(time-start)/23000);
    scrollTo({top:progress*span,behavior:'instant'});
    if(progress<1)playFrame=requestAnimationFrame(tick);
    else stopMovie();
  }
  playFrame=requestAnimationFrame(tick);
};
for(const event of ['wheel','touchmove','keydown','pointerdown']){
  addEventListener(event,e=>{if(playFrame&&(event==='wheel'||event==='touchmove'||!movie.contains(e.target)))stopMovie()},{passive:true});
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMovie()});
