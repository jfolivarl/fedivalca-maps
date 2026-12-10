/**
 * Visor cartográfico de FEDIVALCA
 * ------------------------------------------------------------------------
 * Proyecto : Diseño de contenido cartográfico y visor web para la Estrategia
 *            de Desarrollo Local LEADER 2023-2027 de FEDIVALCA.
 * Entidad  : FEDIVALCA, Asociación para el Desarrollo Integral de Valdejalón
 *            y Campo de Cariñena. Grupo de Acción Local (GAL) formado por
 *            ADIVAL (Valdejalón) y ADICCA (Campo de Cariñena, Botorrita,
 *            Jaulín y Mozota).
 * Programa : LEADER, Plan Estratégico de la PAC 2023-2027, cofinanciado por
 *            el FEADER y el Gobierno de Aragón.
 * Autor    : Juan Felipe Olivar Londoño · Consultoría territorial
 *
 * Datos    : capas municipales, comarcales y temáticas elaboradas para el
 *            GAL en QGIS y exportadas a JSON (carpeta data/). La simbología y
 *            los intervalos de clase son los del proyecto QGIS original.
 * Librerías: Leaflet 1.9.4 y Leaflet.markercluster 1.5.3.
 *
 * Organización del archivo
 *   1. Utilidades y formato de cifras
 *   2. Simbología (clases, colores y esferas)
 *   3. Menú de secciones
 *   4. Mapa, paneles y controles
 *   5. Carga de datos
 *   6. Ventanas de información
 *   7. Capas base y capas temáticas
 *   8. Leyendas
 *   9. Aragón y mapa de situación
 *  10. Gestión de secciones y capas
 *  11. Buscador de municipios
 *  12. Memoria metodológica
 *  13. Arranque
 */
