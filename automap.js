// Get the data we need for the URL copy/paste handling
var title = document.title;
var adr = document.location.href.replace(/\?.*/, "");

const args = new URLSearchParams(document.location.href.replace(/.*\?/,''));
var cx = 0;
var cy = 0;
var zm = 9;

if (args.has('x')) { cx = args.get('x') }
if (args.has('y')) { cy = args.get('y') }
if (args.has('zoom')) { zm = args.get('zoom') }

// Find the inspector
var inspector = document.getElementById('status');

// Path for all the icons, layers with multiple icons use a dict
var icons = {
  'Traders':'icons/waypoints/trader.svg',
  'Translocators':'icons/waypoints/spiral.svg',
  'Landmarks':{
                'Player':'icons/waypoints/home.svg',
                  'Misc':'icons/waypoints/star1.svg',
                'Server':'icons/aurafury/server.png',
  },
  'Explored Chunks':'icons/default/square.svg'
}

// Icons color references table by icon type
var colorsRef = { 
  'Traders': {
               'Artisan':[0,240,240],
    'Building materials':[255,0,0],
              'Clothing':[0,128,0],
           'Commodities':[128,128,128],
                 'Foods':[200,192,128],
             'Furniture':[255,128,0],
              'Luxuries':[0,0,255],
        'Survival goods':[255,255,0],
       'Treasure hunter':[160,0,160],
               'Unknown':[48,48,48]
  },
  'Translocators': { 
          'Translocator':[192,0,192],
  },
  'Landmarks': {
         'Server':undefined, // This one uses a PNG, we don't want to color it
         'Player':[192,192,192],
           'Misc':[224,224,224]
  }
};

/* ######################### LayerSwitcher ######################### */
class LayerSwitcher {
  constructor(elementId) {
    this.el = document.getElementById(elementId);
    this.layers = {}
  }

  toggleVis(layerName) {
    map.getLayers().forEach(function(layer) { 
      if (layer.get('name')==layerName) { 
        if (layer.get('visible')) { 
          layer.setVisible(false);
          document.getElementById('layerSwitcherBtHide' + layer.get('name')).innerHTML = '👁';
          switcher.toggleLegendVis(layer.get('name'), true);
        } else { 
          layer.setVisible(true);
          document.getElementById('layerSwitcherBtHide' + layer.get('name')).innerHTML = '◌';
        }
      }
    })
  }

  toggleLegendVis(legendName, hideOnly) {
    var legend = document.getElementById('legend' + legendName);
    if (legend.showLegend == true) {
      legend.showLegend = false;
      legend.style.display = 'none';
      document.getElementById('layerSwitcherBtLegend' + legendName).innerHTML = '▽';
    } else if (!hideOnly) {
      legend.showLegend = true;
      legend.style.display = '';
      document.getElementById('layerSwitcherBtLegend' + legendName).innerHTML = '△';
    }
  }

