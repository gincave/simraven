(function(){
var b=document.body,sym=b.getAttribute("data-sym");if(!sym)return;
var P=document.getElementById("pc-price"),C=document.getElementById("pc-chg"),S=document.getElementById("pc-spark"),N=document.getElementById("pc-note");
function money(v){var dp=v<1?4:v<10?3:2;return "$"+v.toLocaleString("en-US",{minimumFractionDigits:dp,maximumFractionDigits:dp});}
fetch("/api/quote?symbols="+encodeURIComponent(sym)).then(function(r){return r.ok?r.json():null;}).then(function(j){
var q=j&&j[sym];if(!q){if(N)N.textContent="Live price unavailable right now - prices load inside the app.";return;}
var ch=q.prev?(q.price/q.prev-1)*100:0;
if(P)P.textContent=money(q.price);
if(C){C.textContent=(ch>=0?"+":"")+ch.toFixed(2)+"%";C.className="pc-chg "+(ch>=0?"up":"down");}
if(N)N.textContent=q.kind==="crypto"?"Live, 24/7 via Coinbase. For practice only.":"Real market data, delayed ~15 min. For practice only.";
}).catch(function(){});
fetch("/api/history?symbol="+encodeURIComponent(sym)+"&range=1y").then(function(r){return r.ok?r.json():null;}).then(function(j){
if(!j||!j.c||j.c.length<2||!S)return;var c=j.c,n=c.length,lo=Infinity,hi=-Infinity;
for(var i=0;i<n;i++){if(c[i]<lo)lo=c[i];if(c[i]>hi)hi=c[i];}
var W=600,H=120,d="";for(i=0;i<n;i++){var x=i/(n-1)*W,y=H-(c[i]-lo)/((hi-lo)||1)*H;d+=(i?"L":"M")+x.toFixed(1)+" "+y.toFixed(1);}
var up=c[n-1]>=c[0],col=up?"#20C997":"#EF5350";
S.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" aria-hidden="true"><path d="'+d+'" fill="none" stroke="'+col+'" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>';
}).catch(function(){});
})();
