import { render, validaNota } from './vistes.js'

const app = document.querySelector('#app')
const dades = JSON.parse(document.querySelector('#dades').textContent)
const params = () => new URLSearchParams(location.search)

// Hidratació manual. Conservem l'HTML del servidor i hi connectem els esdeveniments.
// Només tornem a renderitzar quan l'usuari fa un canvi.
function actualitza(edicio = 0) {
  app.innerHTML = render(dades, params(), edicio)
}

function navega(url) {
  history.pushState(null, '', url)
  actualitza()
  window.scrollTo(0, 0)
}
window.addEventListener('popstate', () => actualitza())

function avisa(text) {
  const avis = document.querySelector('#avis')
  avis.textContent = text
  clearTimeout(avisa.temporitzador)
  avisa.temporitzador = setTimeout(() => { avis.textContent = '' }, 3500)
}

let pendent = false
async function desa(ruta, method, cos = {}) {
  if (pendent) return
  pendent = true
  const url = location.href
  const formulari = app.querySelector('form')
  const esborrany = formulari?.elements.text.value
  try {
    const resposta = await fetch('/api/' + ruta, {
      method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cos)
    })
    if (!resposta.ok) {
      avisa(resposta.status===409 ? 'Has arribat al límit de 100 notes.' : 'No s’ha pogut desar el canvi.')
      return
    }
    Object.assign(dades, await resposta.json())
    if (url !== location.href) return
    const conserva = formulari && ruta.startsWith('favorits')
    actualitza(conserva ? Number(formulari.dataset.id) : 0)
    if (conserva) app.querySelector('textarea').value = esborrany
    avisa('Canvis desats')
  } catch {
    avisa('Error de connexió. Torna-ho a provar.')
  } finally {
    pendent = false
  }
}

function seleccionaTir(valor) {
  document.querySelector('#detall-tir').value = valor
  for (const punt of app.querySelectorAll('[data-tir]'))
    punt.classList.toggle('triat', punt.dataset.tir === valor)
}
app.addEventListener('keydown', e => {
  if (e.target.hasAttribute('data-tir') && ['Enter',' '].includes(e.key)) {
    e.preventDefault()
    seleccionaTir(e.target.dataset.tir)
  }
})
app.addEventListener('click', e => {
  const element = e.target.closest('a,button,[data-tir]')
  if (!element) return
  if (element.matches('a') && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
    e.preventDefault()
    navega(element.href)
  }
  const { favorit, edita, elimina, tir } = element.dataset
  if (tir !== undefined) seleccionaTir(tir)
  if (favorit) desa('favorits/' + favorit, 'PUT', { actiu: !dades.favorits.includes(Number(favorit)) })
  if (edita) {
    actualitza(Number(edita))
    app.querySelector('textarea').focus()
  }
  if (elimina && confirm('Vols eliminar aquesta nota?')) desa('notes/' + elimina, 'DELETE')
})

app.addEventListener('change', e => {
  if (e.target.id === 'detall-tir') return seleccionaTir(e.target.value)
  const camp = e.target.dataset.param
  if (!camp) return
  const q = params()
  q.set(camp, e.target.value)
  if (camp === 'c') {
    q.delete('id')
    if (q.get('vista') === 'jugador') q.set('vista','jugadors')
  }
  history.pushState(null, '', '/?' + q)
  actualitza()
  app.querySelector('[data-param="'+camp+'"]')?.focus({preventScroll:true})
})

app.addEventListener('submit', e => {
  e.preventDefault()
  const { id, partit } = e.target.dataset
  const text = e.target.elements.text.value.trim()
  if (!validaNota(text)) return avisa('Escriu una nota d’entre 1 i 400 caràcters.')
  if (id) desa('notes/' + id, 'PUT', { text })
  else desa('notes', 'POST', { partit: Number(partit), text })
})
