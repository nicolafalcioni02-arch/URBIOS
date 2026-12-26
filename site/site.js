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