  buildLegend(layer) {
    var layerBlock = document.createElement('DIV');
    layerBlock.id = 'ls' + layer.get('name');
    layerBlock.className = 'layerBlock';
    this.el.append(layerBlock);
    var title = document.createElement('div');
    title.className = 'layerSwitcherTitle';
    var txt = document.createTextNode(layer.get('name'));
    title.append(txt);
    var btHide = document.createElement('button');
    btHide.layerSwitch = layer.get('name');
    btHide.innerHTML = '◌';
    btHide.className = 'c';
    btHide.title = 'Toggle the visibility for the ' + layer.get('name') + ' layer.';
    btHide.id = 'layerSwitcherBtHide' + layer.get('name');
    btHide.onclick = function(e) { switcher.toggleVis(layer.get('name')); }
    var btLegend = document.createElement('button');
    btLegend.legendSwitch = layer.get('name');
    btLegend.innerHTML = '△';
    btLegend.className = 'c';
    btLegend.title = 'Toggle the legend visibility for the ' + layer.get('name') + ' layer.';
    btLegend.id = 'layerSwitcherBtLegend' + layer.get('name');
    btLegend.onclick = function(e) { switcher.toggleLegendVis(layer.get('name'), false); }
    title.append(btLegend);
    title.append(btHide);
    layerBlock.append(title);
    var itemsList = document.createElement('ul');
    itemsList.showLegend = true;
    itemsList.id = 'legend' + layer.get('name');
    if (layer instanceof ol.layer.Tile) {
      // Warning: hard coded stuff, if we want legends on other raster layers, this needs to change
      for (var i in genChunksPalette) {
        var curId = 'icon' + layer.get('name').replace(/ /, '') + i.replace(/\./, 'd') ;
        var row = document.createElement('li');
        var symbol = document.createElement('object');
        symbol.data = icons[layer.get('name')]
        symbol.style = 'width: 5mm; height: auto; vertical-align: middle; margin-right: 4pt; margin-bottom: 4pt;';
        symbol.type = 'image/svg+xml';
        symbol.id = curId;
        symbol.layer = layer.get('name');
        symbol.versionString = i;
        symbol.addEventListener('load', function(e) { 
          e.target.contentDocument.getElementById('icon').setAttribute('style', e.target.contentDocument.getElementById('icon').getAttribute('style').replace(/#ffffff/, 'rgb(' +
            genChunksPalette[e.target.versionString][0] +
            ','+
            genChunksPalette[e.target.versionString][1] +
            ','+
            genChunksPalette[e.target.versionString][2] + ')'
            )
          );
        });
        row.append(symbol);
        row.append(document.createTextNode(i));
        itemsList.append(row);
      }
    } else {
      for (var i in colorsRef[layer.get('name')]) {
        var curId = 'icon' + layer.get('name') + i.replace(/ /, '');
        var row = document.createElement('li');
        var symbol = document.createElement('object');
        if (typeof(icons[layer.get('name')]) == "object") { 
          symbol.data = icons[layer.get('name')][i]
          if (symbol.data.endsWith('png')) { 
            symbol.style = 'vertical-align: middle; margin-right: 4pt; margin-bottom: 4pt;';
            symbol.type = 'image/png';
          }
          else { 
            symbol.style = 'width: 5mm; height: auto; vertical-align: middle; margin-right: 4pt; margin-bottom: 4pt;';
            symbol.type = 'image/svg+xml';
          }
        }
        else { 
          symbol.data = icons[layer.get('name')]
          symbol.style = 'width: 5mm; height: auto; vertical-align: middle; margin-right: 4pt; margin-bottom: 4pt;';
          symbol.type = 'image/svg+xml';
        }
        symbol.id = curId;
        symbol.layer = layer.get('name');
        symbol.traderType = i;
        if (symbol.data.endsWith('svg')) {
          symbol.addEventListener('load', function(e) { 
            e.target.contentDocument.getElementById('icon').setAttribute('style', e.target.contentDocument.getElementById('icon').getAttribute('style').replace(/#ffffff/, 'rgb(' +
              colorsRef[e.target.layer][e.target.traderType][0] +
              ','+
              colorsRef[e.target.layer][e.target.traderType][1] +
              ','+
              colorsRef[e.target.layer][e.target.traderType][2] + ')'
              )
            );
          });
        }
        row.append(symbol);
        row.append(document.createTextNode(i));
        itemsList.append(row);
        //svg.contentDocument.getElementById('icon').setAttribute('fill', i[1]);
      }
    }
    this.el.append(itemsList);
    this.layers[layer.get('name')] = layerBlock
  }
}
var switcher = new LayerSwitcher('layerSwitcher')

/* ######################### Highlight styles ######################### */
var highlightStyleTranslocator = [ 
  new ol.style.Style({
    stroke: new ol.style.Stroke({
      color: '#ddaaff',
      width: 3,
    }),
  }),
  new ol.style.Style({
    image: new ol.style.Icon({
      color: [255,192,255],
      opacity: 1,
      src: icons['Translocators']
    }),
    geometry: function (feature) {
      var coordinates = feature.getGeometry().getCoordinates();
      return new ol.geom.MultiPoint(coordinates);
    }
  })
];

var highlightStyleTrader = function (feature) { return new ol.style.Style({
    image: new ol.style.Icon({
      color: colorsRef['Traders'][feature.get('wares')].map((val, i) => Math.min(Math.max(val*1.5,64), 255)),
      src: icons['Traders'],
    })
  })
}

