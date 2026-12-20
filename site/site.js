(function(){
var calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
var shows=[].slice.call(document.querySelectorAll('.show'));
function frame(){
  if(!calm)shows.forEach(function(el){var r=el.getBoundingClientRect();if(!r.height)return;
    el.style.setProperty('--p',Math.min(1,Math.max(0,(innerHeight-r.top)/(innerHeight*.75))));
  });
}
addEventListener('click',function(){requestAnimationFrame(frame)});
var bar=document.body.appendChild(document.createElement('i'));bar.className='progress';
function grow(){bar.style.transform='scaleX('+scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)+')'}
addEventListener('scroll',grow,{passive:true});grow();
[].forEach.call(document.querySelectorAll('.box,.tile'),function(n){n.addEventListener('pointermove',function(e){var r=n.getBoundingClientRect();n.style.setProperty('--x',e.clientX-r.left+'px');n.style.setProperty('--y',e.clientY-r.top+'px')})});
var fan=document.querySelector('.fan'),styles=[].slice.call(document.querySelectorAll('[data-style]'));
styles.forEach(function(b){b.onclick=function(){styles.forEach(function(x){x.setAttribute('aria-pressed',x===b)});fan.classList.add('swap');setTimeout(function(){fan.children[0].src='img/layout-'+b.dataset.style+'.jpg';fan.children[1].src='img/report-'+b.dataset.style+'.jpg';fan.classList.remove('swap')},180)}});
var nums=document.querySelectorAll('.facts b');
if(!calm&&'IntersectionObserver'in window){var io=new IntersectionObserver(function(es){es.forEach(function(x){if(!x.isIntersecting)return;io.unobserve(x.target);var end=+x.target.textContent,t0;if(!end)return;requestAnimationFrame(function step(t){t0=t0||t;var k=Math.min(1,(t-t0)/900);x.target.textContent=Math.round(end*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(step)})})},{threshold:.8});[].forEach.call(nums,function(n){io.observe(n)})}
if(!calm)[].forEach.call(document.querySelectorAll('.stage3d'),function(st){st.addEventListener('pointermove',function(e){var r=st.getBoundingClientRect();st.style.setProperty('--mx',((e.clientX-r.left)/r.width-.5).toFixed(3));st.style.setProperty('--my',((e.clientY-r.top)/r.height-.5).toFixed(3))});st.addEventListener('pointerleave',function(){st.style.setProperty('--mx',0);st.style.setProperty('--my',0)})});
var wait;addEventListener('scroll',function(){if(!wait)wait=requestAnimationFrame(function(){wait=0;frame()})},{passive:true});frame();
})();
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('motion');
// "Apri la mia app" da computer: un cerchio verde fluo si allarga dal tasto, poi si apre l'app
if(matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches){
  addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a[href$="paziente/patient.html"]');
    if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.button)return;
    e.preventDefault();
    var r=a.getBoundingClientRect(),x=(e.clientX||r.left+r.width/2)+'px',y=(e.clientY||r.top+r.height/2)+'px';
    var t=document.body.appendChild(document.createElement('div'));t.className='tenda';
    t.style.cssText='position:fixed;inset:0;z-index:9999;background:#D8FD38';
    var vai=function(){location.href=a.href};
    t.animate([{clipPath:'circle(0px at '+x+' '+y+')'},{clipPath:'circle(150% at '+x+' '+y+')'}],{duration:480,easing:'cubic-bezier(.7,0,.2,1)',fill:'forwards'}).onfinish=vai;
  });
  // tornando indietro la tendina non deve restare
  addEventListener('pageshow',function(){[].forEach.call(document.querySelectorAll('.tenda'),function(n){n.remove()})});
}
