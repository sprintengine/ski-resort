// Who and what the game was made with. Everything here has to be named by its licence or deserves it. README.md has the same with links.
export const CREDITS = [
  {
    title: 'The mountains',
    lines: [
      ['Heights of Wengen and Davos', 'swissALTI3D © swisstopo'],
      ['Heights of St. Anton and Mayrhofen', '© BEV, Bundesamt für Eich- und Vermessungswesen, from Mapterhorn, CC BY 4.0'],
      ['Heights of Whistler', 'HRDEM by Natural Resources Canada, from Mapterhorn. Contains information licensed under the Open Government Licence – Canada'],
      ['Heights of Courchevel, Méribel and Val Thorens', 'LiDAR HD and RGE ALTI © IGN, from Mapterhorn, Licence Ouverte 2.0'],
      ['Trees of St. Anton, Mayrhofen, Davos, Whistler, Courchevel, Méribel, Val Thorens and the Mourne Mountains', 'Canopy Height Maps by Meta and WRI, CC BY 4.0. Source imagery © 2016 Vantor'],
      [
        'Runs, lifts, railways, roads, streams, woods, houses and names',
        '© OpenStreetMap contributors, Open Database Licence (ODbL), openstreetmap.org/copyright. Some of it from Overture Maps Foundation, overturemaps.org',
      ],
      [
        'Trees of Wengen',
        'Canopy Height Maps v2 by Meta and World Resources Institute, 2026, CC BY 4.0, changed for the game. Source imagery © 2016 Vantor. Contains modified Copernicus Sentinel data 2022 and 2025',
      ],
      [
        'Heights of the Mourne Mountains, and the land round every mountain',
        'Copernicus GLO-30, © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA; all rights reserved',
      ],
      ['The globe', 'Made with Natural Earth. The Alps, Ireland and the west of Canada from Copernicus GLO-90, as above, the other mountains from ETOPO1 by NOAA and GMTED2010 by USGS, through Terrain Tiles, and the colours from the Blue Marble by NASA'],
    ],
    note: 'The game changes the land to make it better to ski on. Do not find your way on the real mountains with it.',
  },
  {
    title: 'Music and sounds',
    lines: [
      ['Songs', 'Made with Suno'],
      ['Skis and boots in the snow', 'Nox_Sound, Lydmakeren and craigsmith'],
      ['Wind', 'kyles'],
      ['The pubs', 'Pfannkuchn and Zac_Gist'],
      ['Lifts', 'nome_diva'],
      ['Falls', 'riippumattog'],
    ],
    note: 'The sounds come from freesound.org, where their makers gave them to everybody (CC0).',
  },
  {
    title: 'Made with',
    lines: [
      ['three.js', '© three.js authors, MIT licence'],
      ['Federo', '© 2011 Cyreal, SIL Open Font License 1.1'],
      ['Inter', '© 2020 The Inter Project Authors, SIL Open Font License 1.1'],
      ['ws', '© Einar Otto Stangvik and others, MIT licence'],
      globalThis.desktop && ['Electron and Chromium', '© their authors. Their licences are in the folder of the game'],
    ].filter(Boolean),
  },
]
