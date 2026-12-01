const topo = require('world-atlas/countries-50m.json');
const { feature } = require('topojson-client');
const fc = feature(topo, topo.objects.countries);
const ng = fc.features.find(f => f.properties.name === 'Nigeria');
const W = 1000, lon0 = 2.6, lon1 = 14.75, lat0 = 4.1, lat1 = 14.0;
const k = Math.cos(9 * Math.PI / 180);
const sx = W / ((lon1 - lon0) * k);
const H = Math.round((lat1 - lat0) * sx);
const P = (lon, lat) => [((lon - lon0) * k * sx), ((lat1 - lat) * sx)];
let d = '';
const polys = ng.geometry.type === 'Polygon' ? [ng.geometry.coordinates] : ng.geometry.coordinates;
for (const poly of polys) for (const ring of poly) {
  d += 'M' + ring.map(([x, y]) => P(x, y).map(v => v.toFixed(1)).join(' ')).join('L') + 'Z';
}
const cities = { abuja: [7.50, 9.03], lagos: [3.38, 6.52], ph: [7.01, 4.82], aba: [7.37, 5.11] };
const pts = Object.fromEntries(Object.entries(cities).map(([k2, v]) => [k2, P(...v).map(n => +n.toFixed(1))]));
require('fs').writeFileSync('src/nigeria.js', `// Nigeria outline (Natural Earth 50m via world-atlas), projected to a ${W}x${H} box\nexport const NG = { w: ${W}, h: ${H}, d: ${JSON.stringify(d)}, cities: ${JSON.stringify(pts)} };\n`);
console.log(W, H, d.length, pts);
