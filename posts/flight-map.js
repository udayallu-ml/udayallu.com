// Interactive map for the flights post: visited countries in one colour, everything else in another.
//
// To add a trip: add the city to CITIES (if new), then add or bump its route in ROUTES.
// To mark a new country as visited: add its ISO number to VISITED.
// Airlines tab: add the logo to ../stories/flights/airlines/ and a line to AIRLINES.
// Only totals live here on purpose: no dates or flight numbers, because this file is public.
(() => {
  const VISITED = { 356: 'India', 462: 'Maldives', 764: 'Thailand', 360: 'Indonesia', 512: 'Oman', 458: 'Malaysia', 784: 'United Arab Emirates' };

  // [longitude, latitude, label side, always label (also on phones), only changed planes there]
  const CITIES = {
    'Vizag': [83.224, 17.721, 'r', 1], 'Bengaluru': [77.706, 13.199, 'l', 1], 'Hyderabad': [78.429, 17.24, 't'],
    'Goa': [73.831, 15.38, 'l'], 'Delhi': [77.1, 28.556, 'l', 1], 'Dehradun': [78.18, 30.19, 'r'],
    'Udaipur': [73.896, 24.618, 'l'], 'Port Blair': [92.73, 11.641, 'r'], 'Tirupati': [79.543, 13.632, 'r'],
    'Kochi': [76.402, 10.152, 'l'], 'Kolkata': [88.447, 22.655, 'r'], 'Bhubaneswar': [85.818, 20.244, 'r'], 'Mumbai': [72.868, 19.089, 'l', 1],
    'Navi Mumbai': [73.07, 18.99, ''], 'Malé': [73.529, 4.192, 'b', 1], 'Bali': [115.167, -8.748, 'l', 1],
    'Kuala Lumpur': [101.71, 2.746, 'r', 1], 'Krabi': [98.986, 8.099, 'r'], 'Singapore': [103.989, 1.359, 'r', 0, 1], 'Bangkok': [100.75, 13.69, 'r', 1],
    'Abu Dhabi': [54.651, 24.433, 'b', 1], 'Dubai': [55.366, 25.253, 't'], 'Muscat': [58.284, 23.593, 'r']
  };

  // [city, city, flights between them in either direction]
  const ROUTES = [
    ['Bengaluru', 'Vizag', 34], ['Hyderabad', 'Vizag', 11], ['Mumbai', 'Vizag', 5], ['Tirupati', 'Vizag', 4],
    ['Abu Dhabi', 'Mumbai', 4], ['Abu Dhabi', 'Vizag', 4], ['Goa', 'Vizag', 3], ['Delhi', 'Vizag', 5],
    ['Port Blair', 'Vizag', 2], ['Singapore', 'Vizag', 2], ['Bali', 'Singapore', 2], ['Abu Dhabi', 'Bengaluru', 2], ['Dehradun', 'Delhi', 1],
    ['Bengaluru', 'Delhi', 2], ['Bhubaneswar', 'Delhi', 1], ['Delhi', 'Hyderabad', 1], ['Delhi', 'Udaipur', 1], ['Delhi', 'Port Blair', 1],
    ['Malé', 'Vizag', 1], ['Bengaluru', 'Kochi', 1], ['Kochi', 'Vizag', 1], ['Kuala Lumpur', 'Vizag', 1],
    ['Bangkok', 'Krabi', 1], ['Bangkok', 'Vizag', 1], ['Bengaluru', 'Hyderabad', 1], ['Kolkata', 'Port Blair', 1],
    ['Kolkata', 'Vizag', 1], ['Hyderabad', 'Tirupati', 1], ['Goa', 'Hyderabad', 1], ['Goa', 'Mumbai', 1],
    ['Mumbai', 'Muscat', 1], ['Dubai', 'Hyderabad', 1], ['Abu Dhabi', 'Hyderabad', 1], ['Bengaluru', 'Dubai', 1],
    ['Abu Dhabi', 'Navi Mumbai', 1], ['Hyderabad', 'Navi Mumbai', 1]
  ];

  // [airline, logo file (.svg unless it says otherwise)], most flown first
  const AIRLINES = [
    ['IndiGo', 'indigo'], ['Air India Express', 'air-india-express'], ['Vistara', 'vistara'], ['AirAsia India', 'airasia-india'],
    ['Air India', 'air-india'], ['Scoot', 'scoot'], ['Akasa Air', 'akasa-air'], ['Emirates', 'emirates'], ['Etihad', 'etihad'],
    ['Air Costa', 'air-costa.jpg']
  ];

  // The little plane loops through real routes from the list above.
  const LOOP = ['Vizag', 'Singapore', 'Bali', 'Singapore', 'Vizag', 'Bangkok', 'Vizag', 'Hyderabad', 'Abu Dhabi', 'Mumbai', 'Vizag', 'Delhi', 'Port Blair', 'Vizag'];
  const PLANE = 'M9 0C9-.8 8-1.2 7-1.2H2.6L-1.4-7.4H-3.2L-1.2-1.2H-5.2L-6.8-3.2H-8.2L-7.3 0-8.2 3.2H-6.8L-5.2 1.2H-1.2L-3.2 7.4H-1.4L2.6 1.2H7C8 1.2 9 .8 9 0Z';

  let atlas;
  const loadAtlas = () => atlas || (atlas = d3.json('https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-50m.json')
    .then(w => topojson.feature(w, w.objects.countries).features.filter(f => +f.id !== 10))); // no Antarctica

  // Moves the plane along the track at a steady speed; stops by itself when the map is redrawn.
  function flyPlane(plane, track, scale) {
    let len = 0, pos = 0, last = 0, seen = true;
    new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; }).observe(plane.ownerSVGElement);
    const step = now => {
      if (last && !plane.isConnected) return;
      if (plane.isConnected && seen) {
        len = len || track.getTotalLength();
        pos = (pos + Math.min(now - (last || now), 60) * len / 48000) % len; // one full loop takes 48 seconds
        const a = track.getPointAtLength(Math.max(0, pos - 1)), b = track.getPointAtLength(Math.min(len, pos + 1));
        plane.setAttribute('transform', `translate(${(a.x + b.x) / 2} ${(a.y + b.y) / 2}) rotate(${Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI}) scale(${scale})`);
      }
      last = now;
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  async function draw(el, { view = 'world', width, height, onTip = () => {}, still = false } = {}) {
    const land = await loadAtlas();
    const W = width, H = height, zoomed = view === 'routes', small = W < 600;
    const padX = still ? 125 : small ? 40 : 70, padY = small ? 24 : 40; // still images get cropped on the home page
    const proj = zoomed
      ? d3.geoMercator().fitExtent([[padX, padY], [W - padX, H - padY]],
          { type: 'MultiPoint', coordinates: Object.values(CITIES).map(c => [c[0], c[1]]) }).clipExtent([[-2, -2], [W + 2, H + 2]])
      : d3.geoNaturalEarth1().fitExtent([[4, 8], [W - 4, H - 8]], { type: 'FeatureCollection', features: land });
    const path = d3.geoPath(proj);
    const at = Object.fromEntries(Object.entries(CITIES).map(([n, c]) => [n, proj([c[0], c[1]])]));

    // Every route bends the same way whichever direction it is flown.
    const ctrl = (a, b) => {
      const [p, q] = [a, b].sort().map(n => at[n]);
      const dx = q[0] - p[0], dy = q[1] - p[1], s = dx < 0 ? -1 : 1;
      return [(p[0] + q[0]) / 2 + dy * .18 * s, (p[1] + q[1]) / 2 - dx * .18 * s];
    };
    const seg = (a, b) => `Q${ctrl(a, b).map(v => v.toFixed(1))} ${at[b].map(v => v.toFixed(1))}`;
    const arc = (a, b) => `M${at[a].map(v => v.toFixed(1))}${seg(a, b)}`;

    const svg = d3.create('svg').attr('class', 'fm-svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img')
      .attr('aria-label', 'World map with the 7 countries I have visited in orange and every other country in grey. The full list of places is below the map.');

    svg.append('g').selectAll('path').data(land).join('path').attr('d', path)
      .attr('class', d => 'fm-land' + (VISITED[+d.id] ? ' is-visited' : ''))
      .on('pointerenter pointermove', (e, d) => onTip(e, VISITED[+d.id] || d.properties.name, VISITED[+d.id] ? 'Visited' : 'Not visited yet'))
      .on('pointerleave', () => onTip(null));

    svg.append('g').attr('class', 'fm-routes').selectAll('path').data(ROUTES).join('path')
      .attr('d', ([a, b]) => arc(a, b)).attr('pathLength', 1)
      .attr('stroke-width', ([, , n]) => (zoomed ? 1 : .6) + Math.sqrt(n) * (zoomed ? .55 : .2));

    if (zoomed && !still && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const track = svg.append('path').attr('fill', 'none').attr('pointer-events', 'none')
        .attr('d', `M${at[LOOP[0]]}` + LOOP.slice(1).map((c, i) => seg(LOOP[i], c)).join('')).node();
      flyPlane(svg.append('path').attr('class', 'fm-plane').attr('d', PLANE).node(), track, small ? 1.1 : 1.5);
    }

    const flights = n => ROUTES.reduce((t, [a, b, c]) => t + (a === n || b === n ? c : 0), 0);
    const pins = svg.append('g').selectAll('g').data(Object.entries(CITIES)).join('g')
      .attr('class', 'fm-pin').attr('transform', ([n]) => `translate(${at[n]})`)
      .on('pointerenter pointermove', (e, [n, c]) => { const f = flights(n); onTip(e, n, c[4] ? 'Changed planes here' : `${f} flight${f > 1 ? 's' : ''} in or out`); })
      .on('pointerleave', () => onTip(null));
    pins.append('circle').attr('class', 'fm-hit').attr('r', zoomed ? 11 : 5);
    pins.append('circle').attr('class', ([, c]) => 'fm-dot' + (c[4] ? ' is-stop' : '')).attr('r', ([n]) => zoomed ? (n === 'Vizag' ? 5.5 : 3.6) : (small ? 1.3 : 2.1));

    if (zoomed) {
      const off = { r: [9, 4, 'start'], l: [-9, 4, 'end'], t: [0, -10, 'middle'], b: [0, 18, 'middle'] };
      pins.filter(([, c]) => c[2] && (!small || c[3])).append('text')
        .attr('x', ([, c]) => off[c[2]][0]).attr('y', ([, c]) => off[c[2]][1]).attr('text-anchor', ([, c]) => off[c[2]][2])
        .text(([n]) => n);
    }
    el.replaceChildren(svg.node());
  }
  window.FlightMap = { draw };

  // ---- the map on the post page ----
  const box = document.getElementById('flightMap');
  if (!box) return;
  const stage = box.querySelector('.fm-stage'), tip = box.querySelector('.fm-tip'), btns = [...box.querySelectorAll('[data-view]')];
  let view = 'world', lastW = 0;

  const onTip = (e, name, note) => {
    if (!e) { tip.hidden = true; return; }
    tip.innerHTML = '<b></b><span></span>';
    tip.firstChild.textContent = name; tip.lastChild.textContent = note;
    tip.hidden = false;
    const r = box.getBoundingClientRect(), half = tip.offsetWidth / 2 + 8;
    tip.style.left = Math.min(r.width - half, Math.max(half, e.clientX - r.left)) + 'px';
    tip.style.top = (e.clientY - r.top) + 'px';
  };
  const legend = box.querySelector('.fm-legend');
  const airlineLogos = () => '<ul class="fm-air">' + AIRLINES.map(([name, file]) =>
    `<li><img src="../stories/flights/airlines/${file.includes('.') ? file : file + '.svg'}" alt="${name}"></li>`).join('') + '</ul>';
  const render = () => {
    const w = stage.clientWidth;
    if (!w) return;
    lastW = w; tip.hidden = true;
    btns.forEach(b => b.setAttribute('aria-pressed', b.dataset.view === view));
    legend.hidden = view === 'airlines';
    if (view === 'airlines') { stage.innerHTML = airlineLogos(); return; }
    if (!window.d3 || !window.topojson) { stage.innerHTML = '<p class="fm-fail">The map couldn\'t load. The full list of places is below.</p>'; return; }
    const ratio = view === 'world' ? .5 : (w < 600 ? .92 : .66);
    const target = document.createElement('div'), asked = view; // a slow map must not replace a tab opened after it
    return draw(target, { view, width: w, height: Math.round(w * ratio), onTip })
      .then(() => { if (view === asked && lastW === w) stage.replaceChildren(...target.childNodes); })
      .catch(() => { if (view === asked) stage.innerHTML = '<p class="fm-fail">The map couldn\'t load. The full list of places is below.</p>'; });
  };
  btns.forEach(b => b.addEventListener('click', () => { view = b.dataset.view; render(); }));
  addEventListener('resize', () => { if (Math.abs(stage.clientWidth - lastW) > 4) render(); });
  render();
})();
