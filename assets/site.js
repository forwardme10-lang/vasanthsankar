(function(){
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Topographic contours behind the hero (value noise + marching squares) ---------- */
  var cv = document.getElementById('contours');
  if (cv){
    var hero = cv.parentElement, ctx = cv.getContext('2d');
    var W=0,H=0,dpr=1,cell=14,t=0,raf=0;
    var hash=function(x,y){var n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);};
    var smooth=function(a){return a*a*(3-2*a);};
    var noise=function(x,y){var xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi;var a=hash(xi,yi),b=hash(xi+1,yi),c=hash(xi,yi+1),d=hash(xi+1,yi+1);var u=smooth(xf),v=smooth(yf);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;};
    var field=function(x,y,z){return noise(x*0.9+z,y*0.9)*0.6+noise(x*2.1-z*0.5,y*2.1+z*0.3)*0.3+noise(x*4.3,y*4.3-z)*0.1;};
    var lerp=function(p1,p2,v1,v2,iso){var k=(iso-v1)/(v2-v1||1e-6);return [p1[0]+(p2[0]-p1[0])*k,p1[1]+(p2[1]-p1[1])*k];};
    var draw=function(){
      ctx.clearRect(0,0,W,H);
      ctx.strokeStyle=getComputedStyle(document.documentElement).getPropertyValue('--contour').trim()||'rgba(0,0,0,.15)';
      ctx.lineWidth=1;
      var cols=Math.ceil(W/cell)+1,rows=Math.ceil(H/cell)+1,sc=0.0022,g=new Float32Array(cols*rows),i,j;
      for(j=0;j<rows;j++)for(i=0;i<cols;i++)g[j*cols+i]=field(i*cell*sc*1.6,j*cell*sc*1.6,t);
      ctx.beginPath();
      for(var L=1;L<=9;L++){
        var iso=L/10;
        for(j=0;j<rows-1;j++)for(i=0;i<cols-1;i++){
          var v0=g[j*cols+i],v1=g[j*cols+i+1],v2=g[(j+1)*cols+i+1],v3=g[(j+1)*cols+i];
          var idx=(v0>iso?8:0)|(v1>iso?4:0)|(v2>iso?2:0)|(v3>iso?1:0);
          if(idx===0||idx===15)continue;
          var x=i*cell,y=j*cell,p0=[x,y],p1=[x+cell,y],p2=[x+cell,y+cell],p3=[x,y+cell];
          var top=lerp(p0,p1,v0,v1,iso),right=lerp(p1,p2,v1,v2,iso),bottom=lerp(p3,p2,v3,v2,iso),left=lerp(p0,p3,v0,v3,iso),segs;
          switch(idx){case 1:case 14:segs=[[left,bottom]];break;case 2:case 13:segs=[[bottom,right]];break;case 3:case 12:segs=[[left,right]];break;case 4:case 11:segs=[[top,right]];break;case 5:segs=[[top,left],[bottom,right]];break;case 6:case 9:segs=[[top,bottom]];break;case 7:case 8:segs=[[top,left]];break;case 10:segs=[[top,right],[left,bottom]];break;}
          for(var s=0;s<segs.length;s++){ctx.moveTo(segs[s][0][0],segs[s][0][1]);ctx.lineTo(segs[s][1][0],segs[s][1][1]);}
        }
      }
      ctx.stroke();
      var bg=getComputedStyle(document.body).backgroundColor;
      var a=function(al){return bg.replace(/rgba?\(([^)]+)\)/,function(m,inner){return 'rgba('+inner.split(',').slice(0,3).join(',')+','+al+')';});};
      var grad=ctx.createLinearGradient(0,0,W,0);
      grad.addColorStop(0,bg);grad.addColorStop(0.55,a(0.35));grad.addColorStop(1,a(0));
      ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
    };
    var resize=function(){dpr=Math.min(window.devicePixelRatio||1,2);W=hero.clientWidth;H=hero.clientHeight;cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px';ctx.setTransform(dpr,0,0,dpr,0,0);draw();};
    var tick=function(){t+=0.0025;draw();raf=requestAnimationFrame(tick);};
    resize();
    window.addEventListener('resize',function(){cancelAnimationFrame(raf);resize();if(!reduce)raf=requestAnimationFrame(tick);});
    if(!reduce)raf=requestAnimationFrame(tick);
    var mq=window.matchMedia('(prefers-color-scheme: dark)');if(mq.addEventListener)mq.addEventListener('change',draw);
    new MutationObserver(draw).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
    document.addEventListener('visibilitychange',function(){if(document.hidden)cancelAnimationFrame(raf);else if(!reduce)raf=requestAnimationFrame(tick);});
  }

  /* ---------- Erode ⇄ Munnar brevet: schematic profile (shape only, not GPS data) ---------- */
  var totalKm=600, step=10, elev=[];
  (function(){
    for(var km=0;km<=totalKm;km+=step){
      var d=km<=300?km:600-km, base;
      if(d<=200) base=180+d*0.9;
      else if(d<=240) base=360+(d-200)*4;
      else base=520+(d-240)*17;
      var roll=Math.sin(km*0.21)*45+Math.sin(km*0.067)*60;
      elev.push(Math.round(Math.min(1530,Math.max(170,base+(d<285?roll:0)))));
    }
  })();

  var spark=document.getElementById('spark');
  if(spark){
    var w=360,h=56,min=100,max=1600;
    var pts=elev.map(function(e,i){return [(i/(elev.length-1))*w,h-4-((e-min)/(max-min))*(h-8)];});
    var d=pts.map(function(p,i){return (i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1);}).join(' ');
    spark.innerHTML='<path d="'+d+' L'+w+' '+h+' L0 '+h+' Z" fill="var(--accent)" opacity=".18"/><path d="'+d+'" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round"/>';
  }

  function drawProfile(){
    var svg=document.getElementById('elev');if(!svg)return;
    var narrow=(svg.parentElement.clientWidth||1000)<640;
    var W=narrow?480:1000,H=narrow?300:260,fs=narrow?13:11,padL=narrow?50:56,padR=20,padT=28,padB=40;
    svg.setAttribute('viewBox','0 0 '+W+' '+H);
    var yMin=0,yMax=1800;
    var x=function(km){return padL+(km/totalKm)*(W-padL-padR);};
    var y=function(m){return padT+(1-(m-yMin)/(yMax-yMin))*(H-padT-padB);};
    var pts=elev.map(function(e,i){return [x(i*step),y(e)];});
    var line=pts.map(function(p,i){return (i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1);}).join(' ');
    var area=line+' L'+x(totalKm).toFixed(1)+' '+y(yMin)+' L'+x(0)+' '+y(yMin)+' Z';
    var mono='IBM Plex Mono,monospace',out='';
    out+='<defs><linearGradient id="ef" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--route)" stop-opacity=".28"/><stop offset="1" stop-color="var(--route)" stop-opacity=".02"/></linearGradient></defs>';
    (narrow?[0,800,1600]:[0,400,800,1200,1600]).forEach(function(m){
      out+='<line x1="'+padL+'" x2="'+(W-padR)+'" y1="'+y(m)+'" y2="'+y(m)+'" stroke="var(--line)" stroke-dasharray="2 4"/>';
      out+='<text x="'+(padL-8)+'" y="'+(y(m)+4)+'" text-anchor="end" font-family="'+mono+'" font-size="'+fs+'" fill="var(--fg-3)">'+m+'</text>';
    });
    out+='<text x="'+(padL-8)+'" y="'+(padT-12)+'" text-anchor="end" font-family="'+mono+'" font-size="'+fs+'" fill="var(--fg-3)">m</text>';
    (narrow?[0,300,600]:[0,100,200,300,400,500,600]).forEach(function(km){
      out+='<text x="'+x(km)+'" y="'+(H-10)+'" text-anchor="middle" font-family="'+mono+'" font-size="'+fs+'" fill="var(--fg-3)">'+km+' km</text>';
      out+='<line x1="'+x(km)+'" x2="'+x(km)+'" y1="'+y(yMin)+'" y2="'+(y(yMin)+6)+'" stroke="var(--fg-3)"/>';
    });
    out+='<path d="'+area+'" fill="url(#ef)"/>';
    out+='<path d="'+line+'" fill="none" stroke="var(--route)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>';
    var sx=x(300),sy=y(1530);
    out+='<line x1="'+sx+'" x2="'+sx+'" y1="'+sy+'" y2="'+y(yMin)+'" stroke="var(--accent)" stroke-dasharray="3 3"/>';
    out+='<circle cx="'+sx+'" cy="'+sy+'" r="6" fill="var(--accent)" stroke="var(--fg)" stroke-width="2"/>';
    out+='<text x="'+(sx+12)+'" y="'+(sy-4)+'" font-family="'+mono+'" font-size="'+(fs+1)+'" fill="var(--fg)">'+(narrow?'Munnar':'Turnaround · Munnar')+'</text>';
    out+='<text x="'+x(0)+'" y="'+(y(180)-10)+'" font-family="'+mono+'" font-size="'+fs+'" fill="var(--fg-2)">Erode</text>';
    out+='<text x="'+x(600)+'" y="'+(y(180)-10)+'" text-anchor="end" font-family="'+mono+'" font-size="'+fs+'" fill="var(--fg-2)">Erode</text>';
    svg.innerHTML=out;
  }
  drawProfile();
  var pt;window.addEventListener('resize',function(){clearTimeout(pt);pt=setTimeout(drawProfile,120);});

  /* ---------- Lightbox for project images ---------- */
  var lb=document.getElementById('lb');
  if(lb){
    var img=lb.querySelector('img'),cap=lb.querySelector('p');
    document.addEventListener('click',function(e){
      var b=e.target.closest('[data-full]');if(!b)return;
      img.src=b.getAttribute('data-full');img.alt=b.getAttribute('data-alt')||'';
      cap.textContent=b.getAttribute('data-alt')||'';
      if(lb.showModal)lb.showModal();else lb.setAttribute('open','');
    });
    lb.addEventListener('click',function(e){if(e.target===lb||e.target.classList.contains('x'))lb.close();});
  }

  /* ---------- Testimonials (rendered from the JSON list in index.html) ---------- */
  (function(){
    var sec=document.getElementById('testimonials'),data=document.getElementById('tm-data'),list=document.getElementById('tm-list');
    if(!sec||!data||!list)return;
    var items=[];try{items=JSON.parse(data.textContent||'[]');}catch(e){items=[];}
    items=items.filter(function(t){return t&&t.quote&&t.name;});
    if(!items.length)return;
    var el=function(tag,cls,txt){var n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n;};
    items.forEach(function(t,i){
      var card=el('figure','tm'+(items.length%2===1&&i===0?' feature':''));
      var q=el('blockquote','tm-q');q.appendChild(el('p',null,t.quote));card.appendChild(q);
      var cap=el('figcaption','tm-who');
      if(t.photo){var im=el('img','tm-av');im.src=t.photo;im.alt='';im.loading='lazy';im.width=48;im.height=48;cap.appendChild(im);}
      else{cap.appendChild(el('span','tm-av',(t.name.trim()[0]||'?').toUpperCase()));}
      var meta=el('div','tm-meta');
      var nm=t.link&&/^https:\/\//.test(t.link)?el('a','tm-name',t.name):el('span','tm-name',t.name);
      if(nm.tagName==='A'){nm.href=t.link;nm.target='_blank';nm.rel='noopener';}
      meta.appendChild(nm);
      var role=[t.role,t.company].filter(Boolean).join(', ');if(role)meta.appendChild(el('span','tm-role',role));
      cap.appendChild(meta);
      if(t.project)cap.appendChild(el('span','tm-proj',t.project));
      card.appendChild(cap);list.appendChild(card);
    });
    sec.hidden=false;
  })();

  /* ---------- Copy email ---------- */
  var btn=document.getElementById('copy-email'),txt=document.getElementById('email-text');
  if(btn&&txt){
    btn.addEventListener('click',function(){
      var val=txt.textContent.trim();
      var done=function(){btn.textContent='Copied';setTimeout(function(){btn.textContent='Copy';},1600);};
      var fallback=function(){var r=document.createRange();r.selectNodeContents(txt);var s=window.getSelection();s.removeAllRanges();s.addRange(r);btn.textContent='Selected';setTimeout(function(){btn.textContent='Copy';},1600);};
      if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(val).then(done,fallback);else fallback();
    });
  }
  var yr=document.getElementById('year');if(yr)yr.textContent=new Date().getFullYear();
})();
