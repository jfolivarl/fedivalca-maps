<div align="center">

<img src="assets/img/logo-fdv.png" alt="FEDIVALCA" height="90">

# FEDIVALCA · Visor cartográfico

**Visor web del territorio del Grupo de Acción Local FEDIVALCA**
Diagnóstico territorial de la Estrategia de Desarrollo Local LEADER 2023-2027

[![Ver el visor](https://img.shields.io/badge/Ver_el_visor-gis--juma.github.io-2e7d32?style=for-the-badge&logo=googlemaps&logoColor=white)](https://gis-juma.github.io/fedivalca-maps/)
[![FEDIVALCA](https://img.shields.io/badge/fedivalca.org-web_del_GAL-555?style=for-the-badge)](https://fedivalca.org)

![Leaflet](https://img.shields.io/badge/Leaflet-1.9.4-199900?logo=leaflet&logoColor=white)
![QGIS](https://img.shields.io/badge/Datos-QGIS-589632?logo=qgis&logoColor=white)
![HTML5](https://img.shields.io/badge/HTML5-CSS3-E34F26?logo=html5&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-sin_framework-F7DF1E?logo=javascript&logoColor=black)
![GitHub Pages](https://img.shields.io/badge/Publicado_en-GitHub_Pages-222?logo=github)
![Responsive](https://img.shields.io/badge/Responsive-móvil_→_TV-0a66c2)

</div>

---

## Índice

- [Sobre el proyecto](#sobre-el-proyecto)
- [Autoría y encargo](#autoría-y-encargo)
- [El territorio en cifras](#el-territorio-en-cifras)
- [Secciones del visor](#secciones-del-visor)
- [Funciones](#funciones)
- [Método y tratamiento de datos](#método-y-tratamiento-de-datos)
- [Tecnología](#tecnología)
- [Estructura del repositorio](#estructura-del-repositorio)
- [Uso en local](#uso-en-local)
- [Financiación](#financiación)
- [Licencia y uso de los datos](#licencia-y-uso-de-los-datos)
- [Contacto](#contacto)

---

## Sobre el proyecto

**FEDIVALCA** (Asociación para el Desarrollo Integral de Valdejalón y Campo de Cariñena) es el Grupo de Acción Local (GAL) formado por **ADIVAL** (Valdejalón) y **ADICCA** (Campo de Cariñena, Botorrita, Jaulín y Mozota), en la provincia de Zaragoza (Aragón).

Este visor reúne en una sola página web la cartografía del **diagnóstico territorial** de su **Estrategia de Desarrollo Local LEADER 2023-2027**: siete mapas temáticos sobre población, usos del suelo, espacios protegidos, tejido empresarial y turismo, acompañados de una **memoria metodológica** que explica cada indicador.

> **LEADER** es la medida de desarrollo local participativo del Plan Estratégico de la PAC 2023-2027, cofinanciada por el FEADER (Unión Europea) y el Gobierno de Aragón, que se aplica en el territorio a través de los Grupos de Acción Local.

<p align="center">
  <a href="https://gis-juma.github.io/fedivalca-maps/"><b>→ Abrir el visor</b></a>
</p>

---

## Autoría y encargo

> [!NOTE]
> Este visor es un **trabajo externo** realizado por encargo del GAL FEDIVALCA. No es una herramienta interna del Grupo ni de ninguna administración.

| | |
|---|---|
| **Cliente** | GAL FEDIVALCA (ADIVAL + ADICCA) |
| **Marco** | Estrategia de Desarrollo Local LEADER 2023-2027 |
| **Autor** | **Juan Felipe Olivar Londoño**, consultor territorial |
| **Trabajo realizado** | Preparación y tratamiento de la cartografía en QGIS, cálculo de indicadores, diseño del visor y desarrollo web a medida |
| **Portfolio** | [jfolivarl.github.io](https://jfolivarl.github.io) |
| **Publicación** | [gis-juma.github.io/fedivalca-maps](https://gis-juma.github.io/fedivalca-maps/), enlazado desde [fedivalca.org](https://fedivalca.org) |

---

## El territorio en cifras

| Municipios | Habitantes | Superficie | Comarcas |
|:---:|:---:|:---:|:---:|
| **34** | **40.655** | **1.785 km²** | **3** |

| Comarca | Municipios | Habitantes | Superficie |
|---|:---:|:---:|:---:|
| Valdejalón | 17 | 29.697 | 938,9 km² |
| Campo de Cariñena | 14 | 10.043 | 771,9 km² |
| Comarca Central (Botorrita, Jaulín y Mozota) | 3 | 915 | 74,5 km² |

<sub>Cifras tomadas de los datos del propio visor (`data/memoria.json`).</sub>

---

## Secciones del visor

Cada sección se abre desde el menú o directamente con su enlace:

| # | Sección | Contenido | Enlace directo |
|:---:|---|---|---|
| 1 | **Administrativo** | Comarcas, municipios, núcleos, tamaño y densidad de población | [`#administrativo`](https://gis-juma.github.io/fedivalca-maps/#administrativo) |
| 2 | **Usos del Suelo** | 23 clases de uso del suelo sobre unas 177.400 ha | [`#usos-del-suelo`](https://gis-juma.github.io/fedivalca-maps/#usos-del-suelo) |
| 3 | **Zonas de Protección** | Red Natura 2000 (ZEPA y ZEC) y áreas prioritarias | [`#zonas-de-proteccion`](https://gis-juma.github.io/fedivalca-maps/#zonas-de-proteccion) |
| 4 | **Empresas** | Empresas del territorio por epígrafe de actividad | [`#empresas`](https://gis-juma.github.io/fedivalca-maps/#empresas) |
| 5 | **Turismo** | Establecimientos y plazas turísticas por municipio | [`#turismo`](https://gis-juma.github.io/fedivalca-maps/#turismo) |
| 6 | **Índices (Vejez y Feminidad)** | Feminidad, juventud, vejez y envejecimiento | [`#indices-vejez-feminidad`](https://gis-juma.github.io/fedivalca-maps/#indices-vejez-feminidad) |
| 7 | **Índices (Población Activa)** | Estructura de la población activa, reemplazo y dependencia (joven, mayor y global) | [`#indices-poblacion-activa`](https://gis-juma.github.io/fedivalca-maps/#indices-poblacion-activa) |

---

## Funciones

- 🔎 **Buscador de municipios** que no distingue tildes ni mayúsculas, con historial de búsquedas.
- 🗂️ **Leyenda plegable** con las capas y las clases de cada índice, y un apartado **«Cómo se calcula»** para cada indicador.
- 📖 **Memoria metodológica** en un panel lateral: al recorrer sus fichas, el visor cambia solo de sección y de capa.
- 🧭 **Elementos cartográficos completos**: escala gráfica, flecha de norte, capas de referencia (Aragón, provincias, comarcas, municipios y núcleos) y **mapa de situación**.
- 🗺️ **Mapas de fondo** opcionales: gris claro y OpenStreetMap.
- 📍 **Agrupación de puntos** (clusters) en la capa de empresas.
- 📱 **Diseño adaptable** a móvil (vertical y horizontal), tablet, ordenador, pantallas 2K/4K y televisores: interfaz, símbolos y etiquetas se escalan en proporción y la escala gráfica mantiene siempre la medida real.
- 🔗 **Enlaces por sección** para compartir directamente un mapa concreto.

---

## Método y tratamiento de datos

1. **Preparación en QGIS.** La cartografía se ha depurado, simbolizado y validado en QGIS. Una primera versión se exportó con qgis2web; la versión actual es un **desarrollo a medida** sobre Leaflet.
2. **Indicadores.** Los índices demográficos se clasifican con los intervalos definidos en el proyecto original del diagnóstico.
3. **Optimización de geometrías.** Simplificación con una tolerancia de unos 9 m, sin pérdida apreciable a la escala del visor: **de unos 50 MB a 3,3 MB** de datos.
4. **Usos del suelo recalculados.** Las superficies de cada clase se han recalculado a partir de la geometría (unas **177.400 ha** en total).
5. **Carga progresiva.** Las capas pesadas (usos del suelo) se descargan solo al abrir su sección.
6. **Referencias externas.** Los límites de Aragón y sus provincias proceden de un conjunto público simplificado (click_that_hood) y se usan solo como referencia visual.

---

## Tecnología

| Componente | Uso |
|---|---|
| [Leaflet 1.9.4](https://leafletjs.com) | Motor del mapa |
| [Leaflet.markercluster 1.5.3](https://github.com/Leaflet/Leaflet.markercluster) | Agrupación de puntos |
| HTML5, CSS3 y JavaScript | Interfaz y lógica, sin frameworks ni proceso de compilación |
| GeoJSON | Formato de todas las capas (`data/*.json`) |
| QGIS | Preparación y análisis de los datos |
| GitHub Pages | Publicación |

---

## Estructura del repositorio

```
fedivalca-maps/
├── index.html                      Página del visor
├── assets/
│   ├── css/visor.css               Estilos
│   ├── js/visor.js                 Lógica del visor (Leaflet)
│   └── img/
│       ├── logo-fdv.png            Logotipo FDV
│       └── logos-financiacion.png  FEDIVALCA · LEADER · UE · Gobierno de Aragón
└── data/
    ├── base.json                   Municipios (con todos sus indicadores), comarcas y núcleos
    ├── usos.json                   Usos del suelo (se carga al abrir su sección)
    ├── proteccion.json             ZEPA, ZEC y áreas prioritarias
    ├── empresas.json               Empresas y epígrafes de actividad
    ├── aragon.json                 Límite de Aragón y provincias
    ├── ubicacion.json              Mapa de situación
    └── memoria.json                Cifras precalculadas de la memoria
```

---

## Uso en local

El visor es una web estática. Para probarlo en local basta con servir la carpeta (abrir `index.html` directamente no funciona porque el navegador bloquea la lectura de los `.json`):

```bash
git clone https://github.com/gis-juma/fedivalca-maps.git
cd fedivalca-maps
python3 -m http.server 8000
# Abrir http://localhost:8000
```

---

## Financiación

<p align="center">
  <img src="assets/img/logos-financiacion.png" alt="FEDIVALCA · LEADER · Unión Europea (FEADER) · Gobierno de Aragón" width="640">
</p>

Trabajo enmarcado en la Estrategia de Desarrollo Local LEADER 2023-2027 del GAL FEDIVALCA, dentro del Plan Estratégico de la PAC 2023-2027, **cofinanciado por el FEADER (Unión Europea) y el Gobierno de Aragón**.

---

## Licencia y uso de los datos

- El **código** del visor se rige por el archivo [LICENSE](LICENSE) de este repositorio.
- Los **datos y la cartografía** pertenecen al proyecto del GAL FEDIVALCA. Cualquier uso fuera del visor debe **citar la fuente**:
  > *Fuente: GAL FEDIVALCA, Estrategia de Desarrollo Local LEADER 2023-2027. Cartografía y visor: Juan Felipe Olivar Londoño.*

---

## Contacto

**Juan Felipe Olivar Londoño** · Consultoría territorial y SIG
🌐 [jfolivarl.github.io](https://jfolivarl.github.io) · GitHub [jfolivarl](https://github.com/jfolivarl)

Para consultas sobre la Estrategia LEADER o el territorio: [fedivalca.org](https://fedivalca.org).
