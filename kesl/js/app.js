/* KESL single-page app: one index.html, every other page drawn here by a hash router.

   Routes
     #/                 home (the sections written in index.html)
     #/projects         every listing
     #/project/<id>     one listing: photos, details, nearby places
     #/map              the interactive map    #/map/<id>  the map opened on one listing ("office" for the office)
     #/about            company story, journey, values, team
     #/careers          open roles
     #/privacy          privacy policy         #/privacy/<section>
     #/terms            terms and conditions   #/terms/<section>
   A plain anchor (#projects, #visit, #contact) scrolls on the home page, showing it first when needed.

   Listings come from api.json (edit that file to add, price or mark a property sold).
   The kit's scripts (assets/system.js, motion.js, layout.js) run the nav, hovers and moments. */
(function () {
  'use strict';

  /* ---------- contacts and constants ---------- */
  var BIZ = {
    name: 'KESL Engineering & Constructions',
    phone: '+916371159451',
    phoneText: '+91 63711 59451',
    whatsapp: '916371159451',
    email: 'keslengineering@gmail.com',
    address: 'Nicco Park Road, opposite Sunadei Temple, Nayapalli, Bhubaneswar',
    hours: 'Mon to Sat, 9:30 to 19:00',
    applyUrl: 'https://forms.gle/BhHhrbEKZ8W8pSnb9'
  };
  var HOME_TITLE = document.title;
  var ARROW = '<svg class="m-arrow" viewBox="0 0 12 12" aria-hidden="true"><path class="m-arrow__stem" d="M1 6h8"/><path class="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5"/></svg>';

  var homeMain = document.getElementById('top');
  var viewMain = document.getElementById('view');
  if (!homeMain || !viewMain) return;

  /* ---------- small helpers ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function wa(text) { return 'https://wa.me/' + BIZ.whatsapp + (text ? '?text=' + encodeURIComponent(text) : ''); }
  function bookBtn(text, cls) {
    return '<a class="btn btn--primary' + (cls ? ' ' + cls : '') + '" href="' + esc(wa(text || 'Hello KESL, I would like to book a site visit.')) + '" target="_blank" rel="noopener">Book a site visit' + ARROW + '</a>';
  }
  function money(n) {
    if (!n) return 'Price on request';
    if (n >= 10000000) return '₹' + (n / 10000000).toFixed(2).replace(/\.?0+$/, '') + ' crore';
    if (n >= 100000) return '₹' + (n / 100000).toFixed(1).replace(/\.0$/, '') + ' lakh';
    return '₹' + n.toLocaleString('en-IN');
  }
  function perSqft(p) {
    if (!p || !p.priceValue || !p.areaValue) return 'Price on request';
    return '₹' + Math.round(p.priceValue / p.areaValue).toLocaleString('en-IN') + ' / sq.ft.';
  }
  function km(a, b) {
    var R = 6371, r = Math.PI / 180;
    var dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
    var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  }
  /* scroll by document offset: scrollIntoView can align to the layout viewport on phones with a collapsing URL bar */
  function scrollToEl(el) { window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY)); }
  function kmText(d) { return d < 1 ? Math.round(d * 1000) + ' m' : d.toFixed(1) + ' km'; }
  function directions(p) { return 'https://www.google.com/maps/dir/?api=1&destination=' + p.lat + ',' + p.lng; }
  function placeName(p) { return (p.title || '').replace(/^Residential Plot in /i, ''); }
  function shortTitle(p) { return 'Residential plots, ' + placeName(p); }
  function isSold(p) { return p.status === 'sold'; }
  function photo(p, i) { return (p.images && p.images[i || 0]) || 'uploads/kdv/3.jpg'; }

  /* ---------- data ---------- */
  var dataPromise = null;
  function getData() {
    if (!dataPromise) {
      dataPromise = fetch('api.json', { cache: 'no-cache' })
        .then(function (r) { if (!r.ok) throw new Error('api.json ' + r.status); return r.json(); })
        .then(function (d) {
          var list = (d.properties || []).slice();
          /* land projects with plots (an optional api.json key) are listed plot by plot */
          (d.projects || []).forEach(function (pr) {
            (pr.plots || []).forEach(function (pl) {
              list.push(Object.assign({ title: (pr.name || pr.shortName) + ' · ' + (pl.title || pl.id), approval: pr.approval, images: pr.images }, pl));
            });
          });
          d.listings = list;
          return d;
        });
      dataPromise.catch(function () { dataPromise = null; });
    }
    return dataPromise;
  }
  function find(d, id) {
    for (var i = 0; i < d.listings.length; i++) if (d.listings[i].id === id) return d.listings[i];
    return null;
  }

  /* ---------- shared view parts ---------- */
  function pageHead(o) {
    return '<section class="page-head' + (o.img ? ' page-head--photo' : '') + '" aria-labelledby="view-h">' +
      '<div class="wrap">' +
        '<div class="page-head__text">' +
          (o.crumb ? '<p class="page-head__crumb"><a class="link" href="' + o.crumb[0] + '">' + esc(o.crumb[1]) + '</a></p>' : '') +
          (o.kicker ? '<p class="page-head__kicker">' + esc(o.kicker) + '</p>' : '') +
          '<h1 id="view-h" tabindex="-1">' + o.title + '</h1>' +
          (o.lead ? '<p class="page-head__lead">' + o.lead + '</p>' : '') +
          (o.actions ? '<div class="btn-row">' + o.actions + '</div>' : '') +
        '</div>' +
        (o.img ? '<div class="page-head__media"><img src="' + esc(o.img[0]) + '" alt="' + esc(o.img[1]) + '" fetchpriority="high"></div>' : '') +
      '</div></section>';
  }
  function block(id, title, inner, cls) {
    return '<section class="view-block' + (cls ? ' ' + cls : '') + '" id="' + id + '" aria-labelledby="' + id + '-h"><div class="wrap">' +
      '<div class="section-head"><h2 id="' + id + '-h">' + title + '</h2></div>' + inner + '</div></section>';
  }
  function listingTile(p) {
    var facts = [p.address, p.roadWidth && p.roadWidth + ' roads', p.approval].filter(Boolean).join(' · ');
    return '<a class="tile span-6' + (isSold(p) ? ' is-sold' : '') + '" href="#/project/' + encodeURIComponent(p.id) + '">' +
      '<div class="tile__media"><img src="' + esc(photo(p)) + '" alt="' + esc(shortTitle(p)) + '" loading="lazy">' +
        (isSold(p) ? '<span class="badge-sold">Sold</span>' : '') + '</div>' +
      '<div class="tile__head"><h3>' + esc(shortTitle(p)) + '</h3><span class="tile__price">' + esc(perSqft(p)) + '</span></div>' +
      '<p class="tile__facts">' + esc(facts) + '</p></a>';
  }
  function nearbyRows(p) {
    var a = (p.amenities || []).map(function (m) { return { m: m, d: km(p, m) }; }).sort(function (x, y) { return x.d - y.d; });
    if (!a.length) return '<p class="muted">Ask our team about schools, temples and roads near this site.</p>';
    return '<ul class="rows">' + a.map(function (x) {
      return '<li><span class="rows__name">' + esc(x.m.name.replace(/Squre/g, 'Square')) + '</span><span class="rows__value">' + kmText(x.d) + '</span></li>';
    }).join('') + '</ul>';
  }
  function specRows(p) {
    var rows = [
      ['Price', perSqft(p)], ['Plot area', p.area], ['Price for that area', p.priceValue ? money(p.priceValue) : ''],
      ['Plot type', p.plotType], ['Approval', p.approval], ['Ownership', p.ownership], ['Dimensions', p.dimensions],
      ['Internal road', p.roadWidth], ['Possession', p.possession], ['Registration', p.registrationStatus],
      ['Water', p.waterSource], ['Electricity', p.electricity && p.electricity.replace(/Only Poll Installed/i, 'Poles installed')],
      ['Drainage', p.drainage], ['Corner plots', p.cornerPlot], ['Boundary wall', p.boundaryWall]
    ].filter(function (r) { return r[1]; });
    return '<ul class="rows rows--spec">' + rows.map(function (r) {
      return '<li><span class="rows__name">' + esc(r[0]) + '</span><span class="rows__value">' + esc(r[1]) + '</span></li>';
    }).join('') + '</ul>';
  }
  function gallery(p, label) {
    var imgs = p.images && p.images.length ? p.images : [photo(p)];
    return '<div class="gallery" data-gallery>' +
      '<div class="gallery__main"><img src="' + esc(imgs[0]) + '" alt="' + esc(label) + ', photo 1 of ' + imgs.length + '" data-gallery-main></div>' +
      (imgs.length > 1 ? '<div class="gallery__thumbs" role="group" aria-label="Choose a photo">' + imgs.map(function (src, i) {
        return '<button type="button" class="gallery__thumb" aria-pressed="' + (i === 0) + '" data-gallery-src="' + esc(src) + '" data-gallery-alt="' + esc(label) + ', photo ' + (i + 1) + ' of ' + imgs.length + '" aria-label="Show photo ' + (i + 1) + '"><img src="' + esc(src) + '" alt="" loading="lazy"></button>';
      }).join('') + '</div>' : '') +
    '</div>';
  }
  function loading() { return '<section class="page-head"><div class="wrap"><div class="page-head__text"><p class="page-head__kicker">Loading listings</p><h1 id="view-h" tabindex="-1">One moment</h1></div></div></section>'; }
  function failed() {
    return pageHead({ kicker: 'Listings unavailable', title: 'The listings did not load',
      lead: 'Check your connection and try again, or call the office on <a class="link" href="tel:' + BIZ.phone + '">' + BIZ.phoneText + '</a>.',
      actions: '<a class="btn btn--secondary" href="#/">Back to the home page</a>' });
  }

  /* ---------- views ---------- */
  var views = {};

  views.projects = function () {
    return getData().then(function (d) {
      var open = d.listings.filter(function (p) { return !isSold(p); });
      var sold = d.listings.filter(isSold);
      return {
        title: 'Projects and listings',
        html: pageHead({ kicker: open.length + ' open for booking', title: 'Plots and duplexes for sale',
            lead: 'BDA-approved gated layouts in Bhubaneswar with freehold titles, built roads and registration ready. Open any listing for photos, details and nearby places.',
            actions: bookBtn() + '<a class="btn btn--secondary" href="#/map">Open the map</a>' }) +
          block('open', 'Open for booking', '<div class="grid projects-list">' + open.map(listingTile).join('') + '</div>') +
          (sold.length ? block('sold', 'Recently sold', '<div class="grid projects-list">' + sold.map(listingTile).join('') + '</div>') : '') +
          block('office-visit', 'See the layouts with our team',
            '<div class="grid grid--top"><div class="span-6 stack-5"><p class="t-lead">Every visit starts at our office in Nayapalli. We drive you to the site and back.</p>' +
            '<ul class="rows rows--spec"><li><span class="rows__name">Office</span><span class="rows__value">Nayapalli, Bhubaneswar</span></li><li><span class="rows__name">Hours</span><span class="rows__value">' + BIZ.hours + '</span></li></ul>' +
            '<div class="btn-row"><a class="btn btn--secondary" href="#/map/office">See the office on the map</a></div></div>' +
            '<div class="span-6 start-7 view-photo"><img src="uploads/office/5.jpg" alt="The street front of the KESL office building on Nicco Park Road" loading="lazy"></div></div>', 'ground-surface')
      };
    });
  };

  views.project = function (id) {
    return getData().then(function (d) {
      if (id === 'office') { location.replace('#/map/office'); return null; }
      var p = find(d, id);
      if (!p) return views.notfound();
      var others = d.listings.filter(function (o) { return o.id !== p.id && !isSold(o); });
      var label = shortTitle(p);
      return {
        title: label + ' · KESL',
        html: pageHead({ crumb: ['#/projects', 'All projects'], kicker: (isSold(p) ? 'Sold' : (p.approval || 'Open for booking')) + ' · ' + (p.address || placeName(p)),
            title: esc(label), lead: esc((p.description || '').replace(/Socity/g, 'society').replace(/Premium Gated/i, 'Premium gated')) + '. ' + esc(perSqft(p)) + (p.area ? ', ' + esc(p.area) + ' for ' + esc(money(p.priceValue)) : '') + '.',
            actions: (isSold(p) ? '<a class="btn btn--primary" href="#/projects">See open listings' + ARROW + '</a>' : bookBtn('Hello KESL, I would like to book a site visit for ' + label + '.')) +
              '<a class="btn btn--secondary" href="#/map/' + encodeURIComponent(p.id) + '">See it on the map</a>' }) +
          '<section class="view-block" aria-label="Photos"><div class="wrap">' + gallery(p, label) + '</div></section>' +
          '<section class="view-block" id="details" aria-labelledby="details-h"><div class="wrap grid grid--top">' +
            '<div class="span-6"><div class="section-head"><h2 id="details-h">Plot details</h2></div>' + specRows(p) + '</div>' +
            '<div class="span-6 start-7"><div class="section-head"><h2 id="nearby-h">Places nearby</h2></div>' + nearbyRows(p) +
              '<div class="btn-row view-gap"><a class="btn btn--secondary" href="' + directions(p) + '" target="_blank" rel="noopener">Get directions to the site</a></div>' +
              '<p class="muted view-note">Distances are straight-line. Call <a class="link" href="tel:' + BIZ.phone + '">' + BIZ.phoneText + '</a> for the route by road.</p></div>' +
          '</div></section>' +
          (others.length ? block('more', 'Other layouts open now', '<div class="grid projects-list">' + others.map(listingTile).join('') + '</div>', 'ground-surface') : '')
      };
    });
  };

  views.about = function () {
    var journey = [
      ['2015', 'KESL founded in Patia', 'Started as a small engineering and construction firm working on homes in and around Patia.'],
      ['2018', 'First BDA-approved land project', 'Delivered our first fully approved residential layout, the standard every project since has followed.'],
      ['2020', 'KSD Patia launched', 'Our flagship layout in Patia opened with corner plots, park views and a gated plan, sold out in phases.'],
      ['2022', 'KDC Sundarpada and KDV Dhauli', 'Two new locations, one closer to the airport and one near the Dhauli hills.'],
      ['Today', 'New layouts and resale listings', 'New projects, checked resale plots and duplexes across Bhubaneswar, with the same paperwork on every one.']
    ];
    var values = [
      ['Verified titles', 'Every plot has clear, marketable ownership. No encumbrances and no disputes.'],
      ['BDA approved', 'Each layout is approved by the Bhubaneswar Development Authority before we sell a plot.'],
      ['A written process', 'Site visit, negotiation, agreement, registration. Each step is written down and explained.'],
      ['Infrastructure first', 'Roads, drainage, electricity and water connections are in place before handover.'],
      ['Layouts for families', 'Parks, wide roads and room to grow are drawn into every plan.'],
      ['Help after registration', 'Our team stays on call for documents, construction or resale once you own the plot.']
    ];
    var team = [
      ['KS', 'K. Sahu', 'Founder and managing director', '20 years in construction. Oversees every project approval and layout design.'],
      ['SM', 'S. Mohanty', 'Head of sales', 'Leads the customer team and has walked hundreds of families through their first plot.'],
      ['PR', 'P. Rath', 'Legal and documentation', 'Handles title checks, BDA approvals and registration. Every document passes her desk.'],
      ['AD', 'A. Das', 'Site engineering', 'Oversees roads, drainage and electricity, so the site is ready before you are.']
    ];
    return {
      title: 'About KESL · Land developers in Bhubaneswar since 2015',
      html: pageHead({ kicker: 'Land developers in Bhubaneswar since 2015', title: 'Building trust, one plot at a time',
          lead: 'KESL Engineering &amp; Constructions has helped families across Bhubaneswar buy land for over a decade: BDA-approved layouts, clear titles and every cost listed upfront.',
          actions: '<a class="btn btn--primary" href="#/projects">See our projects' + ARROW + '</a><a class="btn btn--secondary" href="tel:' + BIZ.phone + '">Call the office</a>',
          img: ['uploads/kdv/3.jpg', 'Plots marked out with brick kerbs at a KESL layout, the site office behind'] }) +
        '<section class="view-block about-story" id="story" aria-labelledby="story-h"><div class="wrap">' +
          '<div class="about-story__grid">' +
            '<div class="about-story__head"><h2 id="story-h">Our story</h2><p class="about-story__lead">KESL was founded on one belief: buying land should be plain and free of surprises.</p></div>' +
            '<div class="about-story__body">' +
              '<p>Too often families were handed unclear titles, unexpected costs and delayed registrations. Every project we take on starts with checks: BDA approval, a clear encumbrance certificate and road access. Then we build the infrastructure, internal roads, drainage, electricity and water, and only then open the project for booking.</p>' +
              '<p>Today our projects, KSD Patia, KDC Sundarpada and KDV Dhauli, are home to hundreds of families. Some have built their first house; others are watching their children grow up there.</p>' +
            '</div>' +
          '</div>' +
          '<figure class="quote-card">' +
            '<div class="quote-card__text"><blockquote><p>“We don’t sell plots. We help families find the ground their future will stand on.”</p></blockquote></div>' +
            '<div class="quote-card__media"><img src="assets/img/stock/pexels-31737861.jpg" alt="Front door of a modern duplex under a timber ceiling, lit at dusk" loading="lazy"></div>' +
          '</figure>' +
        '</div></section>' +
        '<section class="view-block ground-surface" id="journey" aria-labelledby="journey-h"><div class="wrap">' +
          '<div class="section-head"><h2 id="journey-h">A decade of steady growth</h2></div>' +
          '<ol class="journey">' + journey.map(function (j) {
            return '<li class="journey__item"><span class="journey__year">' + j[0] + '</span><h3>' + j[1] + '</h3><p>' + j[2] + '</p></li>';
          }).join('') + '</ol>' +
        '</div></section>' +
        '<section class="view-block ground-brand" id="values" aria-labelledby="values-h"><div class="wrap">' +
          '<div class="section-head"><h2 id="values-h">The checks we run on every plot</h2></div>' +
          '<ol class="values">' + values.map(function (v, i) {
            return '<li class="values__item"><span class="values__num">0' + (i + 1) + '</span><h3>' + v[0] + '</h3><p>' + v[1] + '</p></li>';
          }).join('') + '</ol>' +
        '</div></section>' +
        block('team', 'The people behind KESL', '<div class="grid team">' + team.map(function (t) {
          return '<div class="tile span-3"><div class="tile__media"><span class="initials" aria-hidden="true">' + t[0] + '</span></div>' +
            '<div class="tile__head"><h3>' + t[1] + '</h3></div><p class="tile__facts">' + t[2] + '</p><p>' + t[3] + '</p></div>';
        }).join('') + '</div>')
    };
  };

  views.careers = function () {
    var facts = [['Qualification', 'Any qualification'], ['Age', '22 to 45 years'], ['Experience', 'At least 1 year'], ['Salary', '₹10,000 to ₹20,000 a month'], ['Location', 'Nayapalli office, Bhubaneswar'], ['Type', 'Full-time']];
    return {
      title: 'Careers at KESL · HR and administrative executive',
      html: pageHead({ kicker: 'One opening', title: 'Work with us in Bhubaneswar',
          lead: 'We are hiring one HR and administrative executive. If you are organised, dependable and good with people, we would like to hear from you.',
          actions: '<a class="btn btn--primary" href="' + BIZ.applyUrl + '" target="_blank" rel="noopener">Apply for this role' + ARROW + '</a><a class="btn btn--secondary" href="' + esc(wa('Hello KESL, I would like to apply for the HR/Administrative Executive role.')) + '" target="_blank" rel="noopener">Ask on WhatsApp</a>',
          img: ['uploads/office/2.jpg', 'The KESL Engineering & Construction signboard at the office'] }) +
        '<section class="view-block job" id="role" aria-labelledby="role-h"><div class="wrap grid grid--top">' +
          '<div class="span-6 stack-5"><div class="section-head"><p class="page-head__kicker">HR and administration</p><h2 id="role-h">HR and administrative executive</h2></div>' +
            '<p class="t-lead">You will run day-to-day HR and office administration and support the team and management. You keep things running.</p>' +
            '<h3>What you will do</h3><ul class="plain"><li>Manage office administration, records and scheduling.</li><li>Support the team and coordinate with management.</li><li>Handle onboarding, attendance and documentation.</li><li>Keep internal processes organised and on track.</li></ul>' +
            '<h3>What we look for</h3><ul class="plain"><li>At least one year of HR or administrative experience.</li><li>Strong organisation and communication.</li><li>The ability to take responsibility and work on your own.</li></ul></div>' +
          '<div class="span-6 start-7 stack-5"><ul class="rows rows--spec">' + facts.map(function (f) {
            return '<li><span class="rows__name">' + f[0] + '</span><span class="rows__value">' + f[1] + '</span></li>';
          }).join('') + '</ul><div class="btn-row"><a class="btn btn--secondary" href="' + BIZ.applyUrl + '" target="_blank" rel="noopener">Open the application form</a></div>' +
          '<p class="muted view-note">The form opens in a new tab. Questions: <a class="link" href="tel:' + BIZ.phone + '">' + BIZ.phoneText + '</a>.</p></div>' +
        '</div></section>'
    };
  };

  function legal(key) {
    return function (section) {
      var L = window.KESL_LEGAL && window.KESL_LEGAL[key];
      if (!L) return views.notfound();
      return {
        title: L.title + ' · KESL',
        scrollTo: section ? 'doc-' + section : null,
        html: pageHead({ kicker: 'Legal', title: esc(L.title), lead: esc(L.lead) }) +
          '<section class="view-block doc-body" aria-label="' + esc(L.title) + '"><div class="wrap">' +
            '<ul class="doc-meta"><li><strong>Effective</strong> ' + esc(L.effective) + '</li><li><strong>Last updated</strong> ' + esc(L.updated) + '</li><li><strong>Entity</strong> ' + esc(BIZ.name) + '</li></ul>' +
            '<div class="doc-grid"><nav class="doc-toc" aria-label="On this page"><p class="t-label">On this page</p><ol>' + L.toc.map(function (t) {
              return '<li><a href="#/' + key + '/' + t[0] + '">' + esc(t[1]) + '</a></li>';
            }).join('') + '</ol></nav><article class="prose">' + L.html + '</article></div>' +
          '</div></section>'
      };
    };
  }
  views.privacy = legal('privacy');
  views.terms = legal('terms');

  views.notfound = function () {
    return {
      title: 'Page not found · KESL',
      html: pageHead({ kicker: 'Not found', title: 'This page is not here',
        lead: 'The link may be old. Every listing is on the projects page and the map.',
        actions: '<a class="btn btn--primary" href="#/projects">See our projects' + ARROW + '</a><a class="btn btn--secondary" href="#/">Back to the home page</a>' })
    };
  };

  /* ---------- the map view ---------- */
  var mapState = null;
  var leafletPromise = null;
  function loadLeaflet() {
    if (window.L) return Promise.resolve(window.L);
    if (!leafletPromise) {
      leafletPromise = new Promise(function (res, rej) {
        var css = document.createElement('link');
        css.rel = 'stylesheet'; css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        css.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY='; css.crossOrigin = '';
        document.head.appendChild(css);
        var s = document.createElement('script');
        s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
        s.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo='; s.crossOrigin = '';
        s.onload = function () { res(window.L); };
        s.onerror = function () { leafletPromise = null; rej(new Error('Leaflet did not load')); };
        document.head.appendChild(s);
      });
    }
    return leafletPromise;
  }

  views.map = function (id) {
    return getData().then(function (d) {
      return {
        title: 'Map of KESL plots and office · Bhubaneswar',
        bodyClass: 'is-mapview',
        html: '<h1 class="sr-only" id="view-h" tabindex="-1">Map of KESL listings and the office</h1>' +
          '<section class="mapview" aria-label="Listings map">' +
            '<aside class="mapview__side" id="mv-side" aria-live="polite"></aside>' +
            '<div class="mapview__map" id="mv-map" role="region" aria-label="Satellite map of Bhubaneswar with KESL listings"><p class="mapview__msg">Loading the map</p></div>' +
          '</section>',
        after: function () { mountMap(d, id); }
      };
    });
  };

  function sideList(d) {
    var open = d.listings.filter(function (p) { return !isSold(p) || mapState.showSold; });
    var soldCount = d.listings.filter(isSold).length;
    return '<div class="mv-head"><h2>Listings <span class="muted">' + open.length + '</span></h2>' +
      (soldCount ? '<button type="button" class="mv-toggle" aria-pressed="' + mapState.showSold + '" data-mv-sold>Show sold</button>' : '') + '</div>' +
      '<ul class="mv-list">' + open.map(function (p) {
        return '<li><button type="button" class="mv-card" data-mv-pick="' + esc(p.id) + '">' +
          '<img src="' + esc(photo(p)) + '" alt="" loading="lazy">' +
          '<span class="mv-card__text"><span class="mv-card__title">' + esc(shortTitle(p)) + '</span>' +
          '<span class="mv-card__meta">' + esc(perSqft(p)) + (isSold(p) ? ' · Sold' : '') + '</span>' +
          '<span class="mv-card__meta">' + esc(p.address || '') + '</span></span></button></li>';
      }).join('') +
      (d.office ? '<li><button type="button" class="mv-card mv-card--office" data-mv-pick="office">' +
        '<img src="' + esc(photo(d.office)) + '" alt="" loading="lazy">' +
        '<span class="mv-card__text"><span class="mv-card__title">KESL head office</span><span class="mv-card__meta">Nayapalli · ' + esc(BIZ.hours) + '</span>' +
        '<span class="mv-card__meta">Site visits start here</span></span></button></li>' : '') +
      '</ul>';
  }
  function sideDetail(d, p) {
    var office = p === d.office;
    var label = office ? 'KESL head office' : shortTitle(p);
    return '<div class="mv-detail">' +
      '<button type="button" class="mv-back" data-mv-back>All listings</button>' +
      gallery(p, label) +
      '<h2 class="mv-title">' + esc(label) + '</h2>' +
      '<p class="mv-sub">' + esc(office ? BIZ.address : (p.address || '')) + '</p>' +
      (office
        ? '<ul class="rows rows--spec"><li><span class="rows__name">Hours</span><span class="rows__value">' + esc(BIZ.hours) + '</span></li>' +
          '<li><span class="rows__name">Phone</span><span class="rows__value"><a href="tel:' + BIZ.phone + '">' + BIZ.phoneText + '</a></span></li>' +
          '<li><span class="rows__name">Email</span><span class="rows__value"><a href="mailto:' + BIZ.email + '">' + BIZ.email + '</a></span></li>' +
          '<li><span class="rows__name">Parking</span><span class="rows__value">Free for visitors</span></li></ul>'
        : '<p class="mv-price">' + esc(perSqft(p)) + (p.area ? ' <span class="muted">· ' + esc(p.area) + ' for ' + esc(money(p.priceValue)) + '</span>' : '') + '</p>' + specRows(p)) +
      '<h3 class="mv-h3">Nearby</h3>' + nearbyRows(p) +
      '<div class="btn-row mv-actions">' +
        (office ? '<a class="btn btn--primary" href="' + directions(p) + '" target="_blank" rel="noopener">Get directions' + ARROW + '</a><a class="btn btn--secondary" href="tel:' + BIZ.phone + '">Call the office</a>'
          : (isSold(p) ? '' : bookBtn('Hello KESL, I would like to book a site visit for ' + label + '.')) +
            '<a class="btn btn--secondary" href="#/project/' + encodeURIComponent(p.id) + '">See full details</a>' +
            '<a class="link" href="' + directions(p) + '" target="_blank" rel="noopener">Directions</a>') +
      '</div></div>';
  }

  function mountMap(d, id) {
    var side = document.getElementById('mv-side');
    var el = document.getElementById('mv-map');
    mapState = { d: d, map: null, markers: {}, amen: null, showSold: false, current: null };
    side.innerHTML = sideList(d);

    side.addEventListener('click', function (e) {
      var pick = e.target.closest('[data-mv-pick]');
      if (pick) { select(pick.getAttribute('data-mv-pick'), true); return; }
      if (e.target.closest('[data-mv-back]')) { select(null, true); return; }
      if (e.target.closest('[data-mv-sold]')) { mapState.showSold = !mapState.showSold; side.innerHTML = sideList(d); drawMarkers(); }
    });

    loadLeaflet().then(function (L) {
      if (!mapState || !document.body.contains(el)) return;
      el.innerHTML = '';
      var map = L.map(el, { zoomControl: true, scrollWheelZoom: true, attributionControl: true });
      mapState.map = map;
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 19, attribution: 'Imagery © Esri'
      }).addTo(map);
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19 }).addTo(map);
      mapState.amen = L.layerGroup().addTo(map);
      drawMarkers();
      select(id || null, false);
    }).catch(function () {
      el.innerHTML = '<p class="mapview__msg">The map could not load. The list beside it still opens every listing.</p>';
      if (id) select(id, false);
    });
  }

  function drawMarkers() {
    var s = mapState, L = window.L;
    if (!s || !s.map || !L) return;
    Object.keys(s.markers).forEach(function (k) { s.markers[k].remove(); });
    s.markers = {};
    s.d.listings.forEach(function (p) {
      if (isSold(p) && !s.showSold) return;
      var icon = L.divIcon({ className: 'mv-pin' + (isSold(p) ? ' mv-pin--sold' : ''), html: '<span>' + esc(placeName(p)) + '<b>' + esc(perSqft(p)) + '</b></span>', iconSize: null, iconAnchor: [0, 0] });
      s.markers[p.id] = L.marker([p.lat, p.lng], { icon: icon, title: shortTitle(p), keyboard: true, riseOnHover: true })
        .on('click', function () { select(p.id, true); }).addTo(s.map);
    });
    if (s.d.office) {
      var o = s.d.office;
      s.markers.office = L.marker([o.lat, o.lng], { icon: L.divIcon({ className: 'mv-pin mv-pin--office', html: '<span>KESL office</span>', iconSize: null, iconAnchor: [0, 0] }), title: 'KESL head office', keyboard: true })
        .on('click', function () { select('office', true); }).addTo(s.map);
    }
  }

  function fitAll() {
    var s = mapState; if (!s || !s.map) return;
    var pts = s.d.listings.filter(function (p) { return !isSold(p) || s.showSold; }).map(function (p) { return [p.lat, p.lng]; });
    if (s.d.office) pts.push([s.d.office.lat, s.d.office.lng]);
    if (pts.length) s.map.fitBounds(pts, { padding: [60, 60], maxZoom: 15 });
  }

  function select(id, push) {
    var s = mapState; if (!s) return;
    var side = document.getElementById('mv-side'); if (!side) return;
    var p = id === 'office' ? s.d.office : (id ? find(s.d, id) : null);
    s.current = p ? id : null;
    if (push) history.replaceState(null, '', p ? '#/map/' + encodeURIComponent(id) : '#/map');
    side.innerHTML = p ? sideDetail(s.d, p) : sideList(s.d);
    side.scrollTop = 0;
    /* on a phone the details sit under the map: bring them up after a tap */
    if (push && p && window.matchMedia('(max-width: 899px)').matches) scrollToEl(side);
    Object.keys(s.markers).forEach(function (k) {
      var m = s.markers[k].getElement && s.markers[k].getElement();
      if (m) m.classList.toggle('is-active', k === id);
    });
    if (!s.map) return;
    s.amen.clearLayers();
    if (!p) { fitAll(); return; }
    var pts = [[p.lat, p.lng]];
    (p.amenities || []).forEach(function (a) {
      pts.push([a.lat, a.lng]);
      window.L.marker([a.lat, a.lng], { icon: window.L.divIcon({ className: 'mv-amen', html: '<span>' + esc(a.name.replace(/Squre/g, 'Square')) + '</span>', iconSize: null, iconAnchor: [0, 0] }), keyboard: false, title: a.name })
        .addTo(s.amen);
      window.L.polyline([[p.lat, p.lng], [a.lat, a.lng]], { color: '#c6ac8e', weight: 2, dashArray: '4 6', opacity: 0.9 }).addTo(s.amen);
    });
    s.map.fitBounds(pts, { padding: [70, 70], maxZoom: 16 });
  }

  /* ---------- the router ---------- */
  var ROUTES = [
    [/^\/?$/, null],
    [/^\/projects\/?$/, 'projects'],
    [/^\/project\/([\w-]+)\/?$/, 'project'],
    [/^\/map(?:\/([\w-]+))?\/?$/, 'map'],
    [/^\/about\/?$/, 'about'],
    [/^\/careers\/?$/, 'careers'],
    [/^\/privacy(?:\/([\w-]+))?\/?$/, 'privacy'],
    [/^\/terms(?:\/([\w-]+))?\/?$/, 'terms']
  ];
  var NAV_FOR = { projects: '#/projects', project: '#/projects', map: '#/map', about: '#/about', careers: '#/careers' };
  var token = 0;
  var lastView = null;

  function setCurrent(name) {
    document.querySelectorAll('.nav__links .nav__link').forEach(function (a) {
      if (name && a.getAttribute('href') === NAV_FOR[name]) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }

  function showHome(anchor) {
    var wasView = !homeMain.hasAttribute('hidden') ? false : true;
    leaveView();
    homeMain.hidden = false;
    viewMain.hidden = true;
    viewMain.innerHTML = '';
    document.title = HOME_TITLE;
    setCurrent(null);
    lastView = null;
    if (wasView) { window.dispatchEvent(new Event('resize')); if (window.KESLAnim) window.KESLAnim.enter(homeMain); }
    var target = anchor && document.getElementById(anchor);
    /* scroll once shown, and again when the sections above have settled their heights */
    if (target) { requestAnimationFrame(function () { scrollToEl(target); }); setTimeout(function () { if (location.hash === '#' + anchor) scrollToEl(target); }, 350); }
    else if (wasView) window.scrollTo(0, 0);
  }

  function leaveView() {
    if (mapState && mapState.map) mapState.map.remove();
    mapState = null;
    document.body.classList.remove('is-mapview');
  }

  function route() {
    var raw = decodeURIComponent(location.hash.replace(/^#/, ''));

    if (raw.charAt(0) !== '/') {
      /* a plain anchor: the skip link, a home section, or the footer */
      if (raw === 'top' && !viewMain.hidden) { var h = document.getElementById('view-h'); if (h) h.focus(); return; }
      var el = raw && document.getElementById(raw);
      if (el && !homeMain.contains(el) && !viewMain.contains(el)) { scrollToEl(el); return; }
      if (el && viewMain.contains(el)) { scrollToEl(el); return; }
      showHome(raw);
      return;
    }

    var name = null, arg = null, matched = false;
    for (var i = 0; i < ROUTES.length; i++) {
      var m = raw.match(ROUTES[i][0]);
      if (m) { name = ROUTES[i][1]; arg = m[1] || null; matched = true; break; }
    }
    if (matched && !name) { showHome(null); return; }

    /* same legal page, another section: scroll only */
    if ((name === 'privacy' || name === 'terms') && lastView === name && arg) {
      var sec = document.getElementById('doc-' + arg);
      if (sec) { scrollToEl(sec); return; }
    }
    /* same map, another listing: select only */
    if (name === 'map' && lastView === 'map' && mapState) { select(arg, false); return; }

    var my = ++token;
    leaveView();
    homeMain.hidden = true;
    viewMain.hidden = false;
    setCurrent(name);
    var result = matched ? views[name](arg) : views.notfound();
    if (result && typeof result.then === 'function') {
      viewMain.innerHTML = loading();
      window.scrollTo(0, 0);
      result.then(function (r) { if (my === token && r) paint(r, name); }, function () { if (my === token) paint({ title: 'Listings unavailable · KESL', html: failed() }, name); });
    } else if (result) {
      paint(result, matched ? name : 'notfound');
    }
  }

  function paint(r, name) {
    lastView = name;
    viewMain.innerHTML = r.html;
    document.title = r.title || HOME_TITLE;
    if (r.bodyClass) document.body.classList.add(r.bodyClass);
    var target = r.scrollTo && document.getElementById(r.scrollTo);
    if (target) scrollToEl(target); else window.scrollTo(0, 0);
    var h = document.getElementById('view-h');
    if (h && !target) h.focus({ preventScroll: true });
    if (r.after) r.after();
    if (window.KESLAnim) { window.KESLAnim.enter(viewMain); window.KESLAnim.reveal(viewMain); }
  }

  /* gallery thumbnails, in any view */
  viewMain.addEventListener('click', function (e) {
    var t = e.target.closest('[data-gallery-src]');
    if (!t) return;
    var g = t.closest('[data-gallery]');
    var main = g.querySelector('[data-gallery-main]');
    main.src = t.getAttribute('data-gallery-src');
    main.alt = t.getAttribute('data-gallery-alt');
    g.querySelectorAll('[data-gallery-src]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === t)); });
  });

  window.addEventListener('hashchange', route);

  /* ---------- the home page's own live bits ---------- */
  var year = String(new Date().getFullYear());
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = year; });

  /* project tiles on the home page: prices follow api.json, a new available listing gets a tile */
  var grid = document.querySelector('[data-listings]');
  if (grid) {
    getData().then(function (d) {
      d.listings.forEach(function (p) {
        if (isSold(p)) return;
        var tile = grid.querySelector('a[href="#/project/' + p.id + '"]');
        if (tile) { var pr = tile.querySelector('.tile__price'); if (pr) pr.textContent = perSqft(p); return; }
        grid.insertAdjacentHTML('beforeend', listingTile(p));
        if (window.KESLAnim) window.KESLAnim.reveal(grid);
      });
    }).catch(function () { /* the written-in tiles stay */ });
  }

  /* links from the old multi-page site (about.html, map.html?property=kdc) land on their new routes */
  (function legacy() {
    var q = new URLSearchParams(location.search);
    var p = location.pathname.split('/').pop();
    var map = { 'about.html': '#/about', 'careers.html': '#/careers', 'privacy.html': '#/privacy', 'terms.html': '#/terms' };
    if (q.has('property')) location.hash = '#/map/' + q.get('property');
    else if (q.has('office')) location.hash = '#/map/office';
    else if (q.has('project')) location.hash = '#/map';
    else if (map[p] && !location.hash) location.hash = map[p];
  })();

  route();
})();
