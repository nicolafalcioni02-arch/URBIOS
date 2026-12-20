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
// "Apri la mia app" da computer: schermo blu col logo al centro, poi si apre l'app (che riparte dallo stesso schermo)
if(matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches){
  addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a[href$="paziente/patient.html"]');
    if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.button)return;
    e.preventDefault();
    var t=document.body.appendChild(document.createElement('div'));t.className='tenda';
    t.style.cssText='position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:radial-gradient(120% 80% at 70% 10%, #3A2F7A 0%, #241552 45%, #160C33 100%)';
    t.innerHTML="<svg width='112' height='112' viewBox='304.2 290.6 647.1 647.1' fill='#D8FD38' aria-hidden='true'><path d='M945.28,614.13 A317.54,317.54 0 1,0 940.29,670.16 A92.62,92.62 0 1,0 757.31,641.74 A211.69,211.69 0 0,1 378.07,741.14 A145.54,145.54 0 0,1 403.97,539.87 L534.29,436.27 A277.85,277.85 0 0,1 783.13,386.57 A105.85,105.85 0 0,1 859.53,478.14 A52.92,52.92 0 0,0 887.94,520.05 A105.85,105.85 0 0,1 945.28,614.13 Z'/></svg>";
    t.firstChild.animate([{opacity:0,transform:'scale(.82) rotate(-30deg)'},{opacity:1,transform:'none'}],{duration:520,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both'});
    t.animate([{opacity:0},{opacity:1}],{duration:220,fill:'both'});
    setTimeout(function(){location.href=a.href},750);
  });
  // tornando indietro lo schermo non deve restare
  addEventListener('pageshow',function(){[].forEach.call(document.querySelectorAll('.tenda'),function(n){n.remove()})});
}
