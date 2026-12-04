(function(){
var el=document.getElementById("pchart");if(!el)return;
var D=JSON.parse(document.getElementById("pdata").textContent);
var W=1000,H=380,PT=26,PB=26,n=D.series.length;
function X(i){return i/(n-1)*W;}
function Y(v){return PT+(1-v)*(H-PT-PB);}
var d="";for(var i=0;i<n;i++){d+=(i?"L":"M")+X(i).toFixed(1)+" "+Y(D.series[i]).toFixed(1);}
var col=D.bias==="Bearish"?"#EF5350":D.bias==="Bullish"?"#20C997":"#F5B942";
function hline(y,c,label){return '<line x1="0" y1="'+y+'" x2="'+W+'" y2="'+y+'" stroke="'+c+'" stroke-width="1.5" stroke-dasharray="5 5" opacity=".85"/>'+
 '<rect x="'+(W-128)+'" y="'+(y-16)+'" width="120" height="20" rx="5" fill="'+c+'"/>'+
 '<text x="'+(W-68)+'" y="'+(y-2)+'" fill="#0f0c02" font-size="12.5" font-weight="700" font-family="var(--head)" text-anchor="middle">'+label+'</text>';}
var over="";
if(D.target!=null&&D.entry!=null){var yt=Y(D.target),ye=Y(D.entry);over+='<rect x="0" y="'+Math.min(yt,ye)+'" width="'+W+'" height="'+Math.abs(ye-yt)+'" fill="'+ (D.bias==="Bearish"?"#EF5350":"#20C997") +'" opacity=".07"/>';}
if(D.breakoutX!=null){var bx=D.breakoutX*W;over+='<line x1="'+bx+'" y1="0" x2="'+bx+'" y2="'+H+'" stroke="#A5A8B0" stroke-width="1.3" stroke-dasharray="3 4" opacity=".6"/>'+
 '<text x="'+(bx+6)+'" y="18" fill="#A5A8B0" font-size="12" font-family="var(--head)">Breakout</text>';}
if(D.entry!=null)over+=hline(Y(D.entry),"#F5B942","Entry");
if(D.stop!=null)over+=hline(Y(D.stop),"#EF5350","Stop");
if(D.target!=null)over+=hline(Y(D.target),"#20C997","Target");
el.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Idealised chart of the pattern">'+
 '<defs><linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+col+'" stop-opacity=".16"/><stop offset="1" stop-color="'+col+'" stop-opacity="0"/></linearGradient></defs>'+
 '<path d="'+d+'L'+W+' '+H+'L0 '+H+'Z" fill="url(#pg)"/>'+
 '<g id="pover" style="opacity:0;transition:opacity .25s">'+over+'</g>'+
 '<path id="pline" d="'+d+'" fill="none" stroke="'+col+'" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></svg>';
var line=document.getElementById("pline");
if(line&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches){try{var L=line.getTotalLength();line.style.strokeDasharray=L;line.style.strokeDashoffset=L;line.getBoundingClientRect();line.style.transition="stroke-dashoffset 1.1s ease";line.style.strokeDashoffset=0;}catch(e){}}
var btn=document.getElementById("reveal"),ov=document.getElementById("pover"),on=false;
if(btn)btn.addEventListener("click",function(){on=!on;ov.style.opacity=on?1:0;btn.textContent=on?"Hide the setup":"Reveal the setup";btn.classList.toggle("off",on);document.getElementById("legend").style.display=on?"":"none";});
})();