/* ######################### Default layer styles ######################### */
var vsLandmarks = new ol.layer.Vector({
  name: 'Landmarks',
  minZoom:2,
  source: new ol.source.Vector({
    url: 'landmarks.geojson',
    format: new ol.format.GeoJSON(),
  }),
  style: function(feature) { 
    if (feature.get('type') == 'Misc' && map.getView().getZoom() < 9) {
      return new ol.style.Style({
      image: new ol.style.Icon({
        opacity: 0,
        src: icons['Landmarks'][feature.get('type')]
      })})} // TODO : find a way to return nothing instead of an invisible icon, it would probably be more efficient 
    else {
      return new ol.style.Style({
      zIndex:((feature.get('type') == "Server") ? 1000 : undefined),
      image: new ol.style.Icon({
        color: colorsRef['Landmarks'][feature.get('type')],
        opacity: 1,
        src: icons['Landmarks'][feature.get('type')],
      }),
        text: new ol.style.Text({
          font: 'bold 10px "arial narrow", "sans serif"',
          text: feature.get('label'),
          textAlign: 'left',
          textBaseline: 'bottom',
          offsetX: 10,
          fill: new ol.style.Fill({color:[0,0,0]}),
          stroke: new ol.style.Stroke({color: [255,255,255], width: 3}),
        })
      })
    }
  }
});

var vsTraders = new ol.layer.Vector({
  name: 'Traders',
  minZoom:3,
  source: new ol.source.Vector({
    url: 'traders_points.geojson',
    format: new ol.format.GeoJSON(),
  }),
  style: function(feature) { 
    return new ol.style.Style({
      image: new ol.style.Icon({
          color: colorsRef['Traders'][feature.get('wares')],
          opacity: 1,
          src: icons['Traders'],
      }),
    })
  }
});

var vsTranslocators = new ol.layer.Vector({
  name: 'Translocators',
  minZoom:3,
  source: new ol.source.Vector({
    url: 'translocators_lines.geojson',
    format: new ol.format.GeoJSON(),
  }),
  style: function (feature) { 
    var tlCol = colorsRef['Translocators']['Translocator'];
    return [
      new ol.style.Style({
        stroke: new ol.style.Stroke({
          color: tlCol.concat(0.5),
          width:2 
        })
      }),
      new ol.style.Style({
        image: new ol.style.Icon({
          color: tlCol,
          opacity: 1,
          src: icons['Translocators']
        }),
        geometry: function (feature) {
          var coordinates = feature.getGeometry().getCoordinates();
          return new ol.geom.MultiPoint(coordinates);
        }
      })
    ];
  }
});

var vsWorld =  new ol.layer.Tile({ 
    name: 'World',
    source: new ol.source.XYZ({ 
      imageSmoothing: false,
      wrapx: false,
      tileGrid: vsWorldGrid, // defined in worldExtent.js
      tileUrlFunction: function(tileCoord) { return('./rasters/world/' + String(tileCoord[0]) + '/' + String(tileCoord[1]) + '/' + String(tileCoord[2]) + '.png') }
    })
})
var vsGenChunks =  new ol.layer.Tile({ 
    className: 'vsGenChunks',
    opacity: 0.9,
    name: 'Explored Chunks',
    source: new ol.source.XYZ({ 
      imageSmoothing: false,
      wrapx: false,
      tileGrid: vsGenChunksGrid, // defined in genChunksExtent.js
      tileUrlFunction: function(tileCoord) { return('./rasters/gen_chunks/' + String(tileCoord[0]) + '/' + String(tileCoord[1]) + '/' + String(tileCoord[2]) + '.png') }
    })
})

/* ######################### Controllers ######################### */
var mousePos = new ol.control.MousePosition({
  coordinateFormat: function(coordinate){ 
    return ol.coordinate.toStringXY([coordinate[0], -coordinate[1]], 0);
  },
  className: 'coords',
  target: document.getElementById('mousePos'),
  undefinedHTML: document.getElementById('mousePos').innerHTML
});

