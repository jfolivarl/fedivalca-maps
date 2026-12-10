# FEDIVALCA · Visor cartográfico

Visor web del territorio del Grupo de Acción Local **FEDIVALCA** (Valdejalón, Campo de Cariñena y Comarca Central) con siete mapas temáticos y una memoria metodológica integrada.

## Contexto

- **FEDIVALCA** es la Asociación para el Desarrollo Integral de Valdejalón y Campo de Cariñena, el Grupo de Acción Local (GAL) formado por ADIVAL (Valdejalón) y ADICCA (Campo de Cariñena, Botorrita, Jaulín y Mozota).
- El visor forma parte del diagnóstico territorial de su **Estrategia de Desarrollo Local LEADER 2023-2027**.
- **LEADER** es la medida de desarrollo local participativo del Plan Estratégico de la PAC 2023-2027, cofinanciada por el FEADER (Unión Europea) y el Gobierno de Aragón, que se aplica a través de los GAL.
- Los datos y la cartografía son del proyecto del GAL; su uso fuera del visor debe citar la fuente.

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
- Adaptado a móvil (vertical y horizontal), tablet, ordenador, pantallas 2K/4K y televisores: la interfaz, las esferas y las etiquetas se escalan en proporción; la escala gráfica mantiene siempre la medida real.

## Método

- Cartografía preparada y simbolizada en QGIS. Primera versión exportada con qgis2web; el visor actual está desarrollado a medida con Leaflet.
- Clasificación de los índices por los intervalos del proyecto original.
- Geometrías simplificadas (tolerancia de unos 9 m) y superficies de usos del suelo recalculadas desde la geometría: de unos 50 MB a 3,3 MB.
- Librerías: Leaflet 1.9.4 y Leaflet.markercluster 1.5.3 (cdnjs).
- Límites de Aragón y provincias: conjunto público simplificado (click_that_hood), solo como referencia.

## Autor

Juan Felipe Olivar Londoño · Consultoría territorial · [jfolivarl.github.io](https://jfolivarl.github.io)