(() => {
'use strict';

/* ======================================================================
   1. Utilidades y formato de cifras
   ====================================================================== */

const $ = id => document.getElementById(id);

/** Pantallas compactas: móvil en vertical o cualquier pantalla de poca altura. */
const COMPACT_QUERY = '(max-width:700px), (max-height:500px)';
const isCompact = () => matchMedia(COMPACT_QUERY).matches;
const COMPACT = isCompact();

/**
 * Factor de escala de la interfaz definido en CSS (--ui): 1 en pantallas
 * normales y mayor en 2K, 4K y televisores. Se usa para que las esferas,
 * las etiquetas y los márgenes del mapa crezcan en proporción.
 */
const UI = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui')) || 1;

/** Escapa texto procedente de los datos antes de insertarlo como HTML. */
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

/** Separa los miles con punto (formato español también para números de 4 cifras). */
const thousands = s => s.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** Recuentos: sin ceros decimales sobrantes (7.983 · 2.576). */
function nf(v, d = 2) {
  if (v == null || v === '') return '';
  const [int, dec = ''] = Math.abs(Number(v)).toFixed(d).split('.');
  const trimmed = dec.replace(/0+$/, '');
  return (Number(v) < 0 ? '-' : '') + thousands(int) + (trimmed ? ',' + trimmed : '');
}

/**
 * Medidas: siempre con el mismo número de decimales y su unidad.
 * Criterio del visor: km² y hab/km² con 2, ha con 2, índices con 2 y % con 1.
 */
function fx(v, d, unit = '') {
  if (v == null || v === '') return '';
  const [int, dec] = Math.abs(Number(v)).toFixed(d).split('.');
  return (Number(v) < 0 ? '-' : '') + thousands(int) + (d ? ',' + dec : '') + (unit ? ' ' + unit : '');
}

/** Enlace externo seguro (solo http/https, siempre servido por https). */
const link = (url, text) => /^https?:\/\//i.test(url || '')
  ? `<a href="${esc(url.replace(/^http:/i, 'https:'))}" target="_blank" rel="noopener">${esc(text || url)}</a>`
  : esc(url);

/** Tabla de una ventana de información. Cada fila: [etiqueta, valor] o [contenido a dos columnas]. */
const table = rows => '<table>' + rows.filter(Boolean).map(r => r.length === 1
  ? `<tr><td colspan="2">${r[0]}</td></tr>`
  : `<tr><th scope="row">${esc(r[0])}</th><td class="n">${r[1]}</td></tr>`).join('') + '</table>';

const heading = (label, value) => [`<strong>${esc(label)}</strong><br>${esc(value)}`];

/** Normaliza texto para buscar sin distinguir tildes ni mayúsculas. */
const fold = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();


/* ======================================================================
   2. Simbología
   Intervalos y colores del proyecto QGIS original. Cada clase es
   [límite superior incluido, color, etiqueta de la leyenda].
   ====================================================================== */

const CLASSES = {
  dens:  {name: 'Densidad (hab/km²)', field: 'Densidad de población', cls: [
    [9.29, '#fef0d9', '2,34 - 9,29 hab/km²'], [19.06, '#fdcc8a', '9,29 - 19,06 hab/km²'], [32.15, '#fc8d59', '19,06 - 32,15 hab/km²'],
    [60.33, '#e34a33', '32,15 - 60,33 hab/km²'], [Infinity, '#b30000', '60,33 - 140,74 hab/km²']]},
  fem:   {name: 'Feminidad', field: 'Índice de feminidad', cls: [
    [90, '#f4f3f5', 'Bajo índice de feminidad (< 90,00)'], [99, '#e0e0e0', '90,00 - 99,00'], [Infinity, '#980043', '99,00 - 103,20']]},
  juv:   {name: 'Juventud', field: 'Índice de juventud', cls: [
    [50, '#e2f1dc', '0,00 - 50,00'], [100, '#7bc77c', '50,00 - 100,00'], [Infinity, '#00441b', '100,00 - 225,13']]},
  vej:   {name: 'Vejez', field: 'Índice de vejez', cls: [
    [100, '#fff5eb', '0,00 - 100,00'], [200, '#fdd2a5', '100,00 - 200,00'], [300, '#fd9243', '200,00 - 300,00'],
    [1859, '#df5005', '> 300,00'], [Infinity, '#7f2704', 'Sin población < 15 años']]},
  env:   {name: 'Envejecimiento', field: 'Índice de envejecimiento', cls: [
    [100, '#fef0d9', '0,00 - 100,00'], [200, '#fdcc8a', '100,00 - 200,00'], [300, '#fc8d59', '200,00 - 300,00'],
    [1024, '#e34a33', '> 300,00'], [Infinity, '#b30000', 'Sin población < 19 años']]},
  est:   {name: 'Estructura de la población activa', field: 'Índice de estructura de la población activa', cls: [
    [21.06, '#440154', 'Población activa sin estructura joven'], [41.94, '#3b528b', '21,05 - 41,94'], [55, '#21908d', '41,94 - 55,00'],
    [73.02, '#5dc963', '55,00 - 73,02'], [Infinity, '#fde725', '73,02 - 83,74']]},
  rem:   {name: 'Reemplazo de la actividad', field: 'Índice de reemplazo de la actividad', cls: [
    [33.34, '#f1eef6', '0,00 - 33,33'], [100, '#df65b0', '33,33 - 100,00'], [Infinity, '#980043', '100,00 - 125,00']]},
  djo:   {name: 'Dependencia de jóvenes', field: 'Índice de dependencia de jóvenes', cls: [
    [11.39, '#fcfbfd', '0,00 - 11,39'], [18.72, '#a39fcb', '11,39 - 18,72'], [Infinity, '#3f007d', '18,72 - 31,19']]},
  dma:   {name: 'Dependencia de mayores', field: 'Índice de dependencia de mayores', cls: [
    [50, '#f1f0f2', '0,00 - 50,00'], [100, '#a39fcb', '50,00 - 100,00'], [Infinity, '#3f007d', '100,00 - 104,00']]},
  dgl:   {name: 'Dependencia global', field: 'Índice de dependencia global', cls: [
    [50, '#f1f0f2', '0,00 - 50,00'], [100, '#a39fcb', '50,00 - 100,00'], [Infinity, '#3f007d', '100,00 - 104,00']]},
  est_t: {name: 'Establecimientos turísticos', cls: [
    [0, 'rgba(229,229,229,.61)', 'Sin establecimientos turísticos'], [1, '#d8e4f0', '1 establecimiento'], [2, '#73b2d8', '2 establecimientos'],
    [4, '#2979b9', '3 - 4 establecimientos'], [Infinity, '#08306b', '5 - 18 establecimientos']]}
};
const classOf = (key, value) => value == null ? null : CLASSES[key].cls.find(c => value <= c[0]);

/** Colores de usos del suelo, en el orden alfabético de las clases de data/usos.json. */
const LANDUSE_COLORS = ['#4de600', '#00a600', '#80ff00', '#ffe6a6', '#bffeb2', '#f2a600', '#a5e6e6', '#a6e600', '#ffff00', '#e4a100', '#cce64d', '#f2f24d',
  '#cc0000', '#e6004d', '#ff0000', '#ffcc4d', '#ffe64d', '#ffffa8', '#a5e54c', '#d96600', '#a800cf', '#ff4dff', '#b333e6'];

/** Nombres de clase que venían recortados o sin tilde en la capa original. */
const LANDUSE_NAMES = {
  'Terrenos principalmente agrícolas, pero con import': 'Terrenos principalmente agrícolas, con importantes espacios de vegetación natural',
  'Bosques de coniferas': 'Bosques de coníferas',
  'Cultivos anuales asociados con cultivos permanente': 'Cultivos anuales asociados con cultivos permanentes'
};

const TOURISM_TYPES = ['Hoteles, hostales y similares', 'Vivienda de turismo rural', 'Campings', 'Apartamentos turísticos', 'Vivienda de uso turístico'];

/**
 * Esferas con degradado radial: reproducen los iconos SVG del proyecto
 * original. Los degradados se definen una sola vez en <defs id="grads">.
 */
const GRADIENTS = {
  gris: ['#ffffff', '#9a9a9a'], pob: ['#dcfec6', '#5dc61a'], con: ['#ffffff', '#aeaeae'], sin: ['#ffffff', '#cccccc'], emp: ['#cfcfcf', '#262626'],
  'Femenina-Envejecida': ['#cfe0ff', '#125ee3'], 'Femenina-Joven': ['#ffffff', '#b0ccfc'],
  'Masculina-Envejecida': ['#dcffdf', '#00ac0f'], 'Masculina-Joven': ['#ffffff', '#a8f7af']
};
const PROFILES = Object.keys(GRADIENTS).filter(k => k.includes('-'));
const gradientId = key => 'g' + Object.keys(GRADIENTS).indexOf(key);
$('grads').innerHTML = Object.entries(GRADIENTS).map(([key, [from, to]]) =>
  `<radialGradient id="${gradientId(key)}" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></radialGradient>`).join('');

const BED_ICON = '<path transform="translate(26 30) scale(2)" d="M2 4h3v8h8V7h9a4 4 0 0 1 4 4v9h-3v-3H5v3H2zm7.5 1.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6z" fill="#3b3838"/>';
const sphereSVG = (key, size, glyph = '') =>
  `<svg class="sph" width="${size}" height="${size}" viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" fill="url(#${gradientId(key)})" stroke="#fff" stroke-opacity=".6" stroke-width="1.5"/>${glyph}</svg>`;
const sphereIcon = (key, size, glyph) => L.divIcon({className: '', iconSize: [size, size], html: sphereSVG(key, size, glyph)});

/** Diámetros de las cuatro clases de tamaño del proyecto original (px). */
const BASE_SIZES = [32.68, 49.65, 66.63, 83.6];
/** Diámetros en el mapa: reducidos en pantallas compactas y ampliados en pantallas grandes. */
const SIZES = BASE_SIZES.map(s => Math.round(s * (COMPACT ? .6 : UI)));
const populationSize = hab => SIZES[hab <= 500 ? 0 : hab <= 1500 ? 1 : hab <= 5000 ? 2 : 3];
const bedsSize = beds => SIZES[!beds ? 0 : beds <= 50 ? 1 : beds <= 100 ? 2 : 3];


/* ======================================================================
   3. Menú de secciones
   Carrusel horizontal: se desliza con el dedo, con las flechas (que pasan
   a la sección anterior o siguiente) o con el teclado.
   ====================================================================== */

const SECTIONS = [
  ['administrativo', 'Administrativo'], ['usos-del-suelo', 'Usos del Suelo'], ['zonas-de-proteccion', 'Zonas de Protección'],
  ['empresas', 'Empresas'], ['turismo', 'Turismo'], ['indices-vejez-feminidad', 'Índices (Vejez y Feminidad)'],
  ['indices-poblacion-activa', 'Índices (Población Activa)']
];
const menu = $('menu');
menu.innerHTML = SECTIONS.map(([id, label]) => `<li><a href="#${id}" data-id="${id}">${label}</a></li>`).join('');
const indicator = menu.appendChild(Object.assign(document.createElement('span'), {className: 'ink', ariaHidden: 'true'}));

/** Coloca la línea amarilla bajo la sección activa y habilita las flechas. */
function updateMenu() {
  const i = SECTIONS.findIndex(s => s[0] === active);
  $('prev').disabled = i <= 0;
  $('next').disabled = i === SECTIONS.length - 1;
  const current = menu.querySelector('a[aria-current=page]');
  if (!current) return;
  const pad = parseFloat(getComputedStyle(current).paddingLeft);
  indicator.style.left = (current.offsetLeft + pad) + 'px';
  indicator.style.width = (current.offsetWidth - 2 * pad) + 'px';
}
function stepSection(dir) {
  const next = SECTIONS[SECTIONS.findIndex(s => s[0] === active) + dir];
  if (next) location.hash = next[0];
}
$('prev').onclick = () => stepSection(-1);
$('next').onclick = () => stepSection(1);
addEventListener('resize', updateMenu);
document.fonts?.ready.then(updateMenu);
menu.addEventListener('keydown', e => {
  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
  const links = [...menu.querySelectorAll('a')];
  const target = links[links.indexOf(document.activeElement) + (e.key === 'ArrowRight' ? 1 : -1)];
  if (!target) return;
  e.preventDefault();
  target.focus();
  target.scrollIntoView({inline: 'center', block: 'nearest'});
});


/* ======================================================================
   4. Mapa, paneles y controles
   ====================================================================== */

/** true cuando el usuario ya ha movido el mapa: a partir de ahí no se reencuadra solo. */
let userMoved = false;

const map = L.map('map', {zoomControl: false, attributionControl: false, minZoom: 6, maxZoom: 18, zoomSnap: .5, zoomDelta: .5});

L.control.attribution({
  position: COMPACT ? 'bottomleft' : 'bottomright',
  prefix: '<strong>Autor: Juan Felipe Olivar Londoño</strong> · Leaflet · QGIS'
}).addTo(map);
L.control.zoom({position: 'topleft', zoomInTitle: 'Acercar', zoomOutTitle: 'Alejar'}).addTo(map)
  .getContainer().addEventListener('click', () => { userMoved = true; });

/** Crea un control propio de Leaflet a partir de una función que rellena su contenedor. */
function addControl(position, className, build) {
  const Control = L.Control.extend({
    onAdd() {
      const box = L.DomUtil.create('div', className);
      build(box);
      L.DomEvent.disableClickPropagation(box);
      L.DomEvent.disableScrollPropagation(box);
      return box;
    }
  });
  return new Control({position}).addTo(map);
}

addControl('topleft', 'leaflet-bar', box => {
  box.innerHTML = '<a href="#" role="button" title="Ver todo el territorio" aria-label="Ver todo el territorio"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></a>';
  box.firstChild.onclick = e => { e.preventDefault(); fitTerritory(); };
});
addControl('topleft', 'srch', box => {
  box.innerHTML = '<button title="Buscar municipio" aria-label="Buscar municipio"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.5-4.5"/></svg></button>'
    + '<input id="q" placeholder="Busca un municipio" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="sugg">'
    + '<ul class="sugg" id="sugg" role="listbox" hidden></ul>';
  box.firstChild.onclick = () => {
    box.classList.toggle('open');
    if (box.classList.contains('open')) box.querySelector('input').focus();
  };
});
addControl('topleft', 'legwrap', box => {
  box.innerHTML = '<div class="legend"><button class="legend-header" id="legHead" aria-expanded="true">Leyenda</button><div class="legend-content" id="legend"></div></div>';
});
L.control.scale({position: 'bottomleft', imperial: false, maxWidth: 150}).addTo(map);
addControl('bottomleft', 'm-norte', box => {
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', 'Norte arriba');
  box.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path class="lleno" d="M12 2.5l4 9.5-4-2-4 2z"/><path d="M9.5 21.5v-6l5 6v-6"/></svg>';
});
addControl('bottomright', 'watermark', box => {
  box.innerHTML = '<img src="assets/img/logos-financiacion.png" alt="FEDIVALCA · LEADER · Unión Europea (FEADER) · Gobierno de Aragón">';
});

$('legHead').onclick = () => {
  const collapsed = $('legHead').parentElement.classList.toggle('collapsed');
  $('legHead').setAttribute('aria-expanded', String(!collapsed));
};
if (COMPACT) $('legHead').click();

/** Orden de dibujo de las capas (de abajo arriba). */
const PANES = {arag: 399, mun: 401, usos: 403, ind: 404, prot: 406, nuc: 408, com: 410, pts: 620};
Object.entries(PANES).forEach(([name, z]) => { map.createPane(name).style.zIndex = z; });
const canvasRenderer = L.canvas({pane: 'usos', padding: .3});

let BASE = null;          // data/base.json
let BOUNDS = null;        // extensión del territorio
let active = null;        // sección visible
let layersControl = null;

/** Encuadra el territorio dejando libre el espacio que ocupan la leyenda y el panel de la memoria. */
function fitTerritory() {
  const short = innerHeight < 500, compact = isCompact();
  const topLeft = short ? [10, 8] : compact ? [10, 100] : [300 * UI, 20];
  const bottomRight = short ? [10, 8] : compact ? [54, 84] : [20, 40 * UI];
  const memoPanel = $('memo');
  if (memoPanel.classList.contains('open')) {
    if (innerWidth <= 700) { topLeft[1] = 56; bottomRight[1] = memoPanel.getBoundingClientRect().height + 8; }
    else bottomRight[0] += memoPanel.getBoundingClientRect().width;
  }
  map.fitBounds(BOUNDS, {paddingTopLeft: topLeft, paddingBottomRight: bottomRight});
}

/* Al girar el móvil o redimensionar la ventana se reencuadra, salvo que el usuario haya movido el mapa. */
map.on('dragstart', () => { userMoved = true; });
['wheel', 'dblclick'].forEach(ev => map.getContainer().addEventListener(ev, () => { userMoved = true; }, {passive: true}));
const mapResize = new ResizeObserver(() => {
  map.invalidateSize();
  if (BOUNDS && !userMoved) fitTerritory();
});
mapResize.observe(map.getContainer());


/* ======================================================================
   5. Carga de datos
   ====================================================================== */

/** Descarga un JSON mostrando el progreso (data/usos.json pesa unos 2,6 MB). */
async function getJSON(url, label) {
  $('loading').hidden = false;
  $('loadTxt').textContent = 'Cargando ' + label + '…';
  $('loadBar').style.width = '0';
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${url}: ${res.status}`);
    const total = +res.headers.get('Content-Length') || 0;
    const reader = res.body.getReader();
    const chunks = [];
    let received = 0;
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.length;
      $('loadBar').style.width = (total ? received / total * 100 : Math.min(95, received / 28000)) + '%';
    }
    const bytes = new Uint8Array(received);
    let offset = 0;
    chunks.forEach(c => { bytes.set(c, offset); offset += c.length; });
    return JSON.parse(new TextDecoder().decode(bytes));
  } finally {
    $('loading').hidden = true;
  }
}

/** Capas temáticas ya cargadas (se descargan una sola vez, al abrir su sección). */
const cache = {};
const once = (key, loader) => cache[key] || (cache[key] = loader());


/* ======================================================================
   6. Ventanas de información
   ====================================================================== */

const shortestDescription = key => BASE.desc[key]?.reduce((a, b) => a.length <= b.length ? a : b);

const POPUP = {
  municipality: p => table([heading('Municipio', p.mun), [esc(p.com)], [link(p.web)],
    ['Superficie', fx(p.km2, 2, 'km²')], ['Población', nf(p.hab) + ' hab.'], ['Mujeres', nf(p.muj)], ['Hombres', nf(p.hom)]]),
  indicator: (p, key) => table([heading('Municipio', p.mun), [esc(p.com)],
    heading(CLASSES[key].field, fx(p[key], 2, key === 'dens' ? 'hab/km²' : '')),
    shortestDescription(key) && heading('Descripción', shortestDescription(key))]),
  population: p => table([heading('Municipio', p.mun), ['Población', nf(p.hab) + ' hab.'], ['Mujeres', nf(p.muj)], ['Hombres', nf(p.hom)]]),
  nucleus: p => table([[esc(p.nom)], [esc(p.com)], ['Código INE', esc(p.ine)]]),
  tourism: p => table([heading('Municipio', p.mun), [esc(p.com)], ['Total establecimientos turísticos', nf(p.est_t)],
    ...TOURISM_TYPES.map((t, i) => [t, nf(p.tur?.[i])])]),
  beds: p => table([heading('Municipio', p.mun), [esc(p.com)], ['Plazas de turismo', nf(p.plz)],
    heading('Descripción', 'Número de camas fijas por establecimiento.')]),
  profile: p => table([heading('Municipio', p.mun), [esc(p.com)], ['Población', nf(p.hab) + ' hab.'], ['Hombres', nf(p.hom)],
    ['Mujeres', nf(p.muj)], ['Vejez', esc(p.vejpct)], heading('Perfil', 'Población mayoritaria ' + p.cls)])
};


/* ======================================================================
   7. Capas base y capas temáticas
   ====================================================================== */

const LAYERS = {};

/** Capas que se construyen a partir de data/base.json y se comparten entre secciones. */
function buildBaseLayers() {
  const features = BASE.municipios.features;
  const withPoint = features.filter(f => f.properties.pt);
  const at = p => [p.pt[1], p.pt[0]];

  LAYERS.mun = L.geoJSON(BASE.municipios, {
    style: {pane: 'mun', color: '#fff', weight: 3, fillColor: 'rgb(171,171,171)', fillOpacity: .25},
    onEachFeature: (f, layer) => layer.bindPopup(() => POPUP.municipality(f.properties), {maxHeight: 400})
  });
  LAYERS.munDots = L.geoJSON(BASE.municipios, {interactive: false, style: {pane: 'mun', color: 'rgba(171,171,171,.84)', weight: 1, dashArray: '1,5', fill: false}});
  LAYERS.munGroup = L.layerGroup([LAYERS.mun, LAYERS.munDots]);
  LAYERS.com = L.geoJSON(BASE.comarcas, {interactive: false, style: {pane: 'com', color: '#f3d331', weight: 1.5, fill: false}});
  LAYERS.nuc = L.geoJSON(BASE.nucleos, {
    style: () => {
      const onLanduse = active === 'usos-del-suelo';
      return {pane: 'nuc', stroke: onLanduse, color: 'rgba(35,35,35,.5)', weight: 1, fillColor: '#989898', fillOpacity: onLanduse ? .22 : .47};
    },
    onEachFeature: (f, layer) => layer.bindPopup(() => POPUP.nucleus(f.properties))
  });

  /* Coropleta municipal: una sola capa que se recolorea según el índice activo. */
  LAYERS.ind = L.geoJSON(BASE.municipios, {
    style: f => {
      const c = classOf(state.indicator, f.properties[state.indicator]);
      return {pane: 'ind', color: '#fff', weight: 1, fillColor: c ? c[1] : 'transparent', fillOpacity: 1};
    },
    onEachFeature: (f, layer) => layer.bindPopup(() => state.indicator === 'est_t'
      ? POPUP.tourism(f.properties) : POPUP.indicator(f.properties, state.indicator), {maxHeight: 400})
  });

  const marker = (p, icon, popup) => L.marker(at(p), {pane: 'pts', icon, keyboard: false}).bindPopup(popup, {maxHeight: 400});
  LAYERS.pob = L.layerGroup(withPoint.map(f => marker(f.properties, sphereIcon('pob', populationSize(f.properties.hab)), () => POPUP.population(f.properties))));
  LAYERS.plzCon = L.layerGroup(withPoint.filter(f => f.properties.plz > 0)
    .map(f => marker(f.properties, sphereIcon('con', bedsSize(f.properties.plz), BED_ICON), () => POPUP.beds(f.properties))));
  LAYERS.plzSin = L.layerGroup(withPoint.filter(f => !f.properties.plz)
    .map(f => marker(f.properties, sphereIcon('sin', SIZES[0]), () => POPUP.beds(f.properties))));
  LAYERS.cls = Object.fromEntries(PROFILES.map(profile => [profile, L.layerGroup(withPoint.filter(f => f.properties.cls === profile)
    .map(f => marker(f.properties, sphereIcon(profile, populationSize(f.properties.hab)), () => POPUP.profile(f.properties))))]));

  /* Nombres de municipio: los de menos de 1.000 habitantes solo aparecen al acercarse. */
  LAYERS.lbl = L.layerGroup(withPoint.map(f => L.marker(at(f.properties), {
    pane: 'pts', interactive: false, keyboard: false, icon: L.divIcon({className: '', iconSize: [0, 0]})
  }).bindTooltip(esc(f.properties.mun), {
    permanent: true, direction: 'top', className: 'lbl' + (f.properties.hab < 1000 ? ' sm' : ''), offset: [0, -populationSize(f.properties.hab) / 2]
  })));

  BOUNDS = LAYERS.mun.getBounds();
}

const municipalityById = id => BASE.municipios.features.find(f => f.properties.id === id)?.properties;

/** Usos del suelo: polígonos dibujados en canvas (más de 1.100 recintos). */
const loadLanduse = () => once('usos', async () => {
  const data = await getJSON('data/usos.json', 'usos del suelo');
  data.label = data.cats.map(c => LANDUSE_NAMES[c] || c);
  data.ha = data.cats.map(() => 0);
  data.fc.features.forEach(f => { data.ha[f.properties.c] += f.properties.ha; });
  const layer = L.geoJSON(data.fc, {
    renderer: canvasRenderer,
    style: f => ({stroke: false, fillColor: LANDUSE_COLORS[f.properties.c], fillOpacity: state.hiddenLanduse.has(f.properties.c) ? 0 : .6}),
    onEachFeature: (f, l) => l.bindPopup(() => {
      const p = f.properties, m = municipalityById(p.m) || {};
      return table([heading('Municipio', m.mun), [esc(m.com)], heading('Ocupación del suelo', data.label[p.c]), ['Superficie', fx(p.ha, 2, 'ha')]]);
    })
  });
  layer.data = data;
  return layer;
});

/** Red Natura 2000 (ZEPA y ZEC) y áreas prioritarias para la avifauna. */
const loadProtection = () => once('prot', async () => {
  const data = await getJSON('data/proteccion.json', 'zonas de protección');
  return {
    prio: L.geoJSON(data.prio, {style: {pane: 'prot', stroke: false, fillColor: '#ff2f36', fillOpacity: .165},
      onEachFeature: (f, l) => l.bindPopup(table([heading('Área prioritaria', ''), [link(f.properties.url, 'Normativa (BOA)')], heading('Descripción', f.properties.desc)]))}),
    zec: L.geoJSON(data.zec, {style: {pane: 'prot', color: 'rgba(181,36,0,.89)', weight: 1, dashArray: '1,5', fillColor: '#d11e3f', fillOpacity: .09},
      onEachFeature: (f, l) => l.bindPopup(table([heading('Nombre (ZEC)', f.properties.nom), ['Superficie', fx(f.properties.area, 2, 'ha')], [link(f.properties.url, 'Decreto (BOA)')]]))}),
    zepa: L.geoJSON(data.zepa, {style: {pane: 'prot', stroke: false, fillColor: '#ff9e17', fillOpacity: 1},
      onEachFeature: (f, l) => l.bindPopup(table([heading('Nombre (ZEPA)', f.properties.nom), [link(f.properties.url, 'Ficha DGA')]]))})
  };
});

/** Empresas agrupadas por cercanía. La agrupación trabaja con niveles de zoom enteros. */
const loadBusinesses = () => once('emp', async () => {
  const data = await getJSON('data/empresas.json', 'empresas');
  const icon = sphereIcon('emp', Math.round(24 * UI));
  const group = L.markerClusterGroup({
    showCoverageOnHover: false,
    maxClusterRadius: 50,
    iconCreateFunction: cluster => {
      const n = cluster.getChildCount();
      const d = Math.round((n < 10 ? 34 : n < 100 ? 44 : 56) * UI);
      return L.divIcon({className: '', iconSize: [d, d],
        html: `<div class="clu-wrap" style="width:${d}px;height:${d}px">${sphereSVG('emp', d)}<span class="clu">${n}</span></div>`});
    }
  });
  group.all = data.rows.map(([lng, lat, name, town, act]) => {
    const m = L.marker([lat, lng], {icon, keyboard: false});
    m.bindPopup(() => table([heading('Empresa', name), [esc(town)], heading('Actividad', data.acts[act])]));
    m.searchText = fold(`${name} ${town} ${data.acts[act]}`);
    return m;
  });
  group.addLayers(group.all);
  group.data = data;
  return group;
});


/* ======================================================================
   8. Leyendas
   ====================================================================== */

/** Estado de la sección visible. */
const state = {indicator: null, hiddenLanduse: new Set(), businessQuery: ''};

const checkbox = (key, label, checked) => `<label><input type="checkbox" data-k="${key}" ${checked ? 'checked' : ''}> ${label}</label>`;
const swatches = key => `<table>${CLASSES[key].cls.map(c =>
  `<tr><td class="s"><span class="box" style="background:${c[1]}"></span></td><td>${esc(c[2])}</td></tr>`).join('')}</table>`;
/* La leyenda se escala entera con CSS en pantallas grandes, por eso usa los tamaños base. */
const sphereRow = (key, labels, sizes = BASE_SIZES, glyph) =>
  `<div class="spheres">${labels.map((t, i) => `<div>${sphereSVG(key, Math.round(sizes[i] * .55), glyph)}${t}</div>`).join('')}</div>`;
const indicatorList = keys => keys.map(k =>
  `<p>${checkbox('i-' + k, CLASSES[k].name, state.indicator === k)}${state.indicator === k ? swatches(k) : ''}</p>`).join('');

/** Siluetas para el cuadrante de perfiles (hombre/mujer, joven/mayor). */
const FIGURES = {
  man: '<circle cx="50" cy="29" r="8"/><path d="M41 40h18l-2 24h-3v20h-3V66h-2v18h-3V64h-3z"/>',
  woman: '<circle cx="50" cy="29" r="8"/><path d="M50 39 63 67h-7v17h-3V67h-6v17h-3V67h-7z"/>',
  oldMan: '<circle cx="45" cy="29" r="8"/><path d="M38 40h15l4 6-3 20h-3v18h-3V68h-2v16h-3V66h-3z"/><path d="M58 48l5 3v33" fill="none" stroke-width="3" stroke-linecap="round"/>',
  oldWoman: '<circle cx="45" cy="29" r="8"/><path d="M44 39 57 67h-7v17h-3V67h-5v17h-3V67h-6z"/><path d="M58 48l5 3v33" fill="none" stroke-width="3" stroke-linecap="round"/>'
};

/** Cuadrante índice de feminidad × porcentaje de vejez (leyenda de perfiles de población). */
function profileQuadrant() {
  const cell = (key, x, y, figure, color) =>
    `<svg x="${x}" y="${y}" width="72" height="72" viewBox="0 0 100 100">${sphereSVG(key, 100).replace(/^<svg[^>]*>|<\/svg>$/g, '')}<g fill="${color}" stroke="${color}">${FIGURES[figure]}</g></svg>`;
  return `<svg viewBox="0 0 250 222" width="236" role="img" aria-label="Perfil de la población según índice de feminidad y porcentaje de vejez" style="display:block;margin:4px auto 0;font-family:Georgia,serif">
    <rect x="34" y="22" width="180" height="170" fill="none" stroke="#bbb"/><path d="M124 22v170M34 107h180" stroke="#bbb"/>
    ${cell('Masculina-Envejecida', 43, 35, 'oldMan', '#245c16')}${cell('Femenina-Envejecida', 133, 35, 'oldWoman', '#1a3d86')}
    ${cell('Masculina-Joven', 43, 120, 'man', '#2f6b1d')}${cell('Femenina-Joven', 133, 120, 'woman', '#243f7a')}
    <text x="124" y="12" text-anchor="middle" font-size="11" fill="#333">100</text><path d="M119 15h10l-5 8z" fill="#333"/>
    <text x="14" y="111" font-size="12" fill="#333">x</text><path d="M24 102v10l9-5z" fill="#333"/>
    <text x="124" y="210" text-anchor="middle" font-size="11" fill="#444" letter-spacing=".5">− ÍNDICE DE FEMINIDAD +</text>
    <text transform="translate(232 107) rotate(-90)" text-anchor="middle" font-size="11" fill="#444" letter-spacing=".5">− PORCENTAJE DE VEJEZ +</text>
  </svg>`;
}

const LEGENDS = {
  'administrativo': () =>
    `<p>${checkbox('pob', 'Tamaño de la población', true)}<small>con los nombres de municipio</small>${sphereRow('pob', ['50 hab', '500 hab', '1.500 hab', '5.000 hab'])}</p>${indicatorList(['dens'])}`,
  'usos-del-suelo': () => {
    const data = cache.landuse?.data;
    if (!data) return '';
    return `<p>${checkbox('usos', 'Usos del Suelo', true)}</p><small>Pulsa una clase para ocultarla o mostrarla.</small>`
      + data.label.map((t, i) => `<button class="uso ${state.hiddenLanduse.has(i) ? 'off' : ''}" data-c="${i}" aria-pressed="${!state.hiddenLanduse.has(i)}">`
        + `<span class="box" style="background:${LANDUSE_COLORS[i]}"></span><span>${esc(t)}</span><em>${fx(data.ha[i], 2, 'ha')}</em></button>`).join('');
  },
  'zonas-de-proteccion': () =>
    `<p>${checkbox('zepa', 'Zonas de Especial Protección<br>para las Aves (ZEPA)', true)}<br><span class="box" style="background:#ff9e17"></span></p>`
    + `<p>${checkbox('zec', 'Zona de Especial<br>Conservación (ZEC)', true)}<br><span class="box" style="background:rgba(209,30,63,.09);border:1px dashed #b52400"></span></p>`
    + `<p>${checkbox('prio', 'Áreas Prioritarias', true)}<br><span class="box" style="background:rgba(255,47,54,.17)"></span></p>`,
  'empresas': () =>
    `<p>${checkbox('emp', 'Empresas', true)}</p>${sphereRow('emp', ['Empresa', 'Agrupación'], [24, 56])}`
    + `<p><input type="search" id="empq" placeholder="Filtrar: bodega, transporte, Épila…" value="${esc(state.businessQuery)}" aria-label="Filtrar empresas"><small id="empn"></small></p>`,
  'turismo': () =>
    `<p>${checkbox('plzSin', 'Sin plazas de turismo', true)}<br>${checkbox('plzCon', 'Con plazas de turismo', true)}`
    + `${sphereRow('con', ['Sin camas turísticas', '0 - 50', '51 - 100', '101 - 270'], BASE_SIZES, BED_ICON)}</p>`
    + `<p>${checkbox('i-est_t', 'Establecimientos turísticos', state.indicator === 'est_t')}${state.indicator === 'est_t' ? swatches('est_t') : ''}</p>`,
  'indices-vejez-feminidad': () =>
    profileQuadrant() + sphereRow('gris', ['≥ 50 hab', '≥ 500 hab', '≥ 1.500 hab', '≥ 5.000 hab'])
    + `<p class="cls">${PROFILES.map(k => `<label><input type="checkbox" data-k="cls-${k}" ${shown.has('cls-' + k) ? 'checked' : ''}> ${sphereSVG(k, 16)} Población: ${k}</label>`).join('<br>')}</p>`
    + indicatorList(['fem', 'juv', 'vej', 'env']),
  'indices-poblacion-activa': () => indicatorList(['dgl', 'dma', 'djo', 'rem', 'est'])
};

/** Capas visibles e índice activo al entrar en cada sección. */
const SECTION_DEFAULTS = {
  'administrativo':           {layers: ['munGroup', 'com', 'nuc', 'pob'], indicator: null},
  'usos-del-suelo':           {layers: ['munGroup', 'usos', 'nuc', 'com'], indicator: null},
  'zonas-de-proteccion':      {layers: ['munGroup', 'prio', 'zec', 'zepa', 'nuc', 'com'], indicator: null},
  'empresas':                 {layers: ['munGroup', 'com', 'nuc', 'emp'], indicator: null},
  'turismo':                  {layers: ['munGroup', 'com', 'nuc', 'plzCon', 'plzSin'], indicator: 'est_t'},
  'indices-vejez-feminidad':  {layers: ['munGroup', 'com', 'nuc', ...PROFILES.map(k => 'cls-' + k)], indicator: null},
  'indices-poblacion-activa': {layers: ['munGroup', 'com'], indicator: 'est'}
};


/* ======================================================================
   9. Aragón y mapa de situación
   Límites de referencia simplificados (click_that_hood). No sustituyen a
   la cartografía oficial del IGN ni de IDEAragón.
   ====================================================================== */

async function addRegionLayers() {
  const [region, locator] = await Promise.all([
    fetch('data/aragon.json').then(r => r.json()),
    fetch('data/ubicacion.json').then(r => r.json())
  ]);
  const provinces = L.geoJSON(region.provincias, {interactive: false, attribution: 'Límites: click_that_hood',
    style: {pane: 'arag', color: '#7a7a7a', weight: 1.2, dashArray: '6 5', fill: false}});
  const outline = L.geoJSON(region.aragon, {interactive: false,
    style: {pane: 'arag', color: '#2c2c2c', weight: 2.4, fillColor: '#f4f4f4', fillOpacity: .6}});
  const provinceNames = region.provincias.features.map(f => L.marker([f.properties.lbl[1], f.properties.lbl[0]], {
    interactive: false, keyboard: false, icon: L.divIcon({className: '', iconSize: [0, 0]})
  }).bindTooltip(esc(f.properties.nom), {permanent: true, direction: 'center', className: 'plbl'}));
  LAYERS.ar = L.layerGroup([outline]).addTo(map);
  LAYERS.prov = L.layerGroup([provinces, ...provinceNames]).addTo(map);
  const regionBounds = outline.getBounds();

  /* Mapa de situación (España y Aragón) con el encuadre actual dibujado encima. Se monta tras el control de capas. */
  LAYERS.mountLocator = () => addControl('topright', 'locwrap' + (COMPACT ? ' closed' : ''), box => {
    box.innerHTML = `<div class="loc">
        <div class="loc-h"><span>Situación</span><button aria-label="Cerrar mapa de situación" title="Cerrar">×</button></div>
        <div class="loc-map" title="Ver todo Aragón">${locator.svg.replace('</svg>', '<rect class="view" fill="rgba(254,192,7,.15)" stroke="#e0a800" stroke-width="1.6" rx="1"/></svg>')}</div>
        <div class="loc-leg"><span><i style="background:#d7263d"></i>FEDIVALCA</span><span><i style="background:#c9c9c9;border:1px solid #2c2c2c"></i>Aragón</span></div>
      </div>
      <button class="loc-open" aria-label="Abrir mapa de situación" title="Mapa de situación"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/></svg></button>`;
    const view = box.querySelector('rect.view');
    const [x0, , , y1] = locator.bbox;
    const project = (lng, lat) => [(lng - x0) * locator.k * locator.s, (y1 - lat) * locator.s];
    const drawView = () => {
      const b = map.getBounds();
      const [ax, ay] = project(b.getWest(), b.getNorth()), [bx, by] = project(b.getEast(), b.getSouth());
      const w = Math.max(bx - ax, 4), h = Math.max(by - ay, 4), cx = (ax + bx) / 2, cy = (ay + by) / 2;
      view.setAttribute('x', (cx - w / 2).toFixed(1));
      view.setAttribute('y', (cy - h / 2).toFixed(1));
      view.setAttribute('width', w.toFixed(1));
      view.setAttribute('height', h.toFixed(1));
    };
    box.querySelector('.loc-h button').onclick = () => box.classList.add('closed');
    box.querySelector('.loc-open').onclick = () => { box.classList.remove('closed'); drawView(); };
    box.querySelector('.loc-map').onclick = () => { userMoved = true; map.fitBounds(regionBounds, {padding: [20, 20]}); };
    map.on('moveend', drawView);
    setTimeout(drawView, 0);
  });
}


/* ======================================================================
   10. Gestión de secciones y capas
   ====================================================================== */

const shown = new Set();

function layerFor(key) {
  if (key.startsWith('cls-')) return LAYERS.cls[key.slice(4)];
  if (key === 'usos') return cache.landuse;
  if (key === 'emp') return cache.businesses;
  if (['prio', 'zec', 'zepa'].includes(key)) return cache.protection?.[key];
  return LAYERS[key];
}

/** Muestra u oculta una capa de la leyenda. Las claves «i-…» activan un índice en la coropleta. */
function setLayer(key, visible) {
  if (key.startsWith('i-')) {
    state.indicator = visible ? key.slice(2) : null;
    applyIndicator();
    renderLegend();
    return;
  }
  const layer = layerFor(key);
  if (!layer) return;
  if (visible) { layer.addTo(map); shown.add(key); }
  else { map.removeLayer(layer); shown.delete(key); }
  if (key === 'pob' || key.startsWith('cls-')) syncNames();
}

function applyIndicator() {
  if (state.indicator) { LAYERS.ind.setStyle(LAYERS.ind.options.style); LAYERS.ind.addTo(map); }
  else map.removeLayer(LAYERS.ind);
}

/** Los nombres de municipio acompañan a las esferas de población: se ven mientras alguna esté activa. */
function syncNames() {
  const anySpheres = [...shown].some(k => k === 'pob' || k.startsWith('cls-'));
  if (anySpheres) LAYERS.lbl.addTo(map); else map.removeLayer(LAYERS.lbl);
}

/** Control de capas: mapas de fondo y capas de referencia en orden jerárquico. */
function addLayersControl() {
  if (layersControl) map.removeControl(layersControl);
  const swatch = (color, extra = '') => `<i class="lc" style="background:${color};${extra}"></i>`;

  /* Los mapas de fondo solo se ofrecen donde se pueden cargar teselas externas (GitHub Pages o local). */
  const basemaps = {};
  if (/github\.io$|^localhost$|^127\./.test(location.hostname)) {
    basemaps['Sin fondo'] = L.layerGroup().addTo(map);
    basemaps['Fondo gris'] = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      {maxZoom: 16, attribution: 'Fondo: Esri'});
    basemaps['OpenStreetMap'] = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19, attribution: '© OpenStreetMap'});
  }

  const reference = {};
  if (LAYERS.ar) {
    reference[`${swatch('#f4f4f4', 'border:2px solid #2c2c2c')} Aragón`] = LAYERS.ar;
    reference[`${swatch('transparent', 'border:1.5px dashed #7a7a7a')} Provincias`] = LAYERS.prov;
  }
  reference[`${swatch('transparent', 'border:2px solid #f3d331')} Comarcas`] = LAYERS.com;
  reference[`${swatch('rgba(171,171,171,.25)', 'border:2px dotted #ababab')} Municipios`] = LAYERS.munGroup;
  reference[`${swatch('#989898')} Núcleos de población`] = LAYERS.nuc;

  layersControl = L.control.layers(basemaps, reference, {collapsed: true, position: 'topright'}).addTo(map);
}

/** Cambia de sección: carga sus datos si hace falta, activa sus capas y redibuja la leyenda. */
async function showSection(id) {
  if (!SECTION_DEFAULTS[id]) id = 'administrativo';
  if (id === active) return;
  active = id;

  menu.querySelectorAll('a').forEach(a => {
    if (a.dataset.id === id) { a.setAttribute('aria-current', 'page'); a.scrollIntoView({inline: 'center', block: 'nearest'}); }
    else a.removeAttribute('aria-current');
  });
  updateMenu();
  document.title = SECTIONS.find(s => s[0] === id)[1] + ' · FEDIVALCA';
  map.closePopup();
  [...shown].forEach(k => setLayer(k, false));
  [LAYERS.ind, LAYERS.nuc, LAYERS.munGroup, LAYERS.com, LAYERS.lbl].forEach(l => map.removeLayer(l));

  try {
    if (id === 'usos-del-suelo') cache.landuse = await loadLanduse();
    if (id === 'zonas-de-proteccion') cache.protection = await loadProtection();
    if (id === 'empresas') cache.businesses = await loadBusinesses();
  } catch (err) {
    console.error(err);
    $('legend').innerHTML = '<p>No se han podido cargar los datos de esta sección.</p>';
    return;
  }
  if (active !== id) return; // el usuario cambió de sección durante la carga

  /* Leaflet.markercluster necesita zoom entero; el resto de secciones encaja mejor con medios niveles. */
  const snap = id === 'empresas' ? 1 : .5;
  map.options.zoomSnap = map.options.zoomDelta = snap;
  if (snap === 1 && map.getZoom() % 1) map.setZoom(Math.floor(map.getZoom()), {animate: false});

  state.indicator = SECTION_DEFAULTS[id].indicator;
  LAYERS.nuc.setStyle(LAYERS.nuc.options.style);
  SECTION_DEFAULTS[id].layers.forEach(k => setLayer(k, true));
  applyIndicator();
  renderLegend();
}

function renderLegend() {
  $('legend').innerHTML = LEGENDS[active]()
    + `<p class="howto"><button type="button" data-memo="${SECTION_CARD[active]}">ⓘ Cómo se calcula</button></p>`;
  if (active === 'empresas') filterBusinesses();
}

function filterBusinesses() {
  const group = cache.businesses;
  if (!group) return;
  const words = fold(state.businessQuery).split(/\s+/).filter(Boolean);
  const selected = words.length ? group.all.filter(m => words.every(w => m.searchText.includes(w))) : group.all;
  group.clearLayers();
  group.addLayers(selected);
  const counter = $('empn');
  if (counter) counter.textContent = words.length ? `${nf(selected.length, 0)} de ${nf(group.all.length, 0)} empresas` : `${nf(group.all.length, 0)} empresas`;
}

const legendBox = $('legend');
legendBox.addEventListener('change', e => {
  if (e.target.dataset.k) setLayer(e.target.dataset.k, e.target.checked);
});
let filterTimer;
legendBox.addEventListener('input', e => {
  if (e.target.id !== 'empq') return;
  state.businessQuery = e.target.value;
  clearTimeout(filterTimer);
  filterTimer = setTimeout(filterBusinesses, 200);
});
legendBox.addEventListener('click', e => {
  const landuseButton = e.target.closest('.uso');
  if (landuseButton) {
    const c = +landuseButton.dataset.c;
    if (state.hiddenLanduse.has(c)) state.hiddenLanduse.delete(c); else state.hiddenLanduse.add(c);
    landuseButton.classList.toggle('off');
    landuseButton.setAttribute('aria-pressed', String(!state.hiddenLanduse.has(c)));
    cache.landuse.setStyle(cache.landuse.options.style);
    return;
  }
  const memoLink = e.target.closest('[data-memo]');
  if (memoLink) openMemo(memoLink.dataset.memo);
});

/* Etiquetas según el zoom y reducción de las esferas cuando el mapa se aleja mucho. */
map.on('zoomend', () => {
  const z = map.getZoom(), el = map.getContainer();
  el.classList.toggle('far', z < 9.5);
  el.classList.toggle('mid', z < 10.5);
  el.classList.toggle('near', z >= 8.5);
  el.style.setProperty('--k', z >= 8.5 ? 1 : Math.max(.35, 2 ** ((z - 8.5) * 2)).toFixed(2));
});
addEventListener('hashchange', () => showSection(location.hash.slice(1)));


/* ======================================================================
   11. Buscador de municipios
   Sugerencias sin distinguir tildes ni mayúsculas e historial de las
   últimas búsquedas (localStorage del navegador de cada usuario).
   ====================================================================== */

const HISTORY_KEY = 'fedivalca-busquedas';
const HISTORY_SIZE = 6;
const readHistory = () => { try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) || []; } catch { return []; } };
const saveHistory = list => { try { localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, HISTORY_SIZE))); } catch { /* almacenamiento no disponible */ } };

const ICON_CLOCK = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
const ICON_PIN = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>';

const searchInput = $('q');
const suggestionList = $('sugg');
let suggestions = [];
let selected = -1;

/** Subraya lo escrito dentro del nombre. Al quitar tildes no cambia la longitud, así que las posiciones coinciden. */
function highlight(name, query) {
  const i = fold(name).indexOf(query);
  if (!query || i < 0) return esc(name);
  return esc(name.slice(0, i)) + '<mark>' + esc(name.slice(i, i + query.length)) + '</mark>' + esc(name.slice(i + query.length));
}

function closeSuggestions() {
  suggestionList.hidden = true;
  searchInput.setAttribute('aria-expanded', 'false');
}

function renderSuggestions() {
  const query = fold(searchInput.value);
  const municipalities = BASE.municipios.features.map(f => f.properties);
  const option = (p, i, icon, label) =>
    `<li role="option" id="sg${i}" data-i="${i}" aria-selected="${i === selected}">${icon}<span>${label}</span><small>${esc(p.com)}</small></li>`;
  let html;

  if (!query) {
    suggestions = readHistory().map(name => municipalities.find(p => p.mun === name)).filter(Boolean);
    if (!suggestions.length) return closeSuggestions();
    html = '<li class="hd" role="presentation">Búsquedas recientes<button type="button" data-clear>Borrar</button></li>'
      + suggestions.map((p, i) => option(p, i, ICON_CLOCK, esc(p.mun))).join('');
  } else {
    /* Primero los que empiezan por lo escrito y después los que lo contienen. */
    suggestions = municipalities
      .filter(p => fold(p.mun).includes(query))
      .sort((a, b) => (fold(b.mun).startsWith(query) - fold(a.mun).startsWith(query)) || a.mun.localeCompare(b.mun, 'es'))
      .slice(0, 8);
    html = suggestions.length
      ? suggestions.map((p, i) => option(p, i, ICON_PIN, highlight(p.mun, query))).join('')
      : '<li class="none" role="presentation">Ningún municipio coincide</li>';
  }
  suggestionList.innerHTML = html;
  suggestionList.hidden = false;
  searchInput.setAttribute('aria-expanded', 'true');
}

/** Encuadra el municipio elegido, lo resalta y abre su ficha. */
function goToMunicipality(p) {
  const feature = BASE.municipios.features.find(f => f.properties === p);
  if (!feature) return;
  saveHistory([p.mun, ...readHistory().filter(name => name !== p.mun)]);
  searchInput.value = p.mun;
  closeSuggestions();
  searchInput.blur();
  const layer = LAYERS.mun.getLayers().find(l => l.feature === feature);
  userMoved = true;
  map.fitBounds(layer.getBounds(), {maxZoom: 13, paddingTopLeft: [isCompact() ? 20 : 300 * UI, 20]});
  const outline = L.geoJSON(feature, {interactive: false, style: {pane: 'com', color: '#fec007', weight: 4, fill: false}}).addTo(map);
  setTimeout(() => map.removeLayer(outline), 2600);
  L.popup({maxHeight: 400})
    .setLatLng(p.pt ? [p.pt[1], p.pt[0]] : layer.getBounds().getCenter())
    .setContent(POPUP.municipality(p))
    .openOn(map);
}

searchInput.addEventListener('input', () => { selected = -1; renderSuggestions(); });
searchInput.addEventListener('focus', () => { selected = -1; renderSuggestions(); });
searchInput.addEventListener('blur', () => setTimeout(closeSuggestions, 120));
searchInput.addEventListener('keydown', e => {
  const n = suggestions.length;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    if (!n) return;
    e.preventDefault();
    selected = (selected + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
    renderSuggestions();
    $('sg' + selected)?.scrollIntoView({block: 'nearest'});
    searchInput.setAttribute('aria-activedescendant', 'sg' + selected);
  } else if (e.key === 'Enter') {
    e.preventDefault();
    const choice = suggestions[selected >= 0 ? selected : 0];
    if (choice) goToMunicipality(choice);
  } else if (e.key === 'Escape') {
    closeSuggestions();
  }
});
suggestionList.addEventListener('mousedown', e => e.preventDefault()); // evita perder el foco al pulsar
suggestionList.addEventListener('click', e => {
  if (e.target.closest('[data-clear]')) { saveHistory([]); renderSuggestions(); return; }
  const item = e.target.closest('li[data-i]');
  if (item) goToMunicipality(suggestions[+item.dataset.i]);
});


/* ======================================================================
   12. Memoria metodológica
   Panel con una ficha por capa. Al desplazarse por las fichas, el visor
   cambia a la sección y al índice de cada una. Las cifras están
   precalculadas en data/memoria.json.
   ====================================================================== */

const SECTION_CARD = {
  'administrativo': 'pob', 'usos-del-suelo': 'usos', 'zonas-de-proteccion': 'prot', 'empresas': 'emp',
  'turismo': 'tur', 'indices-vejez-feminidad': 'demo', 'indices-poblacion-activa': 'act'
};
const COMARCA_COLORS = {'Valdejalón': '#fec007', 'Campo de Cariñena': '#f6dd8c', 'Comarca Central': '#b9bdc4'};
const PROFILE_COLORS = {'Masculina-Joven': '#a8f7af', 'Masculina-Envejecida': '#00ac0f', 'Femenina-Joven': '#b0ccfc', 'Femenina-Envejecida': '#125ee3'};

/** Índices de cada grupo: [clave, definición, fórmula si se conoce]. */
const INDEX_GROUPS = {
  demo: [
    ['fem', 'Mujeres por cada 100 hombres.', 'mujeres ÷ hombres × 100'],
    ['juv', 'Menores de 16 años frente a mayores de 64.', 'población < 16 ÷ población > 64 × 100'],
    ['vej', 'Población envejecida frente a la joven: > 100 riesgo moderado, > 200 grave, > 300 terminal.', ''],
    ['env', 'Mayores de 64 años frente a menores de 20.', 'población > 64 ÷ población < 20 × 100']],
  act: [
    ['est', 'Cuanto más alto, mayor peso de la población activa.', ''],
    ['rem', 'Cuanto más alto, más asegurado el relevo generacional.', ''],
    ['djo', 'Menores de 15 años sobre la población de 15 a 64.', 'población < 15 ÷ población 15–64 × 100'],
    ['dma', 'Mayores de 64 sobre la población de 15 a 64.', 'población ≥ 65 ÷ población 15–64 × 100'],
    ['dgl', 'Menores de 15 y mayores de 64 sobre la de 15 a 64.', '(población < 15 + ≥ 65) ÷ población 15–64 × 100']]
};
const selectedIndex = {demo: 'vej', act: 'est'};

let M = null;             // data/memoria.json
let currentCard = null;
let cardTimer = null;
let holdScroll = false;   // evita que el desplazamiento programado active otras fichas

const bars = rows => `<div class="mbars">${rows.map(([label, value, max, color, text]) =>
  `<div><span>${esc(label)}</span><em>${text ?? nf(value, 0)}</em><u><i style="width:${Math.max(2, value / max * 100)}%;background:${color}"></i></u></div>`).join('')}</div>`;
const classBars = (key, counts) => bars(CLASSES[key].cls.map((c, i) => [c[2], counts[i], Math.max(...counts), c[1], counts[i] + ' mun.']));
const figure = (value, text) => `<div class="mfig"><b>${value}</b><span>${text}</span></div>`;
const indexTable = group => `<p>Toca un índice para verlo en el mapa. Mediana municipal y valor más alto.</p>
  <table class="midx"><thead><tr><th>Índice</th><th>Mediana</th></tr></thead><tbody>${INDEX_GROUPS[group].map(([k, def, formula]) =>
    `<tr data-k="${k}" data-g="${group}" tabindex="0" class="${selectedIndex[group] === k ? 'sel' : ''}"><td><b>${esc(CLASSES[k].name)}</b>`
    + `<small>${esc(def)}${formula ? ' · ' + esc(formula) : ''}</small><small>Máximo: ${esc(M.idx[k].max[0])} (${fx(M.idx[k].max[1], 2)})</small></td>`
    + `<td class="n">${fx(M.idx[k].med, 2)}</td></tr>`).join('')}</tbody></table>`;

/** Fichas de la memoria: cada una con la sección y el índice que muestra en el visor. */
const CARDS = [
  {k: 'ambito', section: 'administrativo', indicator: () => null, label: 'Ámbito',
   title: 'Tres comarcas y 34 municipios en el centro de la provincia de Zaragoza',
   body: () => figure(fx(M.km2, 2), 'km² de territorio')
     + '<p>Territorio del GAL FEDIVALCA: Valdejalón, Campo de Cariñena y tres municipios de la Comarca Central (Botorrita, Jaulín y Mozota).</p>'
     + bars(Object.entries(M.com).map(([c, v]) => [c, v.km2, M.km2, COMARCA_COLORS[c], `${v.n} mun. · ${fx(v.km2, 2, 'km²')}`]))},
  {k: 'pob', section: 'administrativo', indicator: () => null, label: 'Población',
   title: 'La población se concentra en pocos municipios',
   body: () => figure(nf(M.hab, 0), 'habitantes')
     + `<p>${esc(M.big[0][0])}, ${esc(M.big[1][0])} y ${esc(M.big[2][0])} reúnen el ${fx((M.big[0][1] + M.big[1][1] + M.big[2][1]) / M.hab * 100, 1)} % de la población. `
     + `La mitad de los municipios no llega a ${nf(M.med_hab, 0)} habitantes.</p>`
     + '<div class="mform">Esferas por <em>clases de tamaño</em>: 50, 500, 1.500 y 5.000 habitantes.</div>'},
  {k: 'dens', section: 'administrativo', indicator: () => 'dens', label: 'Densidad',
   title: 'Un territorio poco denso, con contrastes fuertes',
   body: () => figure(fx(M.hab / M.km2, 2), 'hab/km² en el conjunto')
     + `<p>Va de ${fx(M.idx.dens.min[1], 2, 'hab/km²')} en ${esc(M.idx.dens.min[0])} a ${fx(M.idx.dens.max[1], 2, 'hab/km²')} en ${esc(M.idx.dens.max[0])}.</p>`
     + '<div class="mform"><em>Densidad</em> = habitantes ÷ superficie (km²)</div>' + classBars('dens', M.idx.dens.cnt)},
  {k: 'usos', section: 'usos-del-suelo', indicator: () => null, label: 'Usos del suelo',
   title: 'El secano domina el paisaje',
   body: () => figure(fx(M.usos.top[0][2], 1) + ' %', esc(M.usos.top[0][0].toLowerCase()))
     + `<p>${M.usos.n} clases de ocupación del suelo. Las seis mayores cubren el ${fx(M.usos.top.slice(0, 6).reduce((a, r) => a + r[2], 0), 1)} % del territorio. `
     + 'Superficies calculadas a partir de la geometría de cada recinto.</p>'
     + bars(M.usos.top.slice(0, 6).map(r => [r[0], r[2], M.usos.top[0][2], LANDUSE_COLORS[r[3]], fx(r[2], 1) + ' %']))},
  {k: 'prot', section: 'zonas-de-proteccion', indicator: () => null, label: 'Zonas de protección',
   title: 'Red Natura 2000 sobre las sierras y los ríos',
   body: () => figure(M.prot.zepa.length + M.prot.zec, 'espacios protegidos')
     + `<p>${M.prot.zepa.length} ZEPA (${M.prot.zepa.map(esc).join(', ')}) y ${M.prot.zec} ZEC, además de ${M.prot.prio} área prioritaria para la avifauna.</p>`},
  {k: 'emp', section: 'empresas', indicator: () => null, label: 'Empresas',
   title: 'Un tejido de pequeña empresa y servicios',
   body: () => figure(nf(M.emp.n, 0), `empresas en ${nf(M.emp.epi, 0)} epígrafes de actividad`)
     + '<p>La actividad más repetida es el alquiler de locales, seguida de bares y de la pequeña construcción. '
     + 'En el mapa se agrupan por cercanía; el filtro de la leyenda busca por nombre, actividad o municipio.</p>'
     + bars(M.emp.top.slice(0, 5).map(r => [r[0], r[1], M.emp.top[0][1], '#2c2c2c']))},
  {k: 'tur', section: 'turismo', indicator: () => 'est_t', label: 'Turismo',
   title: 'La oferta turística llega a dos de cada tres municipios',
   body: () => figure(nf(M.tur.plz, 0), `plazas en ${M.tur.est} establecimientos`)
     + `<p>${M.tur.mun_con} de ${M.n} municipios tienen oferta. ${esc(M.tur.top[0][0])} concentra ${nf(M.tur.top[0][1], 0)} plazas.</p>`
     + bars(M.tur.tipos.filter(t => t[1]).map(t => [t[0], t[1], Math.max(...M.tur.tipos.map(x => x[1])), '#2979b9']))},
  {k: 'perfil', section: 'indices-vejez-feminidad', indicator: () => null, label: 'Perfil de la población',
   title: 'Predomina una población masculina',
   body: () => figure(fx(M.muj / M.hom * 100, 2), 'mujeres por cada 100 hombres')
     + '<p>Cada municipio se clasifica cruzando su índice de feminidad con su porcentaje de vejez, como en el cuadrante de la leyenda.</p>'
     + bars(Object.entries(PROFILE_COLORS).map(([k, c]) => [k.replace('-', ' · '), M.cls[k] || 0, Math.max(...Object.values(M.cls)), c, (M.cls[k] || 0) + ' mun.']))},
  {k: 'demo', section: 'indices-vejez-feminidad', indicator: () => selectedIndex.demo, label: 'Índices demográficos',
   title: 'Casi todo el territorio está envejecido',
   body: () => figure(M.idx.vej.n100, `de ${M.n} municipios con índice de vejez ≥ 100`) + indexTable('demo')},
  {k: 'act', section: 'indices-poblacion-activa', indicator: () => selectedIndex.act, label: 'Población activa',
   title: 'El relevo generacional no está asegurado en la mayoría',
   body: () => figure(M.n - M.idx.rem.n100, `de ${M.n} municipios con reemplazo &lt; 100`) + indexTable('act')}
];

async function showCard(key) {
  if (key === currentCard) return;
  currentCard = key;
  const card = CARDS.find(c => c.k === key);
  document.querySelectorAll('.mcard').forEach(el => el.classList.toggle('on', el.dataset.k === key));
  $('memoPos').textContent = `${CARDS.indexOf(card) + 1} de ${CARDS.length} · ${card.label}`;
  await showSection(card.section);
  if (active !== card.section || currentCard !== key) return;
  history.replaceState(null, '', '#' + card.section);
  state.indicator = card.indicator();
  applyIndicator();
  renderLegend();
}

async function openMemo(key) {
  if (!M) {
    try {
      const res = await fetch('data/memoria.json');
      if (!res.ok) throw new Error('data/memoria.json: ' + res.status);
      M = await res.json();
    } catch (err) {
      console.error(err);
      return;
    }
    $('memoCards').innerHTML = CARDS.map(c => `<article class="mcard" data-k="${c.k}"><small>${c.label}</small><h2>${c.title}</h2>${c.body()}</article>`).join('');
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting || holdScroll) return;
      clearTimeout(cardTimer);
      cardTimer = setTimeout(() => showCard(entry.target.dataset.k), 220);
    }), {root: $('memoScroll'), rootMargin: '-20% 0px -65% 0px'});
    document.querySelectorAll('.mcard').forEach(el => observer.observe(el));
  }

  const panel = $('memo');
  panel.classList.add('open');
  panel.setAttribute('aria-hidden', 'false');
  $('memoBtn').setAttribute('aria-expanded', 'true');
  if (isCompact() && !$('legHead').parentElement.classList.contains('collapsed')) $('legHead').click();

  const target = key || SECTION_CARD[active] || 'ambito';
  const scroller = $('memoScroll');
  holdScroll = true;
  scroller.style.scrollBehavior = 'auto';
  scroller.scrollTop = document.querySelector(`.mcard[data-k="${target}"]`).offsetTop - 70;
  scroller.style.scrollBehavior = '';
  currentCard = null;
  await showCard(target);
  setTimeout(() => { holdScroll = false; }, 500);
  if (!userMoved) setTimeout(fitTerritory, 320);
}

function closeMemo() {
  const panel = $('memo');
  panel.classList.remove('open');
  panel.setAttribute('aria-hidden', 'true');
  $('memoBtn').setAttribute('aria-expanded', 'false');
  if (!userMoved) setTimeout(fitTerritory, 320);
}

$('memoBtn').onclick = () => $('memo').classList.contains('open') ? closeMemo() : openMemo();
$('memoClose').onclick = closeMemo;
addEventListener('keydown', e => { if (e.key === 'Escape' && $('memo').classList.contains('open')) closeMemo(); });

/** Elegir un índice en la tabla de la ficha lo pinta en el mapa. */
function pickIndex(e) {
  const row = e.target.closest('tr[data-k]');
  if (!row) return;
  e.preventDefault();
  const group = row.dataset.g;
  selectedIndex[group] = row.dataset.k;
  row.parentElement.querySelectorAll('tr').forEach(r => r.classList.toggle('sel', r === row));
  if (currentCard === group) {
    state.indicator = selectedIndex[group];
    applyIndicator();
    renderLegend();
  } else {
    holdScroll = true;
    currentCard = null;
    showCard(group).then(() => setTimeout(() => { holdScroll = false; }, 400));
  }
}
$('memoCards').addEventListener('click', pickIndex);
$('memoCards').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') pickIndex(e); });


/* ======================================================================
   13. Arranque
   ====================================================================== */

(async () => {
  try {
    BASE = await getJSON('data/base.json', 'cartografía');
  } catch (err) {
    console.error(err);
    legendBox.innerHTML = '<p>No se ha podido cargar la cartografía.</p>';
    return;
  }
  buildBaseLayers();
  try {
    await addRegionLayers();
  } catch (err) {
    console.warn('Capa de Aragón no disponible:', err); // capa de referencia, el visor funciona sin ella
  }
  addLayersControl();
  LAYERS.mountLocator?.();
  fitTerritory();
  map.fire('zoomend');
  await showSection(location.hash.slice(1));
})();

})();
