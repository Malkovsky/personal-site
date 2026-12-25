(() => {
  const {families,labels,mean}=forestBench;
  function chart(i,family,w){
    const rows=[];
    for(const [f,ms] of Object.entries(families)){
      if(family && family!==f)continue;
      for(const group of family?ms.map(m=>[m]):[ms]){
        const ratios=[0,1].map(native=>mean(group,m=>{
          const d=forestTimings[m];
          return Math.log2(d[f][i]/(native?d.Pixie:forestAVX2[m])[i]);
        }));
        rows.push({title:family?labels[group[0]]:f,ratios});
      }
    }
    const values=rows.flatMap(r=>r.ratios);
    const low=Math.floor(Math.min(-1,...values)),high=Math.ceil(Math.max(1,...values));
    const x=t=>42+(w-117)*(t-low)/(high-low),h=125+rows.length*78;
    let svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" font-family="Arial,sans-serif" font-size="14" fill="#20344a"><rect width="100%" height="100%" fill="white"/>
      <text x="14" y="29" font-family="Georgia,serif" font-size="20">Ускорение Pixie · батч ${2**i}</text>
      <text x="14" y="53">${family||'Среднее геометрическое по моделям'}</text>
      <text x="14" y="77" fill="#007d91">● AVX2</text><text x="114" y="77" fill="#7145be">● AVX-512</text>`;
    const step=Math.ceil((high-low)*51/(w-117));
    for(let k=low;k<=high;k++)if(k%step===0){
      svg+=`<text x="${x(k)}" y="103" text-anchor="middle">${k<0?'1/'+2**-k:2**k}×</text><path d="M${x(k)} 109V${h-5}" stroke="${k?'#cbd1d9':'#526679'}" stroke-dasharray="${k?'2 4':'none'}"/>`;
    }
    rows.forEach(({title,ratios},j)=>{
      const top=110+j*78;
      svg+=`<rect y="${top}" width="100%" height="24" fill="#f6f7f9"/><text x="14" y="${top+17}" font-weight="bold">${title}</text>`;
      ratios.forEach((v,n)=>{
        const y=top+31+n*21,c=n?'#7145be':'#007d91';
        svg+=`<rect x="${Math.min(x(v),x(0))}" y="${y}" width="${Math.abs(x(v)-x(0))}" height="12" fill="${c}"/><text x="${Math.max(x(0),x(v))+5}" y="${y+11}" fill="${c}">${(2**v).toLocaleString('ru-RU',{maximumSignificantDigits:3})}×</text>`;
      });
    });
    return svg+'</svg>';
  }
  if(typeof document==='undefined')return require('node:fs').writeFileSync('sources.svg',chart(12,'',760).replaceAll('><','>\n<'));
  const panel=document.querySelector('#bench-sources');
  panel.innerHTML=`<div class="bench-controls"><select aria-label="Семейство для сравнения ISA"><option value="">Все модели</option>${Object.keys(families).map(f=>`<option>${f}</option>`).join('')}</select><label class="bench-slider">Батч <output></output><input type="range" min="0" max="12" value="12"></label></div><div></div>`;
  const family=panel.querySelector('select'),slider=panel.querySelector('input');
  function draw(){
    panel.querySelector('output').value=2**slider.valueAsNumber;
    panel.lastElementChild.innerHTML=chart(slider.valueAsNumber,family.value,Math.max(360,panel.clientWidth));
  }
  family.onchange=slider.oninput=draw;
  draw();new ResizeObserver(draw).observe(panel);
})();
