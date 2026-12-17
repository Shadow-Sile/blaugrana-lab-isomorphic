// Aquest mòdul no depèn ni del DOM ni de Node. S'executa als dos costats.
export const validaNota = text => typeof text === 'string' && text.trim().length > 0 && text.length <= 400 && !text.includes('\0')
const esc = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')
const suma = (llista, camp) => llista.reduce((total, element) => total + element[camp], 0)
const data = p => p.data.slice(5).split('-').reverse().join('/')
const resultat = p => p.favor > p.contra ? 'V' : p.favor < p.contra ? 'D' : 'E'
const marcador = p => p.local ? p.favor+' – '+p.contra : p.contra+' – '+p.favor
const competicions = ['Totes', 'LaLiga', 'Champions', 'Copa del Rei']
const seccions = { resum: 'Resum', partits: 'Partits', jugadors: 'Jugadors', comparar: 'Comparador', favorits: 'Favorits' }
const camps = { partits: 'Partits', minuts: 'Minuts', gols: 'Gols', assistencies: 'Assistències', tirs: 'Tirs' }

export function plantilla(partits) {
  const jugadors = new Map()
  for (const p of partits) {
    for (const j of p.jugadors) {
      if (!jugadors.has(j.nom)) jugadors.set(j.nom, { nom: j.nom, dorsal: j.dorsal,
        partits: 0, minuts: 0, gols: 0, assistencies: 0, tirs: 0 })
      const total = jugadors.get(j.nom)
      total.partits++
      for (const camp of ['minuts', 'gols', 'assistencies', 'tirs']) total[camp] += j[camp]
    }
  }
  return [...jugadors.values()].sort((a,b) => b.gols - a.gols || b.assistencies - a.assistencies)
}

function opcions(valors, actual) {
  return valors.map(([v, nom]) => `<option value="${esc(v)}" ${v === actual ? 'selected' : ''}>${esc(nom)}</option>`).join('')
}
function estrella(p, dades) {
  const si = dades.favorits.includes(p.id)
  return `<button type="button" class="estrella" data-favorit="${p.id}" aria-pressed="${si}"
    aria-label="${si ? 'Treure dels favorits' : 'Afegir als favorits'} · ${p.rival}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3 6.4 7 1-5 5 .9 7-5.9-3.3-6 3.3 1-7-5-5 7-1z"/></svg></button>`
}

function indicadors(partits) {
  const v = partits.filter(p => resultat(p) === 'V').length
  const e = partits.filter(p => resultat(p) === 'E').length
  const n = partits.length
  const gols = suma(partits, 'favor')
  const rebuts = suma(partits, 'contra')
  const decimal = x => x.toFixed(1).replace('.', ',')
  // Les barres mostren els últims 12 partits, del més antic al més recent.
  const llista = [
    ['Partits', n, `${v} victòries · ${e} empats · ${n-v-e} derrotes`, p => p.favor-p.contra],
    ['Gols a favor', gols, decimal(gols/n)+' per partit', p => p.favor],
    ['Gols en contra', rebuts, decimal(rebuts/n)+' per partit', p => p.contra],
    ['Possessió mitjana', decimal(suma(partits,'possessio')/n)+'%', 'Mitjana dels partits', p => p.possessio]
  ]
  return `<div class="kpis">${llista.map(([nom, valor, sub, mesura]) => {
    const serie = partits.slice(0,12).reverse().map(mesura)
    const min = Math.min(...serie)
    const escala = Math.max(1, Math.max(...serie)-min)
    const barres = serie.map((v,i) => {
      const h = 6+28*(v-min)/escala
      return `<rect rx="1.5" x="${i*7}" y="${36-h}" width="4.5" height="${h}"/>`
    }).join('')
    return `<section><span>${nom}</span><strong>${valor}</strong><small>${sub}</small>
      <svg viewBox="0 0 84 36" aria-hidden="true">${barres}</svg></section>`
  }).join('')}</div>`
}

