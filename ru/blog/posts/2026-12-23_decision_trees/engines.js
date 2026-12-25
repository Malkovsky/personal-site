const forestBench=(()=>{
  const families={LightGBM:['l31','l63','l127','l255'],XGBoost:['x10','wide'],CatBoost:['c5','c6','c8'],'scikit-learn':['h31','h255']};
  const labels={l31:'31 лист',l63:'63 листа',l127:'127 листьев',l255:'255 листьев',x10:'Глубина 10',wide:'Глубина 8 · wide',c5:'Глубина 5',c6:'Глубина 6',c8:'Глубина 8',h31:'HistGB · 31 лист',h255:'HistGB · 255 листьев'};
  for(const ms of Object.values(families))for(const [id,title] of Object.entries({air:'Airline',mtpl:'MTPL2',taxi:'NYC Taxi'})){
    const m=ms[0][0]+id;
    ms.push(m);labels[m]=title;
  }
  const source=m=>Object.keys(families).find(f=>families[f].includes(m));
  const mean=(items,fn)=>items.reduce((sum,item)=>sum+fn(item),0)/items.length;
  return {families,labels,source,mean};
})();
(() => {
  const colors = {Pixie:'#008078', lleaves:'#db6518', 'Google YDF':'#7949c7',
    'Intel oneDAL':'#af7910', 'NVIDIA FIL':'#548a28', 'NVIDIA nvForest':'#d34356', TL2cgen:'#ac518f',
    'ONNX Runtime':'#1877bb','Treelite GTIL':'#85533b',LightGBM:'#41557a',XGBoost:'#41557a',CatBoost:'#41557a','scikit-learn':'#41557a'};
  const {families,labels,source,mean}=forestBench;
  const fmt = n => Number(n.toPrecision(3)).toLocaleString('ru-RU',{maximumSignificantDigits:3});
  const tickLabel=n=>n<.01||n>=100000?n.toExponential(1).replace('.',',').replace('e+','e'):fmt(n);
  const modelName = m => labels[m] ? `${source(m)} · ${labels[m]}` : isNaN(m) ? m : `LightGBM · до ${m} листьев`;
  const text = (x,y,s,anchor='middle',color='#596579') =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${color}">${s}</text>`;
  const line = (x,y,X,Y,c='#cbd1d9') => `<path d="M${x} ${y}L${X} ${Y}" stroke="${c}" stroke-dasharray="2 4"/>`;
  const x = i => 62+43*i;
  const units = ['млн сэмплов/с','нс/сэмпл','ускорение, ×'];
  const availableEngines = m => Object.keys(colors).filter(e=>forestTimings[m][e]);

  function chart(m, scatter, metric, base, engines, batch, paper, mobile=false) {
    const data = forestTimings[m];
    const value = (e,i) => [1000/data[e][i],data[e][i],data[base][i]/data[e][i]][metric];
    const values = scatter ? availableEngines(m).map(e=>value(e,12)) : engines.flatMap(e=>data[e].map((_,i)=>value(e,i)));
    const low = Math.floor(Math.log2(Math.min(...values))-.08);
    const high = Math.ceil(Math.log2(Math.max(...values))+.08);
    const w=mobile?390:800, bottom=mobile?355:400;
    const left=mobile?68:62, right=scatter||mobile?w-28:x(12);
    const y = v => bottom-(bottom-92)*(Math.log2(v)-low)/(high-low);
    const times=availableEngines(m).map(e=>Math.log2(data[e][0]/1000));
    const start=scatter?Math.floor(Math.min(...times)-.1):0;
    const end=scatter?Math.ceil(Math.max(...times)+.1):12;
    const X = v => left+(right-left)*(v-start)/(end-start);
    const title=scatter?'Задержка и пропускная способность':['Пропускная способность','Время на сэмпл','Ускорение относительно '+base][metric];
    const subtitle=scatter?'Батч 4096, млн сэмплов/с · выше лучше':units[metric]+(metric===1?' · ниже лучше':' · выше лучше');
    let plot=`<text x="16" y="32" font-family="Georgia,serif" font-size="${mobile?18:22}" fill="#151d2b">${title}</text>`;
    plot+=text(16,55,subtitle,'start');
    if(!mobile) plot+=text(w-18,32,modelName(m),'end');
    if(paper&&!scatter) plot+=text(w-18,55,'Значения при батче 4096','end');
    for(let i=low;i<=high;i+=Math.ceil((high-low)/6)) {
      plot+=line(left,y(2**i),right,y(2**i))+text(left-9,y(2**i)+5,tickLabel(2**i),'end');
    }
    for(let i=start;i<=end;i+=Math.ceil((end-start)/(mobile?4:6))){
      plot+=text(X(i),bottom+24,tickLabel(2**i));
    }
    plot+=text((left+right)/2,bottom+51,scatter?'Время запроса, мкс · батч 1 · левее лучше':'Размер батча');
    if(!paper && !scatter) plot+=line(X(batch),84,X(batch),bottom,'#8794a4');
    const rows = engines.map(e=>({e,v:value(e,batch),us:data[e][0]/1000,tip:y(value(e,12))}));
    // Keep endpoint captions apart even when several curves converge.
    const sorted=[...rows].sort((a,b)=>a.tip-b.tip);
    let last=63;
    for(const row of sorted) last=row.label=Math.max(row.tip,last+21);
    last=bottom+21;
    for(const row of sorted.reverse()) last=row.label=Math.min(row.label,last-21);
    rows.forEach(({e,v,us,tip,label},j)=>{
      const c=colors[e];
      const dot=(a,b,r)=>`<circle cx="${a}" cy="${b}" r="${r}" fill="${c}" stroke="white"/>`;
      plot+=`<g data-engine="${e}"><title>${e}</title>`;
      if(scatter){
        const a=X(Math.log2(us)), b=y(v);
        const dir=a>(left+right)/2?-1:1;
        const tx=a+dir*(mobile?12:22);
        plot+=line(a,b,tx,label,c)+dot(a,b,6)+text(tx+dir*3,label+5,e,dir===1?'start':'end',c);
      }else{
        const points=data[e].map((_,i)=>`${X(i)},${y(value(e,i))}`).join(' ');
        plot+=`<polyline points="${points}" fill="none" stroke="${c}" stroke-linejoin="round" stroke-width="${e==='Pixie'?3:2.2}"/>`;
        plot+=dot(X(batch),y(v),4.5);
        if(!mobile) plot+=line(right+4,tip,right+28,label,c)+text(right+34,label+5,e,'start',c)+text(w-18,label+5,fmt(v),'end','#182132');
      }
      if(paper&&scatter){
        const a=20+260*(j%3), b=490+Math.floor(j/3)*48;
        plot+=dot(a+5,b-5,5)+text(a+18,b,e,'start',c);
        plot+=text(a+18,b+18,`${fmt(us)} мкс · ${fmt(v)} млн/с`,'start');
      }
      plot+='</g>';
    });
    return {rows, svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${paper&&scatter?478+48*Math.ceil(rows.length/3):bottom+70}" font-family="Arial,sans-serif" font-size="14" role="img" aria-label="${modelName(m)}: ${title}"><rect width="100%" height="100%" fill="white"/>${plot}</svg>`};
  }

  const allModels='Все модели';
  function summary(family,mobile=false) {
    const all=family===allModels;
    const points=[];
    for(const e of Object.keys(colors)) {
      const groups=(all?Object.values(families):[families[family]]).filter(ms=>ms.every(m=>forestTimings[m][e]));
      if(!groups.length)continue;
      const speed=i=>mean(groups,ms=>mean(ms,m=>Math.log2(forestTimings[m].Pixie[i]/forestTimings[m][e][i])));
      const models=groups.flat();
      let wins=0;
      for(const m of models){
        const data=forestTimings[m];
        wins+=data[e].filter((t,i)=>Object.values(data).every(a=>t<=a[i])).length;
      }
      points.push({e,u:speed(0),v:speed(12),wins,count:models.length,
        scope:groups.length===1?source(models[0]):family,label:e+(all&&groups.length===1?'*':'')});
    }
    const axis=(key,a,b)=>{
      const values=points.map(p=>p[key]);
      const lo=Math.floor(Math.min(0,...values)-.25),hi=Math.ceil(Math.max(0,...values)+.25);
      const coord=t=>a+(b-a)*(t-lo)/(hi-lo);
      const step=Math.ceil((hi-lo)/(mobile?4:8));
      const ticks=Array.from({length:hi-lo+1},(_,i)=>lo+i).filter(i=>i%step===0);
      return {coord,ticks};
    };
    const width=mobile?480:1080,right=width-45;
    const {coord:X,ticks:xs}=axis('u',80,right),{coord:Y,ticks:ys}=axis('v',542,125);
    let cover=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 630" font-family="Arial,sans-serif" font-size="17"><rect width="100%" height="630" fill="white"/>
      <text x="18" y="42" font-family="Georgia,serif" font-size="${mobile?24:34}" fill="#161f30">Инференс деревьев решений на CPU</text>
      ${text(18,76,'Скорость относительно Pixie · '+family,'start')}
      ${text(80,110,'Батч = 4096 (Throughput) ↑','start')}${text(width-18,610,'Батч = 1 (Latency) →','end')}`;
    const tick=i=>i<0?'1/'+2**(-i):2**i+'×';
    for(const i of xs) cover+=line(X(i),125,X(i),542,i?'#c5ced8':'#354257')+text(X(i),569,tick(i));
    for(const i of ys) cover+=line(80,Y(i),right,Y(i),i?'#c5ced8':'#354257')+text(70,Y(i)+6,tick(i),'end');
    const fil=points.find(p=>p.e==='NVIDIA FIL'),nv=points.find(p=>p.e==='NVIDIA nvForest');
    const markers=points.map(p=>({...p,entries:[p]}));
    if(fil && nv && Math.hypot(X(fil.u)-X(nv.u),Y(fil.v)-Y(nv.v))<14){
      markers.splice(points.indexOf(nv),1);
      Object.assign(markers.find(p=>p.e===fil.e),{label:'NVIDIA FIL / nvForest',entries:[fil,nv],u:(fil.u+nv.u)/2,v:(fil.v+nv.v)/2});
    }
    const occupied=markers.map(p=>[X(p.u)-9,X(p.u)+9,Y(p.v)]);
    for(const {e,u,v,label,entries} of markers){
      const x=X(u),y=Y(v),color=colors[e];
      const len=label.length*10+8;
      let pos;
      for(let d=0;!pos&&d<430;d+=12)for(const dy of [d,-d])for(const dir of [1,-1]){
        const tx=dy===0?x+dir*16:dir>0?Math.min(x+16,width-5-len):Math.max(x-16,76+len);
        const ty=y+dy,l=dir>0?tx:tx-len,r=l+len;
        if(pos||l<75||r>width-4||ty<125||ty>538||occupied.some(([a,b,t])=>a<r&&b>l&&Math.abs(t-ty)<23))continue;
        occupied.push([l,r,ty]);pos=line(x,y,tx,ty,color)+text(tx,ty+6,label,dir>0?'start':'end',color);
      }
      cover+=`<g data-engine="${entries.map(p=>p.e).join('|')}">${pos}<circle cx="${x}" cy="${y}" r="${e==='Pixie'?10:7}" fill="${color}" stroke="white"/></g>`;
    }
    return {svg:cover+text(18,610,all?'* Только одно семейство':'Среднее геометрическое','start')+'</svg>',markers};
  }
  if(typeof document==='undefined') {
    const cover=summary(allModels).svg;
    require('node:fs').writeFileSync('cover.svg',cover.replaceAll('><','>\n<'));
    for(const scatter of [false,true]) {
      const {svg}=chart('l31',scatter,0,'LightGBM',availableEngines('l31'),12,true);
      require('node:fs').writeFileSync(scatter?'plane.svg':'curves.svg',svg.replaceAll('><','>\n<'));
    }
    return;
  }
  const overview=document.querySelector('#bench-summary');
  overview.innerHTML=`<div class="bench-controls"><select aria-label="Семейство для сводки">${[allModels,...Object.keys(families)].map(f=>`<option>${f}</option>`).join('')}</select></div><div></div>`;
  const selector=overview.querySelector('select');
  const plot=overview.lastElementChild;
  const tip=document.createElement('div');
  tip.id='bench-tip';tip.hidden=true;tip.setAttribute('role','tooltip');
  overview.append(tip);
  function hide(){
    tip.hidden=true;
    plot.querySelector('.selected')?.classList.remove('selected');
  }
  selector.onchange=()=>{
    hide();
    const {svg,markers}=summary(selector.value,overview.clientWidth<620);
    plot.innerHTML=svg;
    plot.querySelectorAll('[data-engine]').forEach((el,i)=>{
      const {entries,label,scope,count}=markers[i];
      el.setAttribute('tabindex','0');el.setAttribute('aria-label',label);
      el.setAttribute('aria-describedby',tip.id);
      function show(){
        hide();el.classList.add('selected');
        const ratio=n=>n.toLocaleString('ru-RU',{maximumSignificantDigits:entries.length>1?5:3})+'×';
        const metric=t=>`${ratio(2**t)}${t<0?' · Pixie быстрее в '+fmt(2**-t)+' раза':''}`;
        tip.innerHTML=`${scope} · Моделей: ${count}`+entries.map(({e,u,v,wins})=>
          `<div><b>${e}</b> · Побед: ${wins} из ${count*13}<br>Батч 1: ${metric(u)}<br>Батч 4096: ${metric(v)}</div>`).join('');
        tip.hidden=false;
        const box=overview.getBoundingClientRect(),dot=el.querySelector('circle').getBoundingClientRect();
        const x=dot.left-box.left,y=dot.top-box.top;
        tip.style.left=Math.max(4,Math.min(x+25+tip.offsetWidth<box.width?x+25:x-tip.offsetWidth-12,box.width-tip.offsetWidth-6))+'px';
        tip.style.top=Math.max(4,Math.min(y-tip.offsetHeight/2,box.height-tip.offsetHeight-6))+'px';
      }
      el.onpointerenter=ev=>{if(ev.pointerType!=='touch')show()};
      el.onpointerleave=ev=>{if(ev.pointerType!=='touch')hide()};
      el.onfocus=el.onclick=show;el.onblur=hide;
    });
  };
  document.addEventListener('pointerdown',ev=>{if(!plot.contains(ev.target.closest('[data-engine]')))hide()});
  overview.onkeydown=ev=>{if(ev.key==='Escape')hide()};
  selector.onchange();
  new ResizeObserver(selector.onchange).observe(overview);
  for(const scatter of [false,true]){
    const figure=document.querySelector(scatter?'#bench-plane':'#bench-curves');
    const groups=families;
    const options=(items,format)=>items.map(e=>`<option value="${e}">${format(e)}</option>`).join('');
    figure.innerHTML=`<div class="bench-controls"><select aria-label="Семейство">${options(Object.keys(groups),e=>e)}</select><select aria-label="Модель"></select>
      <select aria-label="Метрика" ${scatter?'hidden':''}>${options([0,1,2],i=>units[i])}</select>
      <label hidden>База <select aria-label="База сравнения"></select></label>
      <label class="bench-slider" ${scatter?'hidden':''}>Батч <output></output> <input type="range" min="0" max="12" value="12"></label></div>
      <div class="bench-plot"></div>
      <div class="bench-values"></div>`;
    const [family,model,metric,base]=figure.querySelectorAll('select');
    const slider=figure.querySelector('input'), plot=figure.querySelector('.bench-plot');
    const legend=figure.querySelector('.bench-values');
    const hidden=new Set();
    function highlight(engine){
      plot.querySelectorAll('g').forEach(g=>g.style.opacity=!engine||g.dataset.engine===engine?1:.18);
    }
    function draw(){
      const m=model.value, batch=slider.valueAsNumber;
      const available=availableEngines(m);
      const active=available.filter(e=>!hidden.has(e));
      base.parentNode.hidden=metric.value!=='2';
      const mobile=plot.clientWidth<620;
      const {svg,rows}=chart(m,scatter,+metric.value,base.value,active,batch,false,mobile);
      plot.innerHTML=svg;
      figure.querySelector('output').value=2**batch;
      const focus=legend.contains(document.activeElement)?document.activeElement.dataset.engine:null;
      legend.innerHTML=available.map(e=>{
        const row=rows.find(r=>r.e===e);
        const reading=!row?'':scatter?`${fmt(row.us)} мкс · ${fmt(row.v)} млн/с`:mobile?fmt(row.v):'';
        return `<button type="button" data-engine="${e}" aria-pressed="${!!row}" style="--ink:${colors[e]}">${e}<b>${reading}</b></button>`;
      }).join('');
      if(focus) legend.querySelector(`[data-engine="${focus}"]`).focus({preventScroll:true});
    }
    function reset(){
      hidden.clear();
      base.innerHTML=options(availableEngines(model.value),e=>e);
      base.value=source(model.value);
      draw();
    }
    family.onchange=()=>{
      model.innerHTML=options(groups[family.value],m=>labels[m]||modelName(m));
      reset();
    };
    model.onchange=reset;
    metric.onchange=base.onchange=slider.oninput=draw;
    legend.onclick=event=>{
      const e=event.target.closest('button')?.dataset.engine;
      if(!e)return;
      if(!hidden.delete(e)&&legend.children.length-hidden.size>1)hidden.add(e);
      draw();
    };
    legend.onpointerover=event=>highlight(event.target.closest('button')?.dataset.engine);
    legend.onpointerleave=()=>highlight();
    plot.onpointermove=event=>{
      const rect=plot.querySelector('svg').getBoundingClientRect();
      const i=Math.round(plot.clientWidth<620?((event.clientX-rect.left)*390/rect.width-68)*12/294:((event.clientX-rect.left)*800/rect.width-x(0))/43);
      if(!scatter&&i>=0&&i<=12&&i!==slider.valueAsNumber){slider.value=i;draw();}
      highlight(document.elementFromPoint(event.clientX,event.clientY)?.closest('g')?.dataset.engine);
    };
    plot.onpointerleave=()=>highlight();
    family.onchange();
    new ResizeObserver(draw).observe(plot);
  }
})();
