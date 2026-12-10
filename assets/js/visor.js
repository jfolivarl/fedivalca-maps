/* FEDIVALCA · Visor cartográfico — lógica del visor (Leaflet)
   Autor: Juan Felipe Olivar Londoño */
{
/* ================= Utilidades ================= */
const $ = id => document.getElementById(id);
const MQ = '(max-width:700px), (max-height:500px)';
const isMob = () => matchMedia(MQ).matches;
const MOBILE = isMob();
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf = (v, d = 2) => { if (v == null || v === '') return ''; const [i, f = ''] = Math.abs(Number(v)).toFixed(d).split('.'); const fr = f.replace(/0+$/, '');
  return (Number(v) < 0 ? '-' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (fr ? ',' + fr : ''); };
/* Medidas: siempre con todos sus decimales y su unidad (km² y hab/km² con 2, ha con 2, % con 1, índices con 2) */
const fx = (v, d, u = '') => { if (v == null || v === '') return ''; const [i, f] = Math.abs(Number(v)).toFixed(d).split('.'); return (Number(v) < 0 ? '-' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (d ? ',' + f : '') + (u ? '\u00a0' + u : ''); };
const link = (u, t) => /^https?:\/\//i.test(u || '') ? `<a href="${esc(u.replace(/^http:/i, 'https:'))}" target="_blank" rel="noopener">${esc(t || u)}</a>` : esc(u);
const table = rows => '<table>' + rows.filter(Boolean).map(r => r.length === 1 ? `<tr><td colspan="2">${r[0]}</td></tr>` : `<tr><th scope="row">${esc(r[0])}</th><td class="n">${r[1]}</td></tr>`).join('') + '</table>';
const title = (label, value) => [`<strong>${esc(label)}</strong><br>${esc(value)}`];

/* ================= Simbología (rangos y colores del proyecto QGIS) ================= */
const CL = {
  dens:{name:'Densidad (hab/Km2)', field:'Índice de Densidad (hab/Km2)', cls:[[9.29,'#fef0d9','2,34 - 9,29 hab/km²'],[19.06,'#fdcc8a','9,29 - 19,06 hab/km²'],[32.15,'#fc8d59','19,06 - 32,15 hab/km²'],[60.33,'#e34a33','32,15 - 60,33 hab/km²'],[1e9,'#b30000','60,33 - 140,74 hab/km²']]},
  fem:{name:'Feminidad', field:'Índice de Feminidad', cls:[[90,'#f4f3f5','Bajo índice de feminidad (< 90,00)'],[99,'#e0e0e0','90,00 - 99,00'],[1e9,'#980043','99,00 - 103,20']]},
  juv:{name:'Juventud', field:'Índice de Juventud', cls:[[50,'#e2f1dc','0,00 - 50,00'],[100,'#7bc77c','50,00 - 100,00'],[1e9,'#00441b','100,00 - 225,13']]},
  vej:{name:'Vejez', field:'Índice de Vejez', cls:[[100,'#fff5eb','0,00 - 100,00'],[200,'#fdd2a5','100,00 - 200,00'],[300,'#fd9243','200,00 - 300,00'],[1859,'#df5005','> 300,00'],[1e9,'#7f2704','Sin población < 15 años']]},
  env:{name:'Envejecimiento', field:'Índice de Envejecimiento', cls:[[100,'#fef0d9','0,00 - 100,00'],[200,'#fdcc8a','100,00 - 200,00'],[300,'#fc8d59','200,00 - 300,00'],[1024,'#e34a33','> 300,00'],[1e9,'#b30000','Sin población < 19 años']]},
  est:{name:'Estructura de la población activa', field:'Índice de la Estructura de la población activa (IS)', cls:[[21.06,'#440154','Población activa sin estructura joven'],[41.94,'#3b528b','21,05 - 41,94'],[55,'#21908d','41,94 - 55,00'],[73.02,'#5dc963','55,00 - 73,02'],[1e9,'#fde725','73,02 - 83,74']]},
  rem:{name:'Reemplazo de la actividad', field:'Reemplazo de la actividad', cls:[[33.34,'#f1eef6','0,00 - 33,33'],[100,'#df65b0','33,33 - 100,00'],[1e9,'#980043','100,00 - 125,00']]},
  djo:{name:'Dependencia jóvenes', field:'Dependencia jóvenes', cls:[[11.39,'#fcfbfd','0,00 - 11,39'],[18.72,'#a39fcb','11,39 - 18,72'],[1e9,'#3f007d','18,72 - 31,19']]},
  dma:{name:'Dependencia mayores', field:'Dependencia mayores', cls:[[50,'#f1f0f2','0,00 - 50,00'],[100,'#a39fcb','50,00 - 100,00'],[1e9,'#3f007d','100,00 - 104,00']]},
  dgl:{name:'Dependencia global', field:'Dependencia global', cls:[[50,'#f1f0f2','0,00 - 50,00'],[100,'#a39fcb','50,00 - 100,00'],[1e9,'#3f007d','100,00 - 104,00']]},
  est_t:{name:'Establecimientos turísticos', cls:[[0,'rgba(229,229,229,.61)','Sin establecimientos turísticos'],[1,'#d8e4f0','1 establecimiento'],[2,'#73b2d8','2 establecimientos'],[4,'#2979b9','3 - 4 establecimientos'],[1e9,'#08306b','5 - 18 establecimientos']]}
};
const classOf = (k, v) => v == null ? null : CL[k].cls.find(c => v <= c[0]);
const USO_COL = ['#4de600','#00a600','#80ff00','#ffe6a6','#bffeb2','#f2a600','#a5e6e6','#a6e600','#ffff00','#e4a100','#cce64d','#f2f24d','#cc0000','#e6004d','#ff0000','#ffcc4d','#ffe64d','#ffffa8','#a5e54c','#d96600','#a800cf','#ff4dff','#b333e6'];
const USO_FIX = {'Terrenos principalmente agrícolas, pero con import':'Terrenos principalmente agrícolas, con importantes espacios de vegetación natural','Bosques de coniferas':'Bosques de coníferas','Cultivos anuales asociados con cultivos permanente':'Cultivos anuales asociados con cultivos permanentes'};
const TUR = ['Hoteles, hostales y similares','Vivienda de turismo rural','Campings','Aptos turísticos','Vivienda de uso turístico'];

/* Esferas con degradado (mismos colores que los iconos SVG originales) */
const GRAD = {gris:['#ffffff','#9a9a9a'], pob:['#dcfec6','#5dc61a'], con:['#ffffff','#aeaeae'], sin:['#ffffff','#cccccc'], emp:['#cfcfcf','#262626'],
  'Femenina-Envejecida':['#cfe0ff','#125ee3'], 'Femenina-Joven':['#ffffff','#b0ccfc'], 'Masculina-Envejecida':['#dcffdf','#00ac0f'], 'Masculina-Joven':['#ffffff','#a8f7af']};
const gid = k => 'g' + Object.keys(GRAD).indexOf(k);
$('grads').innerHTML = Object.entries(GRAD).map(([k, [a, b]]) => `<radialGradient id="${gid(k)}" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`).join('');
const BED = '<path transform="translate(26 30) scale(2)" d="M2 4h3v8h8V7h9a4 4 0 0 1 4 4v9h-3v-3H5v3H2zm7.5 1.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6z" fill="#3b3838"/>';
const sphereSVG = (k, d, glyph = '') => `<svg class="sph" width="${d}" height="${d}" viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" fill="url(#${gid(k)})" stroke="#fff" stroke-opacity=".6" stroke-width="1.5"/>${glyph}</svg>`;
const sphereIcon = (k, d, glyph) => L.divIcon({className:'', iconSize:[d, d], html:sphereSVG(k, d, glyph)});
const SIZES = [32.68, 49.65, 66.63, 83.6].map(s => MOBILE ? Math.round(s * .6) : s);
const popSize = v => SIZES[v <= 500 ? 0 : v <= 1500 ? 1 : v <= 5000 ? 2 : 3];
const plzSize = v => SIZES[!v ? 0 : v <= 50 ? 1 : v <= 100 ? 2 : 3];

/* ================= Secciones ================= */
const SECTIONS = [
  ['administrativo', 'Administrativo'], ['usos-del-suelo', 'Usos del Suelo'], ['zonas-de-proteccion', 'Zonas de Protección'],
  ['empresas', 'Empresas'], ['turismo', 'Turismo'], ['indices-vejez-feminidad', 'Índices (Vejez y Feminidad)'], ['indices-poblacion-activa', 'Índices (Población Activa)']
];
$('menu').innerHTML = SECTIONS.map(([id, t]) => `<li><a href="#${id}" data-id="${id}">${t}</a></li>`).join('') ;
/* Menú en carrusel: se desliza con el dedo, con flechas o con el teclado */
const menu = $('menu');
/* Las flechas pasan a la sección anterior o siguiente y la línea amarilla se desliza hasta ella */
const ink = menu.appendChild(Object.assign(document.createElement('span'), {className:'ink', ariaHidden:'true'}));
const arrows = () => {
  const i = SECTIONS.findIndex(s => s[0] === active);
  $('prev').disabled = i <= 0; $('next').disabled = i === SECTIONS.length - 1;
  const a = menu.querySelector('a[aria-current=page]');
  if (a){ const pad = parseFloat(getComputedStyle(a).paddingLeft); ink.style.left = (a.offsetLeft + pad) + 'px'; ink.style.width = (a.offsetWidth - 2 * pad) + 'px'; }
};
const step = dir => { const i = SECTIONS.findIndex(s => s[0] === active), n = SECTIONS[i + dir]; if (n) location.hash = n[0]; };
$('prev').onclick = () => step(-1); $('next').onclick = () => step(1);
addEventListener('resize', arrows); document.fonts?.ready.then(arrows);
menu.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft'){ const a = [...menu.querySelectorAll('a')], i = a.indexOf(document.activeElement); const n = a[i + (e.key === 'ArrowRight' ? 1 : -1)]; if (n){ e.preventDefault(); n.focus(); n.scrollIntoView({inline:'center', block:'nearest'}); } } });
requestAnimationFrame(arrows);

/* ================= Mapa y controles ================= */
let moved = false;
const map = L.map('map', {zoomControl:false, attributionControl:false, minZoom:6, maxZoom:18, zoomSnap:.5, zoomDelta:.5});
L.control.attribution({position:MOBILE ? 'bottomleft' : 'bottomright', prefix:'<strong>Autor: Juan Felipe Olivar Londoño</strong> · Leaflet - qgis2web · QGIS'}).addTo(map);
L.control.zoom({position:'topleft', zoomInTitle:'Acercar', zoomOutTitle:'Alejar'}).addTo(map).getContainer().addEventListener('click', () => { moved = true; });
const control = (pos, cls, build) => new (L.Control.extend({onAdd(){ const d = L.DomUtil.create('div', cls); build(d); L.DomEvent.disableClickPropagation(d); L.DomEvent.disableScrollPropagation(d); return d; }}))({position:pos}).addTo(map);
control('topleft', 'leaflet-bar', d => { d.innerHTML = '<a href="#" role="button" title="Ver todo el territorio" aria-label="Ver todo el territorio"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></a>'; d.firstChild.onclick = e => { e.preventDefault(); fitAll(); }; });
control('topleft', 'srch', d => {
  d.innerHTML = '<button title="Buscar municipio" aria-label="Buscar municipio"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.5-4.5"/></svg></button><input id="q" placeholder="Busca un municipio" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="sugg"><ul class="sugg" id="sugg" role="listbox" hidden></ul>';
  d.firstChild.onclick = () => { d.classList.toggle('open'); if (d.classList.contains('open')) d.querySelector('input').focus(); };
});
const legendCtl = control('topleft', 'legwrap', d => { d.innerHTML = '<div class="legend"><button class="legend-header" id="legHead" aria-expanded="true">Leyenda</button><div class="legend-content" id="legend"></div></div>'; });
L.control.scale({position:'bottomleft', imperial:false, maxWidth:150}).addTo(map);
/* Norte como en «Mis viajes»: flecha fina con la N debajo, sobre la escala */
control('bottomleft', 'm-norte', d => {
  d.setAttribute('role', 'img'); d.setAttribute('aria-label', 'Norte arriba');
  d.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path class="lleno" d="M12 2.5l4 9.5-4-2-4 2z"/><path d="M9.5 21.5v-6l5 6v-6"/></svg>';
});
control('bottomright', 'watermark', d => { d.innerHTML = '<img src="assets/img/logos-financiacion.png" alt="FEDIVALCA · LEADER · Unión Europea (FEADER) · Gobierno de Aragón">'; });

$('legHead').onclick = () => { const c = $('legHead').parentElement.classList.toggle('collapsed'); $('legHead').setAttribute('aria-expanded', !c); };
if (MOBILE) $('legHead').click();

const panes = {arag:399, mun:401, usos:403, ind:404, prot:406, nuc:408, com:410, pts:620};
Object.entries(panes).forEach(([k, z]) => { map.createPane(k).style.zIndex = z; });
const CANVAS = L.canvas({pane:'usos', padding:.3});

let BASE, BOUNDS, active = null, layersCtl = null;
const fitAll = () => {
  const short = innerHeight < 500, m = isMob();
  const tl = short ? [10, 8] : m ? [10, 100] : [300, 20], br = short ? [10, 8] : m ? [54, 84] : [20, 40];
  const mp = $('memo'); if (mp.classList.contains('open')){ if (innerWidth <= 700){ tl[1] = 56; br[1] = mp.offsetHeight + 8; } else br[0] += mp.offsetWidth; }
  map.fitBounds(BOUNDS, {paddingTopLeft:tl, paddingBottomRight:br});
};
/* Responsive: si cambia el tamaño (giro del móvil, panel del navegador), recoloca el mapa mientras no se haya movido a mano */
map.on('dragstart', () => { moved = true; });
['wheel', 'dblclick'].forEach(ev => map.getContainer().addEventListener(ev, () => { moved = true; }, {passive:true}));
const mapRO = new ResizeObserver(() => { map.invalidateSize(); if (BOUNDS && !moved) fitAll(); });
mapRO.observe(map.getContainer());

/* ================= Carga de datos con progreso ================= */
async function getJSON(url, label){
  $('loading').hidden = false; $('loadTxt').textContent = 'Cargando ' + label + '…'; $('loadBar').style.width = '0';
  try{
    const r = await fetch(url); if (!r.ok) throw new Error(r.status);
    const total = +r.headers.get('Content-Length') || 0, rd = r.body.getReader(), parts = []; let got = 0;
    for(;;){ const {done, value} = await rd.read(); if (done) break; parts.push(value); got += value.length;
      $('loadBar').style.width = (total ? got / total * 100 : Math.min(95, got / 28000)) + '%'; }
    const buf = new Uint8Array(got); let o = 0; parts.forEach(p => { buf.set(p, o); o += p.length; });
    return JSON.parse(new TextDecoder().decode(buf));
  } finally { $('loading').hidden = true; }
}
const memo = {}; const once = (k, f) => memo[k] || (memo[k] = f());

/* ================= Ventanas emergentes ================= */
const pop = {
  mun: p => table([title('Municipio', p.mun), [esc(p.com)], [link(p.web)], ['Superficie', fx(p.km2, 2, 'km²')], ['Población', nf(p.hab) + '\u00a0hab.'], ['Mujeres', nf(p.muj)], ['Hombres', nf(p.hom)]]),
  ind: (p, k) => table([title('Municipio', p.mun), [esc(p.com)], title(CL[k].field, fx(p[k], 2, k === 'dens' ? 'hab/km²' : '')), BASE.desc[k] && title('Descripción', BASE.desc[k].reduce((a, b) => a.length <= b.length ? a : b))]),
  pob: p => table([title('Municipio', p.mun), ['Población', nf(p.hab) + '\u00a0hab.'], ['Mujeres', nf(p.muj)], ['Hombres', nf(p.hom)]]),
  nuc: p => table([[esc(p.nom)], [esc(p.com)], ['Código INE', esc(p.ine)]]),
  tur: p => table([title('Municipio', p.mun), [esc(p.com)], ['Total establecimientos turísticos', nf(p.est_t)], ...TUR.map((t, i) => [t, nf(p.tur?.[i])])]),
  plz: p => table([title('Municipio', p.mun), [esc(p.com)], ['Plazas de turismo', nf(p.plz)], title('Descripción', 'Número de camas fijas por establecimiento.')]),
  cls: p => table([title('Nombre', p.mun), [esc(p.com)], ['Población', nf(p.hab) + '\u00a0hab.'], ['Hombres', nf(p.hom)], ['Mujeres', nf(p.muj)], ['Vejez', esc(p.vejpct)], title('Clase', 'Población mayoritaria ' + p.cls)])
};

/* ================= Capas comunes ================= */
const LY = {};
function buildBase(){
  const feats = BASE.municipios.features, withPt = feats.filter(f => f.properties.pt);
  LY.mun = L.geoJSON(BASE.municipios, {style:{pane:'mun', color:'#fff', weight:3, fillColor:'rgb(171,171,171)', fillOpacity:.25},
    onEachFeature:(f, l) => l.bindPopup(() => pop.mun(f.properties), {maxHeight:400})});
  LY.munDots = L.geoJSON(BASE.municipios, {interactive:false, style:{pane:'mun', color:'rgba(171,171,171,.84)', weight:1, dashArray:'1,5', fill:false}});
  LY.munGroup = L.layerGroup([LY.mun, LY.munDots]);
  LY.com = L.geoJSON(BASE.comarcas, {interactive:false, style:{pane:'com', color:'#f3d331', weight:1.5, fill:false}});
  LY.nuc = L.geoJSON(BASE.nucleos, {style:() => ({pane:'nuc', stroke:active === 'usos-del-suelo', color:'rgba(35,35,35,.5)', weight:1, fillColor:'#989898', fillOpacity:active === 'usos-del-suelo' ? .22 : .47}),
    onEachFeature:(f, l) => l.bindPopup(() => pop.nuc(f.properties))});
  LY.ind = L.geoJSON(BASE.municipios, {style:f => { const c = classOf(S.ind, f.properties[S.ind]); return {pane:'ind', color:'#fff', weight:1, fillColor:c ? c[1] : 'transparent', fillOpacity:1}; },
    onEachFeature:(f, l) => l.bindPopup(() => S.ind === 'est_t' ? pop.tur(f.properties) : pop.ind(f.properties, S.ind), {maxHeight:400})});
  const marker = (p, icon, html) => L.marker([p.pt[1], p.pt[0]], {pane:'pts', icon, keyboard:false}).bindPopup(html, {maxHeight:400});
  LY.pob = L.layerGroup(withPt.map(f => marker(f.properties, sphereIcon('pob', popSize(f.properties.hab)), () => pop.pob(f.properties))));
  LY.plzCon = L.layerGroup(withPt.filter(f => f.properties.plz > 0).map(f => { const d = plzSize(f.properties.plz); return marker(f.properties, sphereIcon('con', d, BED), () => pop.plz(f.properties)); }));
  LY.plzSin = L.layerGroup(withPt.filter(f => !f.properties.plz).map(f => marker(f.properties, sphereIcon('sin', SIZES[0]), () => pop.plz(f.properties))));
  LY.cls = {}; Object.keys(GRAD).filter(k => k.includes('-')).forEach(k => {
    LY.cls[k] = L.layerGroup(withPt.filter(f => f.properties.cls === k).map(f => marker(f.properties, sphereIcon(k, popSize(f.properties.hab)), () => pop.cls(f.properties))));
  });
  LY.lbl = L.layerGroup(withPt.map(f => L.marker([f.properties.pt[1], f.properties.pt[0]], {pane:'pts', interactive:false, keyboard:false, icon:L.divIcon({className:'', iconSize:[0, 0]})})
    .bindTooltip(esc(f.properties.mun), {permanent:true, direction:'top', className:'lbl' + (f.properties.hab < 1000 ? ' sm' : ''), offset:[0, -popSize(f.properties.hab) / 2]})));
  BOUNDS = LY.mun.getBounds();
}

/* ================= Capas temáticas (carga al abrir la sección) ================= */
const munName = id => BASE.municipios.features.find(f => f.properties.id === id)?.properties;
const usos = () => once('usos', async () => {
  const U = await getJSON('data/usos.json', 'usos del suelo');
  U.label = U.cats.map(c => USO_FIX[c] || c);
  U.ha = U.cats.map(() => 0); U.fc.features.forEach(f => U.ha[f.properties.c] += f.properties.ha);
  const l = L.geoJSON(U.fc, {renderer:CANVAS, style:f => ({stroke:false, fillColor:USO_COL[f.properties.c], fillOpacity:S.usosOff.has(f.properties.c) ? 0 : .6}),
    onEachFeature:(f, ly) => ly.bindPopup(() => { const p = f.properties, m = munName(p.m) || {}; return table([title('Municipio', m.mun), [esc(m.com)], title('Ocupación del suelo', U.label[p.c]), ['Superficie', fx(p.ha, 2, 'ha')]]); })});
  l.U = U; return l;
});
const proteccion = () => once('prot', async () => {
  const P = await getJSON('data/proteccion.json', 'zonas de protección');
  return {
    prio:L.geoJSON(P.prio, {style:{pane:'prot', stroke:false, fillColor:'#ff2f36', fillOpacity:.165}, onEachFeature:(f, l) => l.bindPopup(table([title('Áreas prioritarias', ''), [link(f.properties.url, 'Normativa (BOA)')], title('Descripción', f.properties.desc)]))}),
    zec:L.geoJSON(P.zec, {style:{pane:'prot', color:'rgba(181,36,0,.89)', weight:1, dashArray:'1,5', fillColor:'#d11e3f', fillOpacity:.09}, onEachFeature:(f, l) => l.bindPopup(table([title('Nombre (ZEC)', f.properties.nom), ['Superficie', fx(f.properties.area, 2, 'ha')], [link(f.properties.url, 'Decreto (BOA)')]]))}),
    zepa:L.geoJSON(P.zepa, {style:{pane:'prot', stroke:false, fillColor:'#ff9e17', fillOpacity:1}, onEachFeature:(f, l) => l.bindPopup(table([title('Nombre (Zepa)', f.properties.nom), [link(f.properties.url, 'Ficha DGA')]]))})
  };
});
const empresas = () => once('emp', async () => {
  const E = await getJSON('data/empresas.json', 'empresas');
  const icon = sphereIcon('emp', 24);
  const g = L.markerClusterGroup({showCoverageOnHover:false, maxClusterRadius:50,
    iconCreateFunction:c => { const n = c.getChildCount(), d = n < 10 ? 34 : n < 100 ? 44 : 56; return L.divIcon({className:'', iconSize:[d, d], html:`<div style="position:relative;width:${d}px;height:${d}px">${sphereSVG('emp', d)}<span class="clu" style="position:absolute;inset:0">${n}</span></div>`}); }});
  g.all = E.rows.map(r => { const m = L.marker([r[1], r[0]], {icon, keyboard:false});
    m.bindPopup(() => table([title('Empresa', r[2]), [esc(r[3])], title('Actividad', E.acts[r[4]])]));
    m.txt = (r[2] + ' ' + r[3] + ' ' + E.acts[r[4]]).toLowerCase(); return m; });
  g.addLayers(g.all); return g;
});

/* ================= Leyendas ================= */
const S = {ind:null, usosOff:new Set(), q:''};
const chk = (k, label, on) => `<label><input type="checkbox" data-k="${k}" ${on ? 'checked' : ''}> ${label}</label>`;
const boxes = k => `<table>${CL[k].cls.map(c => `<tr><td class="s"><span class="box" style="background:${c[1]}"></span></td><td>${esc(c[2])}</td></tr>`).join('')}</table>`;
const spheres = (k, labels, sizes = SIZES, glyph) => `<div class="spheres">${labels.map((t, i) => `<div>${sphereSVG(k, Math.round(sizes[i] * .55), glyph)}${t}</div>`).join('')}</div>`;
const indBlock = keys => keys.map(k => `<p>${chk('i-' + k, CL[k].name, S.ind === k)}${S.ind === k ? boxes(k) : ''}</p>`).join('');
/* Cuadrante feminidad / vejez (misma idea que la leyenda original) */
const PERSON = {
  joven:'<circle cx="50" cy="29" r="8"/><path d="M41 40h18l-2 24h-3v20h-3V66h-2v18h-3V64h-3z"/>',
  jovenF:'<circle cx="50" cy="29" r="8"/><path d="M50 39 63 67h-7v17h-3V67h-6v17h-3V67h-7z"/>',
  mayor:'<circle cx="45" cy="29" r="8"/><path d="M38 40h15l4 6-3 20h-3v18h-3V68h-2v16h-3V66h-3z"/><path d="M58 48l5 3v33" fill="none" stroke-width="3" stroke-linecap="round"/>',
  mayorF:'<circle cx="45" cy="29" r="8"/><path d="M44 39 57 67h-7v17h-3V67h-5v17h-3V67h-6z"/><path d="M58 48l5 3v33" fill="none" stroke-width="3" stroke-linecap="round"/>'
};
const quadrant = () => {
  const cell = (k, x, y, g, c) => `<svg x="${x}" y="${y}" width="72" height="72" viewBox="0 0 100 100">${sphereSVG(k, 100).replace(/^<svg[^>]*>|<\/svg>$/g, '')}<g fill="${c}" stroke="${c}">${PERSON[g]}</g></svg>`;
  return `<svg viewBox="0 0 250 222" width="236" role="img" aria-label="Clasificación según índice de feminidad y porcentaje de vejez" style="display:block;margin:4px auto 0;font-family:Georgia,serif">
    <rect x="34" y="22" width="180" height="170" fill="none" stroke="#bbb"/><path d="M124 22v170M34 107h180" stroke="#bbb"/>
    ${cell('Masculina-Envejecida', 43, 35, 'mayor', '#245c16')}${cell('Femenina-Envejecida', 133, 35, 'mayorF', '#1a3d86')}
    ${cell('Masculina-Joven', 43, 120, 'joven', '#2f6b1d')}${cell('Femenina-Joven', 133, 120, 'jovenF', '#243f7a')}
    <text x="124" y="12" text-anchor="middle" font-size="11" fill="#333">100</text><path d="M119 15h10l-5 8z" fill="#333"/>
    <text x="14" y="111" font-size="12" fill="#333">x</text><path d="M24 102v10l9-5z" fill="#333"/>
    <text x="124" y="210" text-anchor="middle" font-size="11" fill="#444" letter-spacing=".5">− ÍNDICE DE FEMINIDAD +</text>
    <text transform="translate(232 107) rotate(-90)" text-anchor="middle" font-size="11" fill="#444" letter-spacing=".5">− PORCENTAJE DE VEJEZ +</text>
  </svg>`;
};
const LEG = {
  'administrativo':() => `<p>${chk('pob', 'Tamaño de la población', true)}<small>con los nombres de municipio</small>${spheres('pob', ['50 hab', '500 hab', '1.500 hab', '5.000 hab'])}</p>${indBlock(['dens'])}`,
  'usos-del-suelo':() => { const U = memo.usosL?.U; if (!U) return ''; return `<p>${chk('usos', 'Usos del Suelo', true)}</p><small>Pulsa una clase para ocultarla o mostrarla.</small>` +
    U.label.map((t, i) => `<button class="uso ${S.usosOff.has(i) ? 'off' : ''}" data-c="${i}" aria-pressed="${!S.usosOff.has(i)}"><span class="box" style="background:${USO_COL[i]}"></span><span>${esc(t)}</span><em>${fx(U.ha[i], 2, 'ha')}</em></button>`).join(''); },
  'zonas-de-proteccion':() => `<p>${chk('zepa', 'Zonas de Especial Protección<br>para las Aves (ZEPA)', true)}<br><span class="box" style="background:#ff9e17"></span></p><p>${chk('zec', 'Zona de Especial<br>Conservación (ZEC)', true)}<br><span class="box" style="background:rgba(209,30,63,.09);border:1px dashed #b52400"></span></p><p>${chk('prio', 'Áreas Prioritarias', true)}<br><span class="box" style="background:rgba(255,47,54,.17)"></span></p>`,
  'empresas':() => `<p>${chk('emp', 'Empresas Fedivalca', true)}</p>${spheres('emp', ['Empresa', 'Agrupación'], [24, 56])}<p><input type="search" id="empq" placeholder="Filtrar: bodega, transporte, Épila…" value="${esc(S.q)}" aria-label="Filtrar empresas"><small id="empn"></small></p>`,
  'turismo':() => `<p>${chk('plzSin', 'Sin plazas de turismo', true)}<br>${chk('plzCon', 'Con plazas de turismo', true)}${spheres('con', ['Sin camas turísticas', '0 - 50', '51 - 100', '101 - 270'], SIZES, BED)}</p><p>${chk('i-est_t', 'Establecimientos turísticos', S.ind === 'est_t')}${S.ind === 'est_t' ? boxes('est_t') : ''}</p>`,
  'indices-vejez-feminidad':() => quadrant() + spheres('gris', ['≥ 50 hab', '≥ 500 hab', '≥ 1.500 hab', '≥ 5.000 hab']) +
    `<p class="cls">${Object.keys(LY.cls).map(k => `<label><input type="checkbox" data-k="cls-${k}" ${shown.has('cls-' + k) ? 'checked' : ''}> ${sphereSVG(k, 16)} Población: ${k}</label>`).join('<br>')}</p>${indBlock(['fem', 'juv', 'vej', 'env'])}`,
  'indices-poblacion-activa':() => indBlock(['dgl', 'dma', 'djo', 'rem', 'est'])
};
const DEFAULT = {
  'administrativo':{on:['munGroup', 'com', 'nuc', 'pob'], ind:null},
  'usos-del-suelo':{on:['munGroup', 'usos', 'nuc', 'com'], ind:null},
  'zonas-de-proteccion':{on:['munGroup', 'prio', 'zec', 'zepa', 'nuc', 'com'], ind:null},
  'empresas':{on:['munGroup', 'com', 'nuc', 'emp'], ind:null},
  'turismo':{on:['munGroup', 'com', 'nuc', 'plzCon', 'plzSin'], ind:'est_t'},
  'indices-vejez-feminidad':{on:['munGroup', 'com', 'nuc', ...Object.keys(GRAD).filter(k => k.includes('-')).map(k => 'cls-' + k)], ind:null},
  'indices-poblacion-activa':{on:['munGroup', 'com'], ind:'est'}
};

/* ================= Aragón y mapa de ubicación ================= */
async function addAragon(){
  const [A, U] = await Promise.all([fetch('data/aragon.json').then(r => r.json()), fetch('data/ubicacion.json').then(r => r.json())]);
  const attribution = 'Límites: click_that_hood';
  const prov = L.geoJSON(A.provincias, {interactive:false, attribution, style:{pane:'arag', color:'#7a7a7a', weight:1.2, dashArray:'6 5', fill:false}});
  const lim = L.geoJSON(A.aragon, {interactive:false, style:{pane:'arag', color:'#2c2c2c', weight:2.4, fillColor:'#f4f4f4', fillOpacity:.6}});
  const lbls = A.provincias.features.map(f => L.marker([f.properties.lbl[1], f.properties.lbl[0]], {interactive:false, keyboard:false, icon:L.divIcon({className:'', iconSize:[0, 0]})})
    .bindTooltip(esc(f.properties.nom), {permanent:true, direction:'center', className:'plbl'}));
  LY.ar = L.layerGroup([lim]).addTo(map);
  LY.prov = L.layerGroup([prov, ...lbls]).addTo(map);
  const AB = lim.getBounds();
  /* Mapa de ubicación con el encuadre actual dibujado encima */
  LY.mountLocator = () => control('topright', 'locwrap' + (MOBILE ? ' closed' : ''), d => {
    d.innerHTML = `<div class="loc"><div class="loc-h"><span>Situación</span><button aria-label="Cerrar mapa de ubicación" title="Cerrar">×</button></div>
      <div class="loc-map" title="Ver todo Aragón">${U.svg.replace('</svg>', '<rect class="view" fill="rgba(254,192,7,.15)" stroke="#e0a800" stroke-width="1.6" rx="1"/></svg>')}</div>
      <div class="loc-leg"><span><i style="background:#d7263d"></i>FEDIVALCA</span><span><i style="background:#c9c9c9;border:1px solid #2c2c2c"></i>Aragón</span></div></div>
      <button class="loc-open" aria-label="Abrir mapa de ubicación" title="Mapa de ubicación"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/></svg></button>`;
    d.querySelector('.loc-h button').onclick = () => d.classList.add('closed');
    d.querySelector('.loc-open').onclick = () => { d.classList.remove('closed'); drawView(); };
    d.querySelector('.loc-map').onclick = () => { moved = true; map.fitBounds(AB, {padding:[20, 20]}); };
    const rect = d.querySelector('rect.view'), [X0, , , Y1] = U.bbox;
    const P = (lng, lat) => [(lng - X0) * U.k * U.s, (Y1 - lat) * U.s];
    function drawView(){
      const b = map.getBounds(), [x0, y0] = P(b.getWest(), b.getNorth()), [x1, y1] = P(b.getEast(), b.getSouth());
      const w = Math.max(x1 - x0, 4), hgt = Math.max(y1 - y0, 4), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      rect.setAttribute('x', (cx - w / 2).toFixed(1)); rect.setAttribute('y', (cy - hgt / 2).toFixed(1));
      rect.setAttribute('width', w.toFixed(1)); rect.setAttribute('height', hgt.toFixed(1));
    }
    map.on('moveend', drawView); setTimeout(drawView, 0);
  });
}

/* ================= Gestión de capas ================= */
const shown = new Set();
const layerOf = k => k.startsWith('cls-') ? LY.cls[k.slice(4)] : k === 'usos' ? memo.usosL : ['prio', 'zec', 'zepa'].includes(k) ? memo.protL?.[k] : k === 'emp' ? memo.empL : LY[k];
function show(k, on){
  if (k.startsWith('i-')){ S.ind = on ? k.slice(2) : null; applyInd(); renderLegend(); return; }
  const l = layerOf(k); if (!l) return;
  if (on){ l.addTo(map); shown.add(k); } else { map.removeLayer(l); shown.delete(k); }
  if (k === 'pob' || k.startsWith('cls-')) syncNames();
}
function applyInd(){ if (S.ind){ LY.ind.setStyle(LY.ind.options.style); LY.ind.addTo(map); } else map.removeLayer(LY.ind); }
/* Los nombres de municipio van con las esferas de población: aparecen y desaparecen con ellas */
function syncNames(){
  const on = [...shown].some(k => k === 'pob' || k.startsWith('cls-'));
  on ? LY.lbl.addTo(map) : map.removeLayer(LY.lbl);
}
function setLayersControl(id){
  if (layersCtl) map.removeControl(layersCtl);
  const sw = (c, extra = '') => `<i class="lc" style="background:${c};${extra}"></i>`;
  /* Mapas de fondo: solo donde se pueden cargar teselas externas (GitHub Pages); en la vista previa de Claude están bloqueadas */
  const bases = {};
  if (/github\.io$|^localhost$|^127\./.test(location.hostname)){
    const none = L.layerGroup().addTo(map);
    bases['Sin fondo'] = none;
    bases['Fondo gris'] = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', {maxZoom:16, attribution:'Fondo: Esri'});
    bases['OpenStreetMap'] = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom:19, attribution:'© OpenStreetMap'});
  }
  layersCtl = L.control.layers(bases, {
    /* De mayor a menor: Aragón > provincias > comarcas > municipios > núcleos */
    ...(LY.ar ? {[`${sw('#f4f4f4', 'border:2px solid #2c2c2c')} Aragón`]:LY.ar,
                 [`${sw('transparent', 'border:1.5px dashed #7a7a7a')} Provincias`]:LY.prov} : {}),
    [`${sw('transparent', 'border:2px solid #f3d331')} Comarcas`]:LY.com,
    [`${sw('rgba(171,171,171,.25)', 'border:2px dotted #ababab')} Municipios`]:LY.munGroup,
    [`${sw('#989898')} Núcleos de población`]:LY.nuc
  }, {collapsed:true, position:'topright'}).addTo(map);
}

async function go(id){
  if (!DEFAULT[id]) id = 'administrativo';
  if (id === active) return;
  active = id;
  document.querySelectorAll('#menu a').forEach(a => { if (a.dataset.id === id){ a.setAttribute('aria-current', 'page'); a.scrollIntoView({inline:'center', block:'nearest'}); } else a.removeAttribute('aria-current'); });
  arrows();
  document.title = SECTIONS.find(s => s[0] === id)[1] + ' · FEDIVALCA';
  map.closePopup();
  [...shown].forEach(k => show(k, false)); [LY.ind, LY.nuc, LY.munGroup, LY.com, LY.lbl].forEach(l => map.removeLayer(l));
  try{
    if (id === 'usos-del-suelo') memo.usosL = await usos();
    if (id === 'zonas-de-proteccion') memo.protL = await proteccion();
    if (id === 'empresas') memo.empL = await empresas();
  }catch(e){ $('legend').innerHTML = '<p>No se han podido cargar los datos de esta sección.</p>'; return; }
  if (active !== id) return;
  /* La agrupación de empresas necesita zoom entero; el resto usa medios niveles para encajar mejor */
  const snap = id === 'empresas' ? 1 : .5; map.options.zoomSnap = map.options.zoomDelta = snap;
  if (snap === 1 && map.getZoom() % 1) map.setZoom(Math.floor(map.getZoom()), {animate:false});
  S.ind = DEFAULT[id].ind;
  LY.nuc.setStyle(LY.nuc.options.style);
  DEFAULT[id].on.forEach(k => show(k, true)); applyInd();
  renderLegend();
}
function renderLegend(){ $('legend').innerHTML = LEG[active]() + `<p class="howto"><button type="button" data-memo="${SEC_CARD[active]}">ⓘ Cómo se calcula</button></p>`; if (active === 'empresas') filterEmp(); }
function filterEmp(){
  const g = memo.empL; if (!g) return; const q = S.q.trim().toLowerCase();
  const sel = q ? g.all.filter(m => q.split(/\s+/).every(w => m.txt.includes(w))) : g.all;
  g.clearLayers(); g.addLayers(sel);
  if ($('empn')) $('empn').textContent = q ? `${nf(sel.length, 0)} de ${nf(g.all.length, 0)} empresas` : `${nf(g.all.length, 0)} empresas`;
}

/* ================= Eventos ================= */
$('legend').addEventListener('change', e => {
  const k = e.target.dataset.k; if (k) show(k, e.target.checked);
});
let t; $('legend').addEventListener('input', e => { if (e.target.id === 'empq'){ S.q = e.target.value; clearTimeout(t); t = setTimeout(filterEmp, 200); } });
$('legend').addEventListener('click', e => {
  const b = e.target.closest('.uso'); if (!b) return; const c = +b.dataset.c;
  S.usosOff.has(c) ? S.usosOff.delete(c) : S.usosOff.add(c);
  b.classList.toggle('off'); b.setAttribute('aria-pressed', !S.usosOff.has(c)); memo.usosL.setStyle(memo.usosL.options.style);
});
/* ================= Buscador de municipios ================= */
const fold = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const HKEY = 'fedivalca-busquedas';
const getHist = () => { try { return JSON.parse(localStorage.getItem(HKEY)) || []; } catch(e){ return []; } };
const setHist = a => { try { localStorage.setItem(HKEY, JSON.stringify(a.slice(0, 6))); } catch(e){} };
const CLOCK = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
const PIN = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>';
let sugItems = [], sugSel = -1;
/* Resalta lo escrito aunque el nombre lleve tilde: se compara sin tildes, letra a letra */
function mark(name, q){
  const fn = fold(name), i = fn.indexOf(q); if (!q || i < 0) return esc(name);
  return esc(name.slice(0, i)) + '<mark>' + esc(name.slice(i, i + q.length)) + '</mark>' + esc(name.slice(i + q.length));
}
function showSugg(){
  const q = fold($('q').value), box = $('sugg'), all = BASE.municipios.features.map(f => f.properties);
  let html = '';
  if (!q){
    const hist = getHist().map(n => all.find(p => p.mun === n)).filter(Boolean);
    sugItems = hist;
    if (hist.length) html = `<li class="hd" role="presentation">Búsquedas recientes<button type="button" data-clear>Borrar</button></li>` +
      hist.map((p, i) => `<li role="option" id="sg${i}" data-i="${i}" aria-selected="${i === sugSel}">${CLOCK}<span>${esc(p.mun)}</span><small>${esc(p.com)}</small></li>`).join('');
    else { box.hidden = true; $('q').setAttribute('aria-expanded', 'false'); return; }
  } else {
    /* Primero los que empiezan por lo escrito, luego los que lo contienen */
    sugItems = all.filter(p => fold(p.mun).includes(q)).sort((a, b) => (fold(b.mun).startsWith(q) - fold(a.mun).startsWith(q)) || a.mun.localeCompare(b.mun, 'es')).slice(0, 8);
    html = sugItems.length ? sugItems.map((p, i) => `<li role="option" id="sg${i}" data-i="${i}" aria-selected="${i === sugSel}">${PIN}<span>${mark(p.mun, q)}</span><small>${esc(p.com)}</small></li>`).join('')
      : '<li class="none" role="presentation">Ningún municipio coincide</li>';
  }
  box.innerHTML = html; box.hidden = false; $('q').setAttribute('aria-expanded', 'true');
}
function pickMun(p){
  const f = BASE.municipios.features.find(x => x.properties === p); if (!f) return;
  setHist([p.mun, ...getHist().filter(n => n !== p.mun)]);
  $('q').value = p.mun; $('sugg').hidden = true; $('q').setAttribute('aria-expanded', 'false'); $('q').blur();
  const l = LY.mun.getLayers().find(x => x.feature === f);
  map.fitBounds(l.getBounds(), {maxZoom:13, paddingTopLeft:[isMob() ? 20 : 300, 20]});
  const hl = L.geoJSON(f, {interactive:false, style:{pane:'com', color:'#fec007', weight:4, fill:false}}).addTo(map);
  setTimeout(() => map.removeLayer(hl), 2600);
  L.popup({maxHeight:400}).setLatLng(p.pt ? [p.pt[1], p.pt[0]] : l.getBounds().getCenter()).setContent(pop.mun(p)).openOn(map);
}
$('q').addEventListener('input', () => { sugSel = -1; showSugg(); });
$('q').addEventListener('focus', () => { sugSel = -1; showSugg(); });
$('q').addEventListener('keydown', e => {
  const n = sugItems.length;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp'){ if (!n) return; e.preventDefault(); sugSel = (sugSel + (e.key === 'ArrowDown' ? 1 : -1) + n) % n; showSugg(); $('sg' + sugSel)?.scrollIntoView({block:'nearest'}); $('q').setAttribute('aria-activedescendant', 'sg' + sugSel); }
  else if (e.key === 'Enter'){ e.preventDefault(); const p = sugItems[sugSel >= 0 ? sugSel : 0]; if (p) pickMun(p); }
  else if (e.key === 'Escape'){ $('sugg').hidden = true; $('q').setAttribute('aria-expanded', 'false'); }
});
$('sugg').addEventListener('mousedown', e => e.preventDefault());
$('sugg').addEventListener('click', e => {
  if (e.target.closest('[data-clear]')){ setHist([]); showSugg(); return; }
  const li = e.target.closest('li[data-i]'); if (li) pickMun(sugItems[+li.dataset.i]);
});
$('q').addEventListener('blur', () => setTimeout(() => { $('sugg').hidden = true; $('q').setAttribute('aria-expanded', 'false'); }, 120));
map.on('zoomend', () => {
  const z = map.getZoom(), el = map.getContainer(), c = el.classList; c.toggle('far', z < 9.5); c.toggle('mid', z < 10.5); c.toggle('near', z >= 8.5);
  /* En pantallas pequeñas (zoom bajo) las esferas se reducen para no taparse */
  el.style.setProperty('--k', z >= 8.5 ? 1 : Math.max(.35, 2 ** ((z - 8.5) * 2)).toFixed(2));
});
addEventListener('hashchange', () => go(location.hash.slice(1)));

/* ================= Memoria (panel sobre el mismo mapa) ================= */
const SEC_CARD = {'administrativo':'pob', 'usos-del-suelo':'usos', 'zonas-de-proteccion':'prot', 'empresas':'emp', 'turismo':'tur', 'indices-vejez-feminidad':'demo', 'indices-poblacion-activa':'act'};
const COM_COL = {'Valdejalón':'#fec007', 'Campo de Cariñena':'#f6dd8c', 'Comarca Central':'#b9bdc4'};
const PERF_COL = {'Masculina-Joven':'#a8f7af', 'Masculina-Envejecida':'#00ac0f', 'Femenina-Joven':'#b0ccfc', 'Femenina-Envejecida':'#125ee3'};
const MIDX = {
  demo:[['fem','Mujeres por cada 100 hombres.','mujeres ÷ hombres × 100'],['juv','Menores de 16 años frente a mayores de 64.','población < 16 ÷ población > 64 × 100'],
        ['vej','Población envejecida frente a la joven: > 100 riesgo moderado, > 200 grave, > 300 terminal.',''],['env','Mayores de 64 años frente a menores de 20.','población > 64 ÷ población < 20 × 100']],
  act:[['est','Cuanto más alto, mayor peso de la población activa.',''],['rem','Cuanto más alto, más asegurado el relevo generacional.',''],
       ['djo','Menores de 15 años sobre la población de 15 a 64.','población < 15 ÷ población 15–64 × 100'],['dma','Mayores de 64 sobre la población de 15 a 64.','población ≥ 65 ÷ población 15–64 × 100'],
       ['dgl','Menores de 15 y mayores de 64 sobre la de 15 a 64.','(población < 15 + ≥ 65) ÷ población 15–64 × 100']]
};
const memoIdx = {demo:'vej', act:'est'};
let M = null, memoCur = null, memoT = null, memoHold = false;
const mbars = rows => `<div class="mbars">${rows.map(([t, v, max, col, lbl]) => `<div><span>${esc(t)}</span><em>${lbl ?? nf(v, 0)}</em><u><i style="width:${Math.max(2, v / max * 100)}%;background:${col}"></i></u></div>`).join('')}</div>`;
const mclass = (k, cnt) => mbars(CL[k].cls.map((c, i) => [c[2], cnt[i], Math.max(...cnt), c[1], cnt[i] + ' mun.']));
const fig = (v, t) => `<div class="mfig"><b>${v}</b><span>${t}</span></div>`;
const midx = g => `<p>Toca un índice para verlo en el mapa. Mediana municipal y valor más alto.</p><table class="midx"><thead><tr><th>Índice</th><th>Mediana</th></tr></thead><tbody>${MIDX[g].map(([k, d, f]) =>
  `<tr data-k="${k}" data-g="${g}" tabindex="0" class="${memoIdx[g] === k ? 'sel' : ''}"><td><b>${esc(CL[k].name)}</b><small>${esc(d)}${f ? ' · ' + esc(f) : ''}</small><small>Máximo: ${esc(M.idx[k].max[0])} (${fx(M.idx[k].max[1], 2)})</small></td><td class="n">${fx(M.idx[k].med, 2)}</td></tr>`).join('')}</tbody></table>`;
/* Cada ficha: una cifra y la sección del visor que la muestra */
const CARDS = [
  {k:'ambito', sec:'administrativo', ind:() => null, s:'Ámbito', h:'Tres comarcas y 34 municipios en el centro de la provincia de Zaragoza',
   b:() => fig(fx(M.km2, 2), 'km² de territorio') + `<p>Términos municipales completos de Valdejalón y Campo de Cariñena y tres municipios de la Comarca Central.</p>` +
     mbars(Object.entries(M.com).map(([c, v]) => [c, v.km2, M.km2, COM_COL[c], `${v.n} mun. · ${fx(v.km2, 2, 'km²')}`]))},
  {k:'pob', sec:'administrativo', ind:() => null, s:'Población', h:'La población se concentra en pocos municipios',
   b:() => fig(nf(M.hab, 0), 'habitantes') + `<p>${esc(M.big[0][0])}, ${esc(M.big[1][0])} y ${esc(M.big[2][0])} reúnen el ${fx((M.big[0][1] + M.big[1][1] + M.big[2][1]) / M.hab * 100, 1)} % de la población. La mitad de los municipios no llega a ${nf(M.med_hab, 0)} habitantes.</p><div class="mform">Esferas por <em>clases de tamaño</em>: 50, 500, 1.500 y 5.000 habitantes.</div>`},
  {k:'dens', sec:'administrativo', ind:() => 'dens', s:'Densidad', h:'Un territorio poco denso, con contrastes fuertes',
   b:() => fig(fx(M.hab / M.km2, 2), 'hab/km² en el conjunto') + `<p>Va de ${fx(M.idx.dens.min[1], 2, 'hab/km²')} en ${esc(M.idx.dens.min[0])} a ${fx(M.idx.dens.max[1], 2, 'hab/km²')} en ${esc(M.idx.dens.max[0])}.</p><div class="mform"><em>Densidad</em> = habitantes ÷ superficie (km²)</div>` + mclass('dens', M.idx.dens.cnt)},
  {k:'usos', sec:'usos-del-suelo', ind:() => null, s:'Usos del suelo', h:'El secano domina el paisaje',
   b:() => fig(fx(M.usos.top[0][2], 1) + ' %', esc(M.usos.top[0][0].toLowerCase())) + `<p>${M.usos.n} clases de ocupación del suelo. Las seis mayores cubren el ${fx(M.usos.top.slice(0, 6).reduce((a, r) => a + r[2], 0), 1)} % del territorio. Superficies recalculadas desde la geometría.</p>` +
     mbars(M.usos.top.slice(0, 6).map(r => [r[0], r[2], M.usos.top[0][2], USO_COL[r[3]], fx(r[2], 1) + ' %']))},
  {k:'prot', sec:'zonas-de-proteccion', ind:() => null, s:'Zonas de protección', h:'Red Natura 2000 sobre las sierras y los ríos',
   b:() => fig(M.prot.zepa.length + M.prot.zec, 'espacios protegidos') + `<p>${M.prot.zepa.length} ZEPA (${M.prot.zepa.map(esc).join(', ')}) y ${M.prot.zec} ZEC, además de ${M.prot.prio} área prioritaria para la avifauna.</p>`},
  {k:'emp', sec:'empresas', ind:() => null, s:'Empresas', h:'Un tejido de pequeña empresa y servicios',
   b:() => fig(nf(M.emp.n, 0), `empresas en ${nf(M.emp.epi, 0)} epígrafes de actividad`) + `<p>La actividad más repetida es el alquiler de locales, seguida de bares y de la pequeña construcción. En el mapa se agrupan por cercanía; usa el filtro de la leyenda para buscar una actividad.</p>` +
     mbars(M.emp.top.slice(0, 5).map(r => [r[0], r[1], M.emp.top[0][1], '#2c2c2c']))},
  {k:'tur', sec:'turismo', ind:() => 'est_t', s:'Turismo', h:'La oferta turística llega a dos de cada tres municipios',
   b:() => fig(nf(M.tur.plz, 0), `plazas en ${M.tur.est} establecimientos`) + `<p>${M.tur.mun_con} de ${M.n} municipios tienen oferta. ${esc(M.tur.top[0][0])} concentra ${nf(M.tur.top[0][1], 0)} plazas.</p>` +
     mbars(M.tur.tipos.filter(t => t[1]).map(t => [t[0], t[1], Math.max(...M.tur.tipos.map(x => x[1])), '#2979b9']))},
  {k:'perfil', sec:'indices-vejez-feminidad', ind:() => null, s:'Perfil de la población', h:'Predomina una población masculina',
   b:() => fig(fx(M.muj / M.hom * 100, 2), 'mujeres por cada 100 hombres') + `<p>Cada municipio se clasifica cruzando su índice de feminidad con su porcentaje de vejez, como en el cuadrante de la leyenda.</p>` +
     mbars(Object.entries(PERF_COL).map(([k, c]) => [k.replace('-', ' · '), M.cls[k] || 0, Math.max(...Object.values(M.cls)), c, (M.cls[k] || 0) + ' mun.']))},
  {k:'demo', sec:'indices-vejez-feminidad', ind:() => memoIdx.demo, s:'Índices demográficos', h:'Casi todo el territorio está envejecido',
   b:() => fig(M.idx.vej.n100, `de ${M.n} municipios con índice de vejez ≥ 100`) + midx('demo')},
  {k:'act', sec:'indices-poblacion-activa', ind:() => memoIdx.act, s:'Población activa', h:'El relevo generacional no está asegurado en la mayoría',
   b:() => fig(M.n - M.idx.rem.n100, `de ${M.n} municipios con reemplazo &lt; 100`) + midx('act')}
];
async function memoStep(k){
  if (k === memoCur) return; memoCur = k;
  const c = CARDS.find(x => x.k === k), i = CARDS.indexOf(c);
  document.querySelectorAll('.mcard').forEach(e => e.classList.toggle('on', e.dataset.k === k));
  $('memoPos').textContent = `${i + 1} de ${CARDS.length} · ${c.s}`;
  await go(c.sec); if (active !== c.sec || memoCur !== k) return;
  history.replaceState(null, '', '#' + c.sec);
  S.ind = c.ind(); applyInd(); renderLegend();
}
async function openMemo(k){
  if (!M){ try { M = await fetch('data/memoria.json').then(r => { if (!r.ok) throw 0; return r.json(); }); } catch(e){ return; }
    $('memoCards').innerHTML = CARDS.map(c => `<article class="mcard" data-k="${c.k}"><small>${c.s}</small><h2>${c.h}</h2>${c.b()}</article>`).join('');
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !memoHold){ clearTimeout(memoT); memoT = setTimeout(() => memoStep(e.target.dataset.k), 220); } }),
      {root:$('memoScroll'), rootMargin:'-20% 0px -65% 0px'});
    document.querySelectorAll('.mcard').forEach(c => io.observe(c)); }
  const m = $('memo'); m.classList.add('open'); m.setAttribute('aria-hidden', 'false'); $('memoBtn').setAttribute('aria-expanded', 'true');
  if (isMob() && !$('legHead').parentElement.classList.contains('collapsed')) $('legHead').click();
  const target = k || SEC_CARD[active] || 'ambito';
  memoHold = true; const el = document.querySelector(`.mcard[data-k="${target}"]`);
  $('memoScroll').style.scrollBehavior = 'auto'; $('memoScroll').scrollTop = el.offsetTop - 70; $('memoScroll').style.scrollBehavior = '';
  memoCur = null; await memoStep(target); setTimeout(() => { memoHold = false; }, 500);
  if (!moved) setTimeout(fitAll, 320);
}
function closeMemo(){
  const m = $('memo'); m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); $('memoBtn').setAttribute('aria-expanded', 'false');
  if (!moved) setTimeout(fitAll, 320);
}
$('memoBtn').onclick = () => $('memo').classList.contains('open') ? closeMemo() : openMemo();
$('memoClose').onclick = closeMemo;
addEventListener('keydown', e => { if (e.key === 'Escape' && $('memo').classList.contains('open')) closeMemo(); });
$('legend').addEventListener('click', e => { const b = e.target.closest('[data-memo]'); if (b) openMemo(b.dataset.memo); });
const pickIdx = e => {
  const tr = e.target.closest('tr[data-k]'); if (!tr) return; e.preventDefault();
  const g = tr.dataset.g; memoIdx[g] = tr.dataset.k;
  tr.parentElement.querySelectorAll('tr').forEach(r => r.classList.toggle('sel', r === tr));
  if (memoCur === g){ S.ind = memoIdx[g]; applyInd(); renderLegend(); } else { memoHold = true; memoCur = null; memoStep(g).then(() => setTimeout(() => { memoHold = false; }, 400)); }
};
$('memoCards').addEventListener('click', pickIdx);
$('memoCards').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') pickIdx(e); });


/* ================= Arranque ================= */
(async () => {
  try { BASE = await getJSON('data/base.json', 'cartografía'); }
  catch(e){ $('legend').innerHTML = '<p>No se ha podido cargar la cartografía.</p>'; return; }
  buildBase();
  try { await addAragon(); } catch(e){ /* la capa de Aragón es complementaria */ }
  setLayersControl(); LY.mountLocator?.(); fitAll(); map.fire('zoomend');
  await go(location.hash.slice(1));
})();
}