/* ######################### Map definition and functions ######################### */
var map = new ol.Map({
  target: 'map',
  controls: ol.control.defaults().extend([mousePos]),
  layers: [
    vsWorld,
    vsGenChunks,
    vsTraders,
    vsTranslocators,
    vsLandmarks
  ],
  view: new ol.View({
    center: [cx, cy],
    constrainResolution: true,
    zoom: zm,
    maxZoom: 21,
    resolutions: [512,256,128,64,32,16,8,4,2,1,0.5,0.25,0.125],
  })
});

map.on("moveend", function () {
    newHref = adr + "?x=" + Math.round(map.getView().getCenter()[0]) + "&y=" + Math.round(map.getView().getCenter()[1]) + "&zoom=" + map.getView().getZoom();
    window.history.pushState("pos", title, newHref);
});


var selectedTL=undefined;
var selectedTrader=undefined;

// Feed the inspector
    // The inspector itself should be a class/object with helper functions, would be much cleaner.
var desc=''
map.on('pointermove', function (e) {
  if (selectedTL != undefined) {
    selectedTL.setStyle(undefined);
    selectedTL = undefined;
  }
  if (selectedTrader != undefined) {
    selectedTrader.setStyle(undefined);
    selectedTrader = undefined;
  }
  descTL=''
  map.forEachFeatureAtPixel(e.pixel, function (f, l) {
    if (l.get('name') == 'Translocators') {
      selectedTL = f;
      descTL = f.get('label')
      if (descTL) { descTL = 'Translocator: ' + descTL; }
      f.setStyle(highlightStyleTranslocator);
      return true
    }
  });
  descTrader=''
  map.forEachFeatureAtPixel(e.pixel, function (f, l) {
    if (l.get('name') == 'Traders') {
      selectedTrader = f;
      descTrader = 'Trader name: ' + f.get('name') + '<br>Wares: '+ f.get('wares');
      f.setStyle(highlightStyleTrader);
      return true
    }
    /*else if (l.get('name') == 'Landmarks') {
      desc = f.get('label');
    }*/
  });
  if (descTL || descTrader) { 
    desc = ''
    if (descTL) { desc = descTL; }
    if (descTrader && descTL) { desc += '<br>'; }
    if (descTrader) { desc += descTrader; }
    inspector.innerHTML = desc;
    inspector.style.display = 'block';
  }
  else { inspector.style.display = 'none'; }
});

// Display the translocators popup with in game command to add the pair
   // Note: this needs to be rewritten with a better interface, should be a class/object
map.on('singleclick', function (e) {
  map.forEachFeatureAtPixel(e.pixel, function (f, l) {
    if (l.get('name') == 'Translocators') {
      coords = f.getGeometry().flatCoordinates;
      dst1 = Math.abs(coords[0] - e.coordinate[0] + coords[1] - e.coordinate[1])
      dst2 = Math.abs(coords[2] - e.coordinate[0] + coords[3] - e.coordinate[1])
      console.log([dst1,dst2])
      alertString = 'To add this translocator pair to your in game map, copy paste these two lines into the game chat. The translocator the closet to where you clicked is first in the list.\n\n/waypoint addati Spiral '
      coordsString = ''
      coordsDst1 = coords[0] + ' 110 ' + coords[1]*-1 
      coordsDst2 = coords[2] + ' 110 ' + coords[3]*-1 
      if (dst1 < dst2) { coordsString += coordsDst1; coordsString2 = coordsDst2 }
      else { coordsString += coordsDst2; coordsString2 = coordsDst1 }
      alert(alertString + coordsString + ' false purple TL to ' + coordsString2.replace(' 110 ', ', ') + '\n\n/waypoint addati Spiral ' + coordsString2 + ' false purple TL to ' + coordsString.replace(' 110 ', ', '))

      return true
    }
  });
});

/* ######################### Build legend (must come after the map definition)  ######################### */
switcher.buildLegend(vsTranslocators);
switcher.buildLegend(vsTraders);
switcher.buildLegend(vsLandmarks);
switcher.buildLegend(vsGenChunks);
filter = new ol.filter.CSS({ blend: 'hard-light' });
vsGenChunks.addFilter(filter);
switcher.toggleVis(vsGenChunks.get('name')); 
