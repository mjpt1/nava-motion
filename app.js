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
const intro=$('.intro'),film=$('.film'), chapters=[...document.querySelectorAll('[data-ch]')];
const scenes=[...film.querySelectorAll('figure')];
let frame=0,span=0,y=scrollY;
function render(){
  frame=0;
  if(!span)return;
  y+=(scrollY-y)*.21;
  if(Math.abs(scrollY-y)>.3)update();else y=scrollY;
  const p=clamp(y/span),out=ease(p/.16);
  $('.panorama').style.transform='scale('+(1+.15*ease(p/.42))+')';
  $('main').style.transform='translateY('+(-110*out)+'px)';
  $('main').style.opacity=1-out;
  $('header').style.transform='translateY('+(-130*out)+'%)';
  $('header').inert=$('main').inert=out>.85;
  film.style.opacity=ease((p-.08)/.13);
  intro.classList.toggle('dark',p>.145);
  scenes.forEach((scene,i)=>{
    const a=p-[.16,.46,.77][i];
    scene.style.opacity=i?ease((a+.08)/.13):1;
    if(i)scene.querySelector('img').style.transform='scale('+(1.08-.08*clamp((a+.08)/.36))+')';
    const caption=scene.querySelector('figcaption');
    caption.style.transform='translateY('+(35-72*clamp((a+.05)/.36))+'px)';
    caption.style.opacity=ease((a+.03)/.1)*(i===2?1:1-ease((a-.15)/.09));
    chapters[i].setAttribute('aria-pressed',i===(p<.45?0:p<.76?1:2));
    chapters[i].style.setProperty('--progress',clamp((p-[0,.45,.76][i])/[.45,.31,.24][i]));
  });
}
function update(){if(!frame)frame=requestAnimationFrame(render)}
function measure(){
  span=Math.max(0,$('.journey').offsetHeight-intro.offsetHeight);
  y=scrollY;
  if(!span){
    [intro,film,$('header'),$('main'),$('.panorama'),...film.querySelectorAll('figure,img,figcaption')].forEach(e=>{e.removeAttribute('style');e.inert=false});
    intro.classList.remove('dark');
  }
  update();
}
chapters.forEach((btn,i)=>btn.onclick=()=>scrollTo({top:span*[.27,.57,.92][i]}));
$('.skip').onclick=()=>$('#course').scrollIntoView();
$('#watch').onclick=()=>{
  $('#course').scrollIntoView();
  const btn=$('#course .cover');
  if(btn)btn.click();else $('#course video').play().catch(()=>{});
};
addEventListener('scroll',update,{passive:true});
addEventListener('resize',measure);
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
