const $ = s => document.querySelector(s)
const icons = {
  plan:'M3 3h18v18H3zM3 11h8V3m0 18v-5h10',
  shelf:'M3 21V4m18 17V4M3 10h18M3 18h18M6 10V5h4v5m3 8v-5h5v5',
  chart:'M4 20V9m7 11V4m7 16v-7',
  book:'M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5q-6-2-10 1v15',
  download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  heat:'M12 22C1 22 2 11 8 7l1 4q4-4 2-9c12 7 12 20 1 20z',
  route:'M8 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0M16 18a3 3 0 1 0 6 0 3 3 0 1 0-6 0M8 6h9a3 3 0 0 1 0 6H7a3 3 0 0 0 0 6h9',
  rotate:'M20 11a8 8 0 1 1-4-6l4 3M20 3v5h-5',
  plus:'M4 12h16m-8-8v16',minus:'M4 12h16',close:'M5 5l14 14M5 19 19 5',
  arrow:'M4 12h16m-6-6 6 6-6 6',fit:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
  cube:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10',
  select:'M4 3l16 9-7 1 4 7-3 1-4-7-4 5z',
  undo:'M9 5 3 11l6 6M4 11h10q7 0 7 9',
  print:'M6 8V3h12v5M6 17H2V8h20v9h-4M6 14h12v7H6z',
  trash:'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3'
}
const icon = id => `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[id]}"/></svg>`
document.querySelectorAll('[data-icon]').forEach(node=>node.outerHTML=icon(node.dataset.icon))
const action=(id,title,symbol=id)=>`<button data-action="${id}" title="${title}" aria-label="${title}">${icon(symbol)}</button>`
const catalog=[
  ['Botanas','#f49b47','Palma · Papas|Brío · Totopos|Sol · Cacahuates|Brío · Chile'],
  ['Despensa','#52b59c','Milpa · Arroz|Valle · Frijol|Sol · Pasta|Milpa · Avena'],
  ['Dulces','#df76a4','Luna · Cacao|Miel · Gomas|Sol · Caramelo|Luna · Menta'],
  ['Tendencias','#9272ed','Nube · Matcha|Koi · Mochi|Koi · Ramen|Nube · Té'],
  ['Bebidas','#5ba9e6','Río · Agua|Brisa · Cola|Río · Mineral|Brisa · Limón'],
  ['Cervezas','#d7b054','Sierra · Clara|Sierra · Ámbar|Faro · Lager|Faro · Cero'],
  ['Café y comida','#b48168','Pino · Café|Trigo · Pan|Pino · Latte|Trigo · Bagel']
]
const products=catalog.flatMap(([category,color,names],group)=>names.split('|').map((name,j)=>{
  const id=group*4+j
  return {id,sku:`MX-${101+id}`,name,category,group,color,width:[10,12,8,14][j],
    units:Math.round([620,305,190,115][j]*(1+group*.09)),price:14+(id*13)%52,
    margin:18+id%15,inventory:40+(id*7)%90}
}))
// Floor coordinates are centimeters. Each module has one modeled display face.
const specs=[
  ['A01',1,185,180,90,250],['A02',0,365,180,90,250],['A03',2,545,180,90,250],['A04',3,725,180,90,250],
  ['R01',4,40,10,280,70],['R02',4,360,10,280,70],['R03',5,680,10,280,70],
  ['M01',1,10,180,65,250],['M02',6,925,180,65,250],
  ['E01',3,120,555,170,80],['C01',2,710,550,220,90]
]
const types={A:'Góndola',R:'Refrigerador',M:'Mural',E:'Exhibidor',C:'Caja'}
const initial=specs.map(([id,group,x,y,w,h])=>({
  id,group,x,y,w,h,height:({A:150,R:205,M:180,E:115,C:95})[id[0]],
  levels:Array.from({length:id[0]==='C'?2:4},(_,row)=>[0,1,2,3].map(j=>({pid:group*4+(j+row)%4,n:3})))
}))
function proposal(){
  const data=structuredClone(initial)
  for(const f of data){
    if(f.id==='E01')f.x+=100
    if(f.id==='C01')f.x-=55
    f.levels.forEach(level=>level.forEach(slot=>slot.n=[5,4,2,2][slot.pid%4]))
  }
  return data
}
const storageKey='shelfwise-demo-v1'
let draft=proposal(), storage=true
try {
  const saved=localStorage.getItem(storageKey)
  if(saved)draft=JSON.parse(saved)
} catch {storage=false}
let current='A02', tab='plan', version='proposal', mode='2d', heat=false, route=false
let zoom=1, angle=-.55, level=0, slot=0, filterGroup=0, timer
const historyStack=[]
const layout=()=>version==='proposal'?draft:initial
const selected=()=>layout().find(f=>f.id===current)
const capacity=f=>Math.max(f.w,f.h)
const length=row=>row.reduce((n,s)=>n+products[s.pid].width*s.n,0)
const used=i=>length(selected().levels[i])
const pct=f=>Math.round(100*f.levels.reduce((sum,r)=>sum+length(r),0)/(capacity(f)*f.levels.length))
const nameOf=f=>types[f.id[0]]+' '+f.id
const price=n=>'$'+Math.round(n).toLocaleString('es-MX')
function toast(text){
  clearTimeout(timer)
  $('#notice').textContent=text
  timer=setTimeout(()=>$('#notice').textContent='',2800)
}
function save(){
  try {localStorage.setItem(storageKey,JSON.stringify(draft))}
  catch {storage=false}
  render()
}
function editable(){
  if(version==='proposal')return true
  toast('Elige Propuesta para editar. Actual es la referencia.')
  return false
}
function checkpoint(){
  historyStack.push(structuredClone(draft))
  if(historyStack.length>30)historyStack.shift()
}
function select(id){
  current=id
  level=slot=0
  filterGroup=selected().group
}
function intersects(a,b){
  return a.x<b.x+b.w && a.x+a.w>b.x && a.y<b.y+b.h && a.y+a.h>b.y
}
const entry={x:400,y:555,w:200,h:145}
function valid(f){
  return f.x>=0&&f.y>=0&&f.x+f.w<=1000&&f.y+f.h<=700&&!intersects(f,entry)
    &&!layout().some(other=>other.id!==f.id&&intersects(f,other))
}
function moveTo(x,y,rotate=false){
  if(!editable())return false
  const f=selected(), next={...f,x,y}
  if(rotate){
    next.w=f.h
    next.h=f.w
    next.x=Math.max(0,Math.min(1000-next.w,x+(f.w-next.w)/2))
    next.y=Math.max(0,Math.min(700-next.h,y+(f.h-next.h)/2))
  }
  if(!valid(next)){toast('Sin espacio: hay un módulo, un límite o la entrada.');return false}
  checkpoint()
  Object.assign(f,next)
  save()
  return true
}
function moduleSVG(f){
  const [label,color]=catalog[f.group]
  const tall=f.h>f.w, w=capacity(f), h=Math.min(f.h,f.w)
  const active=f.id===current
  const packCount=Math.floor((w-10)/14)
  const packs=Array.from({length:packCount},(_,j)=>`<rect x="${6+j*(w-10)/packCount}" y="6" width="${(w-10)/packCount-3}" height="${h/2-10}" rx="3" opacity="${.35+j%3*.16}"/>`).join('')
  return `<g data-fixture="${f.id}" transform="translate(${f.x} ${f.y})" tabindex="0" role="button" aria-label="${nameOf(f)} ${label}">
    <g transform="${tall?`translate(${h} 0) rotate(90)`:''}">
      <rect width="${w}" height="${h}" fill="white" rx="6" stroke="${color}" stroke-width="2"/>
      <g fill="${color}">${packs}<g transform="translate(0 ${h}) scale(1 -1)">${packs}</g></g>
      <rect x="3" y="${h/2-2}" width="${w-6}" height="4" fill="${color}" opacity=".8"/>
      <rect x="${w/2-78}" y="${h/2-14}" width="156" height="28" fill="#fff" rx="6"/>
      <text x="${w/2}" y="${h/2+5}" font-weight="700" font-size="15">${f.id} · ${f.id==='C01'?'Caja':label}</text>
    </g>
    ${active?`<rect x="-7" y="-7" width="${f.w+14}" height="${f.h+14}" fill="none" stroke="#6936e9" stroke-width="4" rx="6"/>
      ${[-7,f.w+7].flatMap(x=>[-7,f.h+7].map(y=>`<rect x="${x-5}" y="${y-5}" width="10" height="10" rx="2" fill="#fff" stroke="#6936e9" stroke-width="3"/>`)).join('')}`:''}
  </g>`
}
function floor(){
  return `<svg id="floor" viewBox="-80 -60 1160 830" xmlns="http://www.w3.org/2000/svg" aria-label="Plano de diez por siete metros">
    <defs>
      <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" stroke="#e7e7ed" stroke-width="1.3"/></pattern>
      <radialGradient id="hot"><stop stop-color="#ff3026" stop-opacity=".9"/><stop offset=".5" stop-color="#ffb600" stop-opacity=".65"/><stop offset="1" stop-color="#ffdc20" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="1000" height="700" fill="#fff"/>
    <rect width="1000" height="700" fill="url(#grid)"/>
    <path d="M410 700H0V0H1000V700H590" fill="none" stroke="#353442" stroke-width="9"/>
    <path d="M410 700v-90q90 0 90 90 0-90 90-90v90" fill="none" stroke="#9593ab" stroke-width="2"/>
    <g font-size="17" font-weight="600"><path stroke="#aaaab9" d="M0-22H430m140 0H1000M0-30v16m1000-16v16M-25 0v290m0 120v290M-33 0h16m-16 700h16"/>
    <text x="500" y="-17">10.00 m</text><text transform="translate(-20 350) rotate(-90)">7.00 m</text>
    <text x="500" y="738" font-size="16" letter-spacing="3">↑ ENTRADA</text></g>
    ${heat?`<g id="heat"><rect width="1000" height="700" fill="#6346ed" opacity=".18"/>
      <ellipse cx="510" cy="500" rx="410" ry="200" fill="url(#hot)"/><ellipse cx="420" cy="165" rx="385" ry="155" fill="url(#hot)"/></g>`:''}
    ${route?`<path d="M480 660V130H130V490H860V130H675V490H530V665" stroke="#6539d8" stroke-width="7" stroke-dasharray="15 12" fill="none"/>`:''}
    ${layout().map(moduleSVG).join('')}
  </svg>`
}

