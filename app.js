const $ = s => document.querySelector(s);
const nav = $('nav');
function toggleMenu(open){
  nav.classList.toggle('open',open);
  $('#menu').setAttribute('aria-expanded',open);
}
$('#menu').onclick=()=>toggleMenu(!nav.classList.contains('open'));
nav.onclick=()=>toggleMenu(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggleMenu(false)});
const plans=[
 ['شروع آرام','شناخت تغییرات بدن و تنظیم زمان فعالیت‌های سبک با توجه به خستگی و حالت تهوع.'],
 ['تعادل و قدرت','آشنایی با حرکات حمایتی، وضعیت مناسب بدن و راه‌های کم کردن فشار روی کمر.'],
 ['آمادگی برای زایمان','تمرکز بر تنفس، استراحت بین حرکت‌ها و یافتن وضعیت‌های راحت با راهنمایی ماما.']
];
const tabs=document.querySelectorAll('.tabs button');
tabs.forEach((button,i)=>button.onclick=()=>{
  tabs.forEach(t=>t.setAttribute('aria-pressed',t===button));
  $('#title').textContent=plans[i][0];
  $('#info').textContent=plans[i][1];
});
tabs[0].click();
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

// Keep native scrolling. Interpolate only the visual layers.
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const art=$('.art'), photo=$('.photo'), hero=$('.intro'), story=$('#story');
const cards=[...document.querySelectorAll('article')];
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
let frame=0, y=scrollY, geometry;
function measure(){
  const box=art.getBoundingClientRect();
  geometry={left:box.left,top:box.top-hero.getBoundingClientRect().top,
    w:box.width,h:box.height,W:hero.clientWidth,H:hero.clientHeight,
    span:$('.journey').offsetHeight-hero.offsetHeight,
    start:$('#benefits').offsetTop,duration:$('#benefits').offsetHeight-story.offsetHeight,
    step:cards[0].offsetWidth+innerWidth*.05};
  y=scrollY;
  requestFrame();
}
function layer(el,transform,opacity=1){
  el.style.transform=transform;
  el.style.opacity=clamp(opacity);
}
function render(){
  frame=0;
  if(reduce.matches)return;
  y+=(scrollY-y)*.19;
  if(Math.abs(scrollY-y)<.25)y=scrollY;
  else requestFrame();
  const {left,top,w,h,W,H,span,start,duration,step}=geometry;
  $('.meter').style.transform='scaleX('+clamp(y/(document.documentElement.scrollHeight-innerHeight))+')';
  if(span>0){
    const progress=clamp(y/span), p=clamp(progress*3.2), zoom=ease(p/.71), fade=1-ease(p/.34);
    layer($('.copy'),'translate3d(0,'+(-p*H*.9)+'px,0)',fade);
    layer($('header'),'translateY('+(-p*450)+'px)',fade);
    $('header').inert=$('.copy').inert=p>.32;
    $('.down').style.opacity=fade;
    $('.down').inert=p>.32;
    layer($('.badge'),'translateY('+(-p*H)+'px)',fade);
    layer($('.spark'),'translateY('+(p*H*.5)+'px) rotate('+p*350+'deg)',fade);
    layer($('.tiny'),'translateX('+(-p*W*.4)+'px)',fade);
    art.style.setProperty('--edge',fade);
    art.style.setProperty('--turn',p*100+'deg');
    photo.style.width=w+(W-w)*zoom+'px';
    photo.style.height=h+(H-h)*zoom+'px';
    photo.style.transform='translate3d('+(-left*zoom)+'px,'+(-top*zoom)+'px,0)';
    photo.style.borderRadius=[52,48,31,32,55,55,27,36].map(n=>n*(1-zoom)+'%').join(' ').replace(/^(\S+ \S+ \S+ \S+) /,'$1 / ');
    photo.style.setProperty('--veil',ease((p-.28)/.52));
    layer($('.photo img'),'scale('+(1+.19*p)+') translateY('+clamp((y-span)/H)*6+'%)');
    const film=$('.film');
    film.style.opacity=ease((progress-.18)/.105);
    film.querySelectorAll('figure').forEach((scene,i)=>{
      const offset=progress-[.27,.53,.83][i];
      const opacity=i===0?1:ease((offset+.09)/.105);
      scene.style.opacity=opacity;
      const phase=clamp((offset+.09)/.38);
      if(i)layer(scene.querySelector('img'),'scale('+(1.09-.08*phase)+')');
      layer(scene.querySelector('figcaption'),'translateY('+(30-75*phase)+'px)',ease((offset+.035)/.09)*(i===2?1:1-ease((offset-.12)/.08)));
    });
    $('.reel span').style.transform='scaleX('+clamp((progress-.2)/.8)+')';
    const pos=2*clamp((y-start)/duration);
    const enter=ease((y-start+H)/H);
    layer($('.grid'),'translate3d('+pos*step+'px,'+(1-enter)*120+'px,0)');
    cards.forEach((card,i)=>{
      const delta=pos-i;
      layer(card,'rotateY('+delta*22+'deg) scale('+(1-.18*clamp(Math.abs(delta)))+')',1-.6*Math.abs(delta));
    });
  }
  const t=clamp((y+innerHeight-$('.tint').offsetTop)/(innerHeight+$('.tint').offsetHeight));
  layer($('.halo'),'translate(-50%,-50%) rotate('+t*190+'deg) scale('+(.55+t)+')');
  layer($('#plans'),'translateY('+(1-ease(t*2.3))*90+'px)');
  document.querySelectorAll('details').forEach(el=>{
    const f=ease((y+innerHeight-el.offsetTop)/140);
    layer(el,'translateX('+(1-f)*55+'px)',.2+.8*f);
  });
}
function requestFrame(){if(!frame)frame=requestAnimationFrame(render)}
addEventListener('scroll',requestFrame,{passive:true});
addEventListener('resize',measure);
reduce.addEventListener('change',()=>location.reload());
document.fonts.ready.then(measure);
measure();

const requestForm=$('#request');
requestForm.onsubmit=event=>{
  event.preventDefault();
  const first=requestForm.querySelector('input').value.trim();
  const topic=requestForm.querySelector('select').value;
  const message='سلام، '+(first?first+' هستم. ':'')+'برای '+topic+' راهنمایی می‌خواهم. لطفاً در واتساپ با من در تماس باشید.';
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
  cover.style.backgroundImage='linear-gradient(0deg,#1b082ee0,transparent 70%),url('+['hero','labor','embrace'][index]+'.webp)';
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
