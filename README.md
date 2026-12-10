# FEDIVALCA · Visor cartográfico

Visor web del territorio de FEDIVALCA (Valdejalón, Campo de Cariñena y Comarca Central) con siete mapas temáticos y una memoria metodológica integrada.

**Ver el visor:** https://jfolivarl.github.io/fedivalca-maps/

## Secciones

Se abren desde el menú o directamente con su dirección:

| Sección | Dirección |
|---|---|
| Administrativo | `#administrativo` |
| Usos del Suelo | `#usos-del-suelo` |
| Zonas de Protección | `#zonas-de-proteccion` |
| Empresas | `#empresas` |
| Turismo | `#turismo` |
| Índices (Vejez y Feminidad) | `#indices-vejez-feminidad` |
| Índices (Población Activa) | `#indices-poblacion-activa` |

## Estructura del repositorio

```
fedivalca-maps/
├── index.html                  Página del visor
├── assets/
│   ├── css/visor.css           Estilos
│   ├── js/visor.js             Lógica del visor (Leaflet)
│   └── img/
│       ├── logo-fdv.png        Logotipo FDV
│       └── logos-financiacion.png  FEDIVALCA · LEADER · UE · Gobierno de Aragón
└── data/
    ├── base.json               Municipios (con todos sus indicadores), comarcas y núcleos
    ├── usos.json               Usos del suelo (se carga al abrir su sección)
    ├── proteccion.json         ZEPA, ZEC y áreas prioritarias
    ├── empresas.json           Empresas y epígrafes de actividad
    ├── aragon.json             Límite de Aragón y provincias
    ├── ubicacion.json          Mapa de situación
    └── memoria.json            Cifras precalculadas de la memoria
```

## Funciones

- Leyenda plegable con capas e índices, y buscador de municipios sin distinguir tildes, con historial.
- Escala, flecha de norte, capas de referencia (Aragón, provincias, comarcas, municipios, núcleos) y mapa de situación.
- Mapas de fondo opcionales: gris y OpenStreetMap.
- Memoria metodológica en un panel: al hacer scroll por sus fichas, el visor cambia de sección y de capa.
- Adaptado a ordenador, tablet y móvil (vertical y horizontal).

## Método

- Cartografía preparada y simbolizada en QGIS; clasificación de los índices por los intervalos del proyecto original.
- Geometrías simplificadas (tolerancia de unos 9 m) y superficies de usos del suelo recalculadas desde la geometría: de unos 50 MB a 3,3 MB.
- Librerías: Leaflet 1.9.4 y Leaflet.markercluster 1.5.3 (cdnjs).
- Límites de Aragón y provincias: conjunto público simplificado (click_that_hood), solo como referencia.

## Autor

Juan Felipe Olivar Londoño · Consultoría territorial · [jfolivarl.github.io](https://jfolivarl.github.io)