function mapa(p, filtre = '') {
  const tirs = p.tirs.filter(t => !filtre || t.jugador === filtre)
  const gols = tirs.filter(t => t.gol).length
  const diferencia = !filtre && p.favor > gols
    ? '<small>Hi ha un gol al marcador sense cap tir del Barça associat.</small>' : ''
  const punts = tirs.map((t,i) => {
    const text = `${t.minut} · ${t.jugador} · ${t.gol ? 'Gol' : 'Tir'}`
    return `<circle role="button" tabindex="0" aria-label="${text}" data-tir="${i}"
      cx="${20+t.y*5.2}" cy="${21+(100-t.x)*7.2}" r="${t.gol ? 8 : 6}"
      class="${t.gol ? 'gol' : 'tir'}"><title>${text}</title></circle>`
  }).join('')
  return `<div class="mapa">
    <svg viewBox="0 0 560 280" aria-label="Posicions aproximades dels tirs del Barça">
      <defs><pattern id="gespa" width="104" height="280" patternUnits="userSpaceOnUse">
        <rect width="52" height="280" fill="#ffffff" opacity=".035"/></pattern></defs>
      <rect x="20" y="21" width="520" height="259" fill="url(#gespa)"/>
      <g fill="none" stroke="#90b0cc" stroke-width="1.5" opacity=".68">
        <path d="M20 280V21H540V280 M126 21V140H434V21 M210 21V61H350V21 M252 21V8H308V21"/>
        <path d="M225 140Q280 196 335 140 M20 32Q31 32 31 21 M529 21Q529 32 540 32"/>
        <circle cx="280" cy="100" r="2" fill="#fff"/>
      </g>${punts}
    </svg>
    <div class="llegenda"><span>${tirs.length} tirs</span><span>${gols} ${gols===1?'gol':'gols'}</span>
      <select aria-label="Selecciona un tir" id="detall-tir"><option value="">Detall del tir</option>
      ${opcions(tirs.map((t,i) => [i, t.minut+' · '+t.jugador+(t.gol?' · Gol':'')]), '')}</select>
    </div>${diferencia}</div>`
}

function taula(partits, dades, enllac) {
  if (!partits.length) return `<p>Encara no tens favorits en aquesta competició. Marca l’estrella d’un partit.</p>`
  return partits.map(p => `<div class="fila">
    ${estrella(p,dades)}
    <a href="${enllac('partit',{id:p.id})}">
      <span class="resultat ${resultat(p)}">${resultat(p)}</span>
      <span><b>${p.rival}</b><small>${data(p)} · ${p.competicio} · ${p.local?'Casa':'Fora'}</small></span>
      <strong>${marcador(p)}</strong><span class="fletxa">›</span>
    </a></div>`).join('')
}

function fitxaPartit(p, dades, enllac, edicio) {
  const notes = dades.notes.filter(n => n.partit === p.id)
  const nota = notes.find(n => n.id === edicio)
  return `<a class="enrere" href="${enllac('partits')}">← Tots els partits</a>
    <div class="marcador">${estrella(p,dades)} ${p.local?'FC Barcelona':p.rival} <b>${marcador(p)}</b> ${p.local?p.rival:'FC Barcelona'}</div>
    <div class="graella"><section class="camp"><h2>Mapa de tirs</h2>${mapa(p)}</section>
    <section><h2>Notes tàctiques</h2><p>Només es veuen en aquest navegador.</p>
    <form id="nota" data-partit="${p.id}" data-id="${nota?.id || ''}">
      <textarea required name="text" aria-label="Nota tàctica" maxlength="400" placeholder="Què has observat al camp?">${esc(nota?.text || '')}</textarea>
      <button class="accio">${nota?'Desa els canvis':'Desa la nota'}</button>
      ${nota?'<button type="button" data-edita="0">Cancel·la</button>':''}
    </form>
    ${notes.map(n => `<article><p>${esc(n.text)}</p><button data-edita="${n.id}">Edita</button>
      <button data-elimina="${n.id}">Elimina</button></article>`).join('')}</section></div>
    <section><h2>FC Barcelona · ${p.sistema} · ${p.possessio}% de possessió</h2>${jugadorsTaula(plantilla([p]),enllac)}</section>`
}