// Orthographic projection: depth-sort the boxes and draw the two visible walls.
function draw3D(){
  const canvas=$('canvas'), ctx=canvas.getContext('2d')
  const cos=Math.cos(angle), sin=Math.sin(angle)
  const depth=(x,y)=>(x-500)*sin+(y-350)*cos
  const project=([x,y,z])=>[680+((x-500)*cos-(y-350)*sin),520+depth(x,y)*.58-z*.82]
  function polygon(points,color,stroke='#ffffff88'){
    ctx.beginPath()
    points.map(project).forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y))
    ctx.closePath()
    ctx.fillStyle=color
    ctx.fill()
    ctx.strokeStyle=stroke
    ctx.stroke()
  }
  ctx.clearRect(0,0,1360,960)
  polygon([[0,0,0],[1000,0,0],[1000,700,0],[0,700,0]],'#dadbe5','#484856')
  for(let x=0;x<1000;x+=50)for(let y=0;y<700;y+=50)
    polygon([[x,y,0],[x+50,y,0],[x+50,y+50,0],[x,y+50,0]],'#f9f9fb','#e4e4eb')
  polygon([[410,690,0],[590,690,0],[590,707,0],[410,707,0]],'#6739dc')
  const center=f=>depth(f.x+f.w/2,f.y+f.h/2)
  const ordered=[...layout()].sort((a,b)=>center(a)-center(b))
  const labels=[]
  for(const f of ordered){
    const {x,y,w,h,height:z}=f
    const color=catalog[f.group][1]
    function wall(a,b){
      const at=(t,v)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,v]
      polygon([at(0,0),at(1,0),at(1,z),at(0,z)],'#535463')
      f.levels.forEach((row,i)=>{
        let cursor=0
        for(const s of row){
          const product=products[s.pid]
          for(let j=0;j<s.n;j++){
            const left=cursor/capacity(f)
            cursor+=product.width
            const right=cursor/capacity(f)
            const top=z-(i+.08)*z/f.levels.length, bottom=top-z*.76/f.levels.length
            polygon([at(left,bottom),at(right,bottom),at(right,top),at(left,top)],product.color)
          }
        }
      })
    }
    const front=y+(cos>=0?h:0), side=x+(sin>=0?w:0)
    wall([x,front],[x+w,front])
    wall([side,y],[side,y+h])
    ctx.lineWidth=f.id===current?6:1
    polygon([[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]],color,f.id===current?'#6739dc':'white')
    ctx.lineWidth=1
    labels.push([f,...project([x+w/2,y+h/2,z])])
  }
  ctx.textAlign='center'
  ctx.font='bold 21px Arial'
  for(const [f,x,y] of labels){
    ctx.fillStyle='#212135'
    ctx.fillText(f.id,x,y+7)
  }
}
function rack(f,interactive=false){
  return `<div class="rack ${interactive?'large':''}">${f.levels.map((row,i)=>`
    <div class="board" data-row="${i}">
    ${row.map((s,j)=>{
      const p=products[s.pid]
      const style=`width:${100*s.n*p.width/capacity(f)}%;--color:${p.color};--size:${64+p.id%4*10}%`
      const packs='<i></i>'.repeat(s.n)
      return interactive?`<button data-slot="${j}" style="${style}" title="${p.name} · ${s.n} frentes" aria-label="${p.name} · ${s.n} frentes" aria-pressed="${level===i&&slot===j}">${packs}</button>`:`<div style="${style}">${packs}</div>`
    }).join('')}</div>
    ${interactive?`<small>Nivel ${i+1} · ${length(row)} / ${capacity(f)} cm</small>`:''}`).join('')}</div>`
}
function picker(){
  return `<select id="picker" aria-label="Módulo">${layout().map(f=>`<option value="${f.id}" ${f.id===current?'selected':''}>${nameOf(f)} · ${catalog[f.group][0]}</option>`).join('')}</select>`
}
function inspector(){
  const f=selected()
  return `<aside class="panel inspector">
    <div class="bar"><strong>${icon('layers')} Propiedades</strong>${action('rotate','Girar 90°')}</div>
    <div class="details">
      ${picker()}
      <dl><dt>Ancho × fondo</dt><dd>${f.w} × ${f.h} cm</dd>
        <dt>Altura</dt><dd>${f.height} cm</dd><dt>Niveles</dt><dd>${f.levels.length}</dd></dl>
      <div class="coords"><label>X (cm)<input type="number" id="x" step="5" value="${f.x}"></label>
        <label>Y (cm)<input type="number" id="y" step="5" value="${f.y}"></label>${action('move','Aplicar posición','arrow')}</div>
      <hr><div class="between"><b>Ocupación lineal</b><em>${pct(f)}%</em></div>
      <progress max="100" value="${pct(f)}"></progress>
      ${rack(f)}
      <button class="primary wide" data-tab="shelf">Editar planograma ${icon('arrow')}</button>
    </div></aside>`
}
function tools(){
  const layer=(key,title,active)=>`<button data-layer="${key}" aria-pressed="${active}">${icon(key)}${title}</button>`
  return `<div class="bar tools"><div class="switch">${['2d','3d'].map(key=>`<button data-mode="${key}" aria-pressed="${mode===key}">${icon(key==='2d'?'plan':'cube')}${key.toUpperCase()}</button>`).join('')}</div>
    ${mode==='2d'?layer('heat','Mapa de calor',heat)+layer('route','Recorrido',route):
      '<label class="orbit">Girar <input type="range" id="orbit" min="-314" max="314" aria-label="Ángulo de vista" value="'+Math.round(angle*100)+'"></label>'}
    <div class="end">${action('undo','Deshacer')}${action('reset','Restablecer propuesta','rotate')}</div></div>`
}
function plan(){
  return `<div class="split"><section class="panel editor">${tools()}
    <div class="stage"><div class="viewport" style="width:${zoom*100}%;--zoom:${zoom}">${mode==='2d'?floor():'<canvas width="1360" height="960" aria-label="Vista 3D del mobiliario"></canvas>'}</div></div>
    <div class="status"><span>${icon('select')}${mode==='3d'?'Arrastra para girar la vista':heat||route?'Capas ilustrativas · Sin medición de tráfico':'Selecciona y arrastra los módulos'}</span>
    <div>${action('minus','Alejar')}<b>${Math.round(zoom*100)}%</b>${action('plus','Acercar')}${action('fit','Ajustar al plano')}</div></div>
    </section>${inspector()}</div>
    <div class="legend">${catalog.map(([name,color])=>`<span style="--color:${color}">${name}</span>`).join('')}</div>`
}
function shelf(){
  const f=selected(), s=f.levels[level][slot], p=products[s.pid]
  return `<div class="split"><section class="panel">
    <div class="bar"><strong>${icon('shelf')} Editor de frentes</strong>${picker()}</div>
    <div class="details">Elige un bloque para editarlo. Arrastra un producto del catálogo encima o pulsa su nombre.
      ${rack(f,true)}
      <div class="between"><div><b>${p.name}</b><small>${p.sku} · ${p.width} cm por frente · Nivel ${level+1}</small></div>
        <div class="counter"><button data-inc="-1" aria-label="Quitar frente">−</button>${s.n} frentes<button data-inc="1" aria-label="Sumar frente">+</button></div>
      </div><p>Espacio libre en este nivel: <b>${capacity(f)-used(level)} cm</b></p>
    </div></section>
    <aside class="panel"><div class="bar"><strong>Catálogo · ${products.length} SKU</strong></div>
    <div class="details"><select id="category" aria-label="Categoría">${catalog.map(([name],i)=>`<option value="${i}" ${i===filterGroup?'selected':''}>${name}</option>`).join('')}</select>
    ${products.filter(p=>p.group===filterGroup).map(p=>`<button draggable="true" class="product" data-pid="${p.id}"><i style="--color:${p.color}"></i><span>${p.name}<small>${p.sku} · ${p.width} cm · ${price(p.price)}</small></span></button>`).join('')}
    <button class="secondary wide" data-tab="plan">Volver al plano</button></div></aside></div>`
}
function replaceProduct(pid,i=level,j=slot,inc=0){
  if(!editable())return
  const row=selected().levels[i], old=row[j]
  const n=old.n+inc
  if(n<1){toast('Cada bloque necesita al menos un frente.');return}
  if(length(row)-old.n*products[old.pid].width+n*products[pid].width>capacity(selected())){
    toast('No cabe en el nivel. Reduce los frentes primero.')
    return
  }
  checkpoint()
  level=i
  slot=j
  row[j]={pid,n}
  save()
}
const sum=(items,fn)=>items.reduce((n,p)=>n+fn(p),0)
const sales=p=>p.units*p.price
const facings=(p,data)=>sum(data,f=>sum(f.levels,row=>sum(row,s=>s.pid===p.id?s.n:0)))
function stats(){
  const total=sum(products,sales)
  const categories=catalog.map(([label,color],i)=>({label,color,value:sum(products.filter(p=>p.group===i),sales)})).sort((a,b)=>b.value-a.value)
  const list=[...products].sort((a,b)=>b.units-a.units)
  const load=f=>sum(f.levels,length)
  const metrics=[['Ventas del mes',price(total)],['Ventas / m²',price(total/70)],['Margen bruto',price(sum(products,p=>sales(p)*p.margin/100))],['Exhibición usada',(sum(layout(),load)/100).toFixed(1)+' m']]
  return `<div class="tiles">${metrics.map(([label,value])=>`<div class="panel">${label}<strong>${value}</strong></div>`).join('')}</div>
    <section class="panel details"><h2>Ventas por categoría</h2>
    ${categories.map(c=>`<div class="stat"><span>${c.label}</span><div><i style="width:${100*c.value/categories[0].value}%;background:${c.color}"></i></div><b>${price(c.value)}</b></div>`).join('')}</section>
    <section class="panel details"><h2>Rotación y frentes por producto</h2>
    <p>Histórico simulado de 30 días. Rotación = unidades vendidas / inventario promedio en unidades. La propuesta cambia la exhibición, no las ventas históricas.</p>
    <div class="scroll"><table><thead><tr><th>SKU</th><th>Producto</th><th>Uds.</th><th>Ventas</th><th>Rotación</th><th>Actual</th><th>Propuesta</th><th>Reposición¹</th></tr></thead>
    <tbody>${list.map(p=>`<tr><td>${p.sku}</td><td>${p.name}</td><td>${p.units}</td><td>${price(sales(p))}</td><td>${(p.units/p.inventory).toFixed(1)}×</td><td>${facings(p,initial)}</td><td>${facings(p,draft)}</td><td>${Math.ceil(p.units/180)} frentes</td></tr>`).join('')}</tbody></table></div>
    <p>¹ Referencia mínima para un día de venta promedio, con seis unidades de fondo por frente, sin margen de seguridad. Validar en tienda.</p></section>`
}
function guide(){
  const items=[
    ['Medir antes de mover','Compara Actual y Propuesta. Usa la cuadrícula de 50 cm, con origen en la esquina superior izquierda. Confirma pasos libres, salidas, enchufes y medidas en sitio antes de mover equipos.'],
    ['Leer las capas','El mapa de calor representa una hipótesis fija: rojo indica exposición alta y violeta, baja. El recorrido es ilustrativo y no se recalcula al mover muebles. Valida ambos observando la circulación en distintos horarios.'],
    ['Montar cada nivel','Busca el código del módulo y abre Planogramas. El nivel 1 es el superior. Cuenta de izquierda a derecha los frentes de cada bloque. La cara simulada usa el lado largo del módulo. Confirma altura, profundidad, peso y refrigeración reales.'],
    ['Combinar categorías','Prueba café con pan, bebidas con botanas y dulces en caja. Comprueba las restricciones locales y acuerdos comerciales antes de cambiar bebidas alcohólicas o productos refrigerados.'],
    ['Reponer y medir','Cada turno: revisa faltantes, precios y caducidades. Adelanta el producto que vence antes. Cada semana: compara ventas por frente y ajusta primero un módulo. Registra la fecha para evaluar el resultado.']
  ]
  return `<section class="panel details guide"><h2>Guía de implementación</h2>${items.map(([title,text],i)=>`<article><em>0${i+1}</em><div><b>${title}</b><p>${text}</p></div></article>`).join('')}
    <button class="primary" data-action="print">${icon('print')}Imprimir guía</button></section>`
}
function render(){
  document.querySelectorAll('[data-version]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.version===version))
  document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-current',b.dataset.tab===tab?'page':'false'))
  const old=$('.stage'), scroll=old?[old.scrollLeft,old.scrollTop]:[0,0]
  $('#workspace').innerHTML=({plan,shelf,stats,guide})[tab]()
  $('#save').textContent=version==='original'?'Vista de referencia · Solo lectura':storage?'Propuesta · Guardado local':'Sin almacenamiento · Solo esta sesión'
  if($('.stage'))$('.stage').scrollTo(...scroll)
  if($('canvas'))draw3D()
}
function openDialog(title,html){
  $('dialog').innerHTML=`<div class="bar"><strong id="title">${title}</strong>${action('close','Cerrar')}</div><div class="details">${html}</div>`
  $('dialog').showModal()
}
function csv(){
  const rows=['Modulo,Tipo,X_cm,Y_cm,Ancho_cm,Fondo_cm,Nivel,Bloque,SKU,Producto,Frentes,Espacio_cm']
  for(const f of layout())f.levels.forEach((row,i)=>row.forEach((s,j)=>{
    const p=products[s.pid]
    rows.push([f.id,types[f.id[0]],f.x,f.y,f.w,f.h,i+1,j+1,p.sku,p.name,s.n,p.width*s.n].join(','))
  }))
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob(['\uFEFF'+rows.join('\r\n')],{type:'text/csv;charset=utf-8'}))
  a.download=`mercado-norte-${version}.csv`
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1500)
  $('dialog').close()
}
const actions={
  close:()=>$('dialog').close(),
  about:()=>openDialog('ShelfWise · Demo','Caso conceptual para una tienda ficticia de Monterrey. Tus cambios se guardan en este navegador. No se envía información a ningún servidor.'),
  export:()=>openDialog('Exportar proyecto','<button class="secondary wide" data-action="csv">Planogramas y coordenadas · CSV</button><button class="primary wide" data-action="print">Imprimir vista / Guardar PDF</button>'),
  csv,print:()=>{$('dialog').close();window.print()},
  move:()=>{
    const x=$('#x').valueAsNumber,y=$('#y').valueAsNumber
    if(!Number.isFinite(x)||!Number.isFinite(y))return toast('Indica ambas coordenadas.')
    moveTo(x,y)
  },
  rotate:()=>moveTo(selected().x,selected().y,true),
  undo:()=>{
    if(!editable())return
    if(!historyStack.length)return toast('No hay cambios para deshacer.')
    draft=historyStack.pop()
    save()
  },
  reset:()=>{if(editable())openDialog('Restablecer propuesta','Se reemplazarán los cambios de distribución y frentes. Puedes deshacer este paso.<button class="primary wide" data-action="restore">Restablecer</button>')},
  restore:()=>{checkpoint();draft=proposal();$('dialog').close();save()},
  minus:()=>{zoom=Math.max(.75,zoom-.25);render()},
  plus:()=>{zoom=Math.min(3,zoom+.25);render()},
  fit:()=>{zoom=1;render()}
}
document.addEventListener('click',event=>{
  const b=event.target.closest('button')
  if(!b)return
  const d=b.dataset
  if(d.action)return actions[d.action]()
  if(d.tab){tab=d.tab;window.scrollTo(0,0)}
  if(d.version)version=d.version
  if(d.mode){mode=d.mode;zoom=1}
  if(d.layer==='heat')heat=!heat
  if(d.layer==='route')route=!route
  if(d.slot!==undefined){level=Number(b.parentNode.dataset.row);slot=Number(d.slot)}
  if(d.inc)return replaceProduct(selected().levels[level][slot].pid,level,slot,Number(d.inc))
  if(d.pid!==undefined)return replaceProduct(Number(d.pid))
  render()
})
document.addEventListener('change',e=>{
  if(e.target.id==='picker'){select(e.target.value);render()}
  if(e.target.id==='category'){filterGroup=Number(e.target.value);render()}
})
document.addEventListener('input',e=>{
  if(e.target.id==='orbit'){angle=e.target.value/100;draw3D()}
})
document.addEventListener('dragstart',e=>{
  const p=e.target.closest('[data-pid]')
  if(p)e.dataTransfer.setData('text/plain',p.dataset.pid)
})
document.addEventListener('dragover',e=>{if(e.target.closest('[data-slot]'))e.preventDefault()})
document.addEventListener('drop',e=>{
  const dest=e.target.closest('[data-slot]')
  if(!dest)return
  e.preventDefault()
  const pid=Number(e.dataTransfer.getData('text/plain'))
  if(products[pid])replaceProduct(pid,Number(dest.parentNode.dataset.row),Number(dest.dataset.slot))
})
document.addEventListener('keydown',e=>{
  if(e.target.dataset.fixture&&['Enter',' '].includes(e.key)){
    e.preventDefault()
    select(e.target.dataset.fixture)
    render()
    $(`[data-fixture="${current}"]`).focus()
  }
})
let drag
document.addEventListener('pointerdown',e=>{
  if(e.button!==0||drag)return
  const node=e.target.closest('[data-fixture], canvas')
  if(!node)return
  node.setPointerCapture(e.pointerId)
  if(node.dataset.fixture)select(node.dataset.fixture)
  drag={node,id:e.pointerId,x:e.clientX,y:e.clientY,angle,fixture:{...selected()}}
})
document.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return
  const dx=e.clientX-drag.x, dy=e.clientY-drag.y
  if(!drag.node.dataset.fixture){
    angle=Math.atan2(Math.sin(drag.angle+dx/100),Math.cos(drag.angle+dx/100))
    $('#orbit').value=Math.round(angle*100)
    draw3D()
  }else if(version==='proposal'){
    const scale=$('#floor').getScreenCTM().a
    drag.next={...drag.fixture,x:drag.fixture.x+Math.round(dx/scale/5)*5,y:drag.fixture.y+Math.round(dy/scale/5)*5}
    drag.node.setAttribute('transform',`translate(${drag.next.x} ${drag.next.y})`)
    drag.node.style.opacity=valid(drag.next)?1:.4
  }
})
function endDrag(e){
  if(!drag||drag.id!==e.pointerId)return
  const {next,fixture,node}=drag
  drag=null
  if(!node.dataset.fixture)return
  if(e.type==='pointerup'&&next&&(next.x!==fixture.x||next.y!==fixture.y)&&moveTo(next.x,next.y))return
  render()
}
document.addEventListener('pointerup',endDrag)
document.addEventListener('pointercancel',endDrag)
render()
