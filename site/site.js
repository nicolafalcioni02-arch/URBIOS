// menù del computer: la voce grande su cui ti fermi mostra le sue piccole. La breve attesa lascia andare in diagonale verso destra
[].forEach.call(document.querySelectorAll('.cala .pag>ul>li'),function(li){var t;
function su(){[].forEach.call(li.parentNode.children,function(x){x.classList.toggle('attiva',x===li)});li.parentNode.children[0].classList.toggle('base',!li.querySelector('ul'))}
li.addEventListener('pointerenter',function(){t=setTimeout(su,110)});li.addEventListener('pointerleave',function(){clearTimeout(t)});li.addEventListener('focusin',su)});
addEventListener('keydown',function(e){if(e.key==='Escape'&&document.activeElement.closest('.voce'))document.activeElement.blur()});
// un collegamento a una domanda la apre
(function(){function apri(){var d=location.hash&&document.getElementById(location.hash.slice(1));if(d&&d.tagName==='DETAILS')d.open=true}
addEventListener('hashchange',apri);apri()})();
// il menù del telefono si chiude toccando una voce o con Esc
(function(){var m=document.querySelector('.menu');if(!m)return;
m.addEventListener('click',function(e){if(e.target.closest('a'))m.open=false});
m.addEventListener('toggle',function(){document.body.style.overflow=m.open?'hidden':''});
addEventListener('keydown',function(e){if(e.key==='Escape')m.open=false})})();
// "Apri la mia app" da computer: schermo bianco col logo al centro, poi si apre l'app (che riparte dallo stesso schermo)
if(matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches){
  addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a[href$="paziente/patient.html"]');
    if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.button)return;
    e.preventDefault();
    var t=document.body.appendChild(document.createElement('div'));t.className='tenda';
    t.style.cssText='position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:#fff';
    t.innerHTML="<svg width='112' height='112' viewBox='304.2 290.6 647.1 647.1' fill='#0B0C0E' aria-hidden='true'><path d='M945.28,614.13 A317.54,317.54 0 1,0 940.29,670.16 A92.62,92.62 0 1,0 757.31,641.74 A211.69,211.69 0 0,1 378.07,741.14 A145.54,145.54 0 0,1 403.97,539.87 L534.29,436.27 A277.85,277.85 0 0,1 783.13,386.57 A105.85,105.85 0 0,1 859.53,478.14 A52.92,52.92 0 0,0 887.94,520.05 A105.85,105.85 0 0,1 945.28,614.13 Z'/></svg>";
    t.firstChild.animate([{opacity:0,transform:'scale(.82) rotate(-30deg)'},{opacity:1,transform:'none'}],{duration:520,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both'});
    t.animate([{opacity:0},{opacity:1}],{duration:220,fill:'both'});
    setTimeout(function(){location.href=a.href},750);
  });
  // tornando indietro lo schermo non deve restare
  addEventListener('pageshow',function(){[].forEach.call(document.querySelectorAll('.tenda'),function(n){n.remove()})});
}
// la fila delle foto si trascina anche col mouse: al rilascio va alla foto più vicina, nel verso del gesto
[].forEach.call(document.querySelectorAll('.fila'),function(f){
  var x0=null,s0=0,mosso=false,t;
  f.addEventListener('dragstart',function(e){e.preventDefault()});
  f.addEventListener('pointerdown',function(e){mosso=false;if(e.pointerType!=='mouse'||e.button)return;clearTimeout(t);x0=e.clientX;s0=f.scrollLeft});
  addEventListener('pointermove',function(e){if(x0===null)return;var d=e.clientX-x0;
    if(!mosso&&Math.abs(d)<6)return;
    mosso=true;f.style.scrollSnapType='none';f.style.cursor='grabbing';f.scrollLeft=s0-d});
  function lascia(e){if(x0===null)return;var d=e.clientX-x0;x0=null;f.style.cursor='';if(!mosso)return;
    var c=f.children,passo=c.length>1?c[1].offsetLeft-c[0].offsetLeft:1,p=f.scrollLeft/passo,n=Math.abs(d)<40?Math.round(p):d<0?Math.ceil(p):Math.floor(p);
    f.scrollTo({left:n*passo,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
    t=setTimeout(function(){f.style.scrollSnapType=''},700)}
  addEventListener('pointerup',lascia);addEventListener('pointercancel',lascia);
  f.addEventListener('click',function(e){if(mosso){e.preventDefault();mosso=false}},true);
});
// gli iPhone con `data-app` non sono foto: ci gira l'app vera (paziente/demo.html, dati finti) aperta su quella schermata.
// Ne vive una sola, quella che si sta guardando; la figura sotto si vede solo mentre l'app si apre, o se non parte
(function(){var tel=[].slice.call(document.querySelectorAll('[data-app]'));if(!tel.length||!window.IntersectionObserver)return;
var viva=null,attesa,quanto=new Map();
function spegni(){if(!viva)return;viva.f.remove();viva.el.classList.remove('viva','in-mano');clearTimeout(viva.t);viva=null}
function accendi(el){if(viva&&viva.el===el)return;spegni();var f=document.createElement('iframe');
f.src='paziente/demo.html?tocca='+encodeURIComponent(el.dataset.app);f.title=el.dataset.nome;f.allow='clipboard-write; screen-wake-lock';f.tabIndex=-1;
el.style.setProperty('--scala',el.clientWidth/402);el.appendChild(f);viva={el:el,f:f,t:setTimeout(function(){if(!el.classList.contains('viva'))spegni()},15000)}}
addEventListener('message',function(e){if(viva&&e.source===viva.f.contentWindow&&e.data==='urbios-pronta')viva.el.classList.add('viva')});
addEventListener('resize',function(){if(viva)viva.el.style.setProperty('--scala',viva.el.clientWidth/402)});
function scegli(){var m=null;quanto.forEach(function(v,el){if(v>.6&&(!m||v>quanto.get(m)))m=el});if(m)accendi(m);else if(viva&&!quanto.get(viva.el))spegni()}
var o=new IntersectionObserver(function(l){l.forEach(function(x){quanto.set(x.target,x.intersectionRatio)});clearTimeout(attesa);attesa=setTimeout(scegli,280)},{threshold:[0,.3,.6,.8,1]});
tel.forEach(function(el){o.observe(el);
// finché non la si prende in mano la pagina scorre sopra all'app: col mouse basta muoversi dentro, col dito un tocco
el.addEventListener('pointermove',function(e){if(e.pointerType==='mouse'&&(e.movementX||e.movementY))el.classList.add('in-mano')});
el.addEventListener('click',function(){el.classList.add('in-mano')});
el.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse')el.classList.remove('in-mano')})});
document.addEventListener('visibilitychange',function(){if(document.hidden)spegni();else scegli()})})();
// le isole in 3D si scaricano solo quando ci si arriva
(function(){var el=document.querySelector('[data-isole]');if(!el||!window.IntersectionObserver)return;
var o=new IntersectionObserver(function(l){if(!l[0].isIntersecting)return;o.disconnect();var s=document.createElement('script');s.src='isole.js';document.body.appendChild(s)},{rootMargin:'400px'});o.observe(el)})();
// la barra prende il colore della sezione che ha sotto
(function(){var t=document.querySelector('.testa'),l=document.querySelectorAll('.buio');if(!t||!l.length||!window.IntersectionObserver)return;var n=new Set();
var o=new IntersectionObserver(function(v){v.forEach(function(x){n[x.isIntersecting?'add':'delete'](x.target)});t.classList.toggle('notte',n.size>0)},{rootMargin:'-20px 0px -95% 0px'});l.forEach(function(x){o.observe(x)})})();