function jugadorsTaula(jugadors,enllac) {
  return `<div class="scroll"><table><thead><tr><th>Jugador</th>${Object.values(camps).map(c=>`<th>${c}</th>`).join('')}</tr></thead>
  <tbody>${jugadors.map(j => `<tr><td><a href="${enllac('jugador',{nom:j.nom})}"><i>${j.dorsal}</i>${j.nom}</a></td>
  ${Object.keys(camps).map(c=>`<td>${j[c]}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
}

function comparar(jugadors,q) {
  const a = jugadors.find(j=>j.nom===q.get('a')) || jugadors[0]
  const b = jugadors.find(j=>j.nom===q.get('b') && j!==a) || jugadors.find(j=>j!==a)
  const selector = (nom, jugador, altre) => `<select aria-label="Jugador ${nom}" data-param="${nom}">
    ${opcions(jugadors.filter(j=>j!==altre).map(j=>[j.nom,j.nom]),jugador.nom)}</select>`
  return `<section class="comparador"><div class="cap">${selector('a',a,b)}<b>vs</b>${selector('b',b,a)}</div>
  ${Object.entries(camps).map(([k,nom])=>{
    const total = Math.max(a[k],b[k],1)
    return `<div class="mesura"><b>${a[k]}</b><meter min="0" max="${total}" value="${a[k]}"></meter>
      ${nom}<meter min="0" max="${total}" value="${b[k]}"></meter><b>${b[k]}</b></div>`
  }).join('')}<p>Valors acumulats. La barra més llarga de cada fila indica el màxim entre els dos jugadors.</p></section>`
}
// La mateixa URL produeix la mateixa vista al servidor i al navegador.
export function render(dades, q, edicio = 0) {
  const competicio = competicions.includes(q.get('c')) ? q.get('c') : 'Totes'
  const partits = dades.partits.filter(p => competicio === 'Totes' || p.competicio === competicio)
  const jugadors = plantilla(partits)
  const p = partits.find(p => p.id === Number(q.get('id'))) || partits[0]
  const j = jugadors.find(j => j.nom === q.get('nom')) || jugadors[0]
  function enllac(vista, params = {}) {
    const cerca = new URLSearchParams({vista, ...params})
    if (competicio !== 'Totes') cerca.set('c',competicio)
    return '/?' + esc(cerca.toString())
  }

  const titols = { ...seccions, resum: 'Resum de temporada', partit: p.competicio+' · '+data(p), jugador: j.nom }
  const vista = Object.hasOwn(titols, q.get('vista')) ? q.get('vista') : 'resum'
  const actiu = vista === 'partit' ? 'partits' : vista === 'jugador' ? 'jugadors' : vista
  const cap = `<header><div class="barra"><a class="marca" href="/"><img src="/escut.svg" alt="">Blaugrana <span>Lab</span></a>
    <nav>${Object.entries(seccions).map(([v,nom])=>`<a href="${enllac(v)}" ${v===actiu?'aria-current="page"':''}>${nom}</a>`).join('')}</nav>
    <span class="temporada">2026/27</span></div></header>
    <main><div class="titol"><div><span class="etiqueta">FC BARCELONA</span><h1>${titols[vista]}</h1></div>
    ${vista==='partit'?'':`<select aria-label="Competició" data-param="c">${opcions(competicions.map(c=>[c,c==='Totes'?'Totes les competicions':c]),competicio)}</select>`}</div>`

  let cos
  if (vista === 'resum') {
    cos = `${indicadors(partits)}<div class="graella"><section class="camp">
      <div class="cap"><h2>Mapa de tirs</h2><select data-param="id" aria-label="Partit del mapa">
      ${opcions(partits.map(m=>[m.id,m.rival+' · '+data(m)]),p.id)}</select></div>
      ${mapa(p)}<a class="detall" href="${enllac('partit',{id:p.id})}">Veure el partit i les notes →</a></section>
      <section><div class="cap"><h2>Últims partits</h2><a href="${enllac('partits')}">Veure’ls tots →</a></div>
      ${taula(partits.slice(0,5), dades, enllac)}</section></div>
      <section><div class="cap"><h2>Màxims golejadors</h2><a href="${enllac('jugadors')}">Tota la plantilla →</a></div>
      ${jugadorsTaula(jugadors.slice(0,5),enllac)}</section>`
  } else if (vista === 'partit') {
    cos = fitxaPartit(p,dades,enllac,edicio)
  } else if (vista === 'jugadors') {
    cos = `<section>${jugadorsTaula(jugadors,enllac)}</section>`
  } else if (vista === 'jugador') {
    const disputats = partits.filter(m=>m.jugadors.some(x=>x.nom===j.nom))
    cos = `<a class="enrere" href="${enllac('jugadors')}">← Tota la plantilla</a>
      <section>${jugadorsTaula([j],enllac)}</section><div class="graella">
      <section class="camp"><div class="cap"><h2>Tirs del jugador</h2>
      <select aria-label="Partit del jugador" data-param="id">${opcions(disputats.map(m=>[m.id,m.rival+' · '+data(m)]),p.id)}</select></div>
      ${mapa(disputats.includes(p)?p:disputats[0],j.nom)}</section>
      <section><h2>Partits disputats</h2>${taula(disputats,dades,enllac)}</section></div>`
  } else if (vista === 'comparar') {
    cos = comparar(jugadors,q)
  } else {
    const llista = vista==='favorits' ? partits.filter(m=>dades.favorits.includes(m.id)) : partits
    cos = `<section><p>Marcador en ordre local – visitant. V, E i D indiquen el resultat del Barça.</p>${taula(llista,dades,enllac)}</section>`
  }
  return cap + cos + '</main>'
}
