import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { render, plantilla, validaNota } from '../public/vistes.js'

const partits = JSON.parse(readFileSync(new URL('../data/partits.json',import.meta.url)))
const dades = { partits, notes: [], favorits: [] }
test('Els trets dels jugadors coincideixen amb els del mapa', () => {
  assert.equal(partits.length, 24)
  for (const p of partits) {
    assert.equal(p.tirs.length, p.jugadors.reduce((n,j)=>n+j.tirs,0))
  }
  assert.equal(plantilla(partits).reduce((n,j)=>n+j.tirs,0),479)
})
test('El resum conté dades i el filtre recalcula la vista', () => {
  const html = render(dades,new URLSearchParams())
  assert.match(html, /<strong>24<\/strong>/)
  assert.match(html, /Raphinha/)
  const copa = render(dades,new URLSearchParams('c=Copa+del+Rei'))
  assert.match(copa, /Real Zaragoza/)
  assert.doesNotMatch(copa, /Manchester City/)
})
test('Validació i escapament de les notes', () => {
  for (const valor of ['', '   ', null, 'x'.repeat(401)]) assert.equal(validaNota(valor),false)
  assert.equal(validaNota('Pressió alta'),true)
  const notes = [{partit:24,id:1,text:'<script>alert(1)</script>'}]
  const html = render({...dades,notes},new URLSearchParams('vista=partit&id=24'))
  assert.match(html,/&lt;script&gt;/)
  assert.doesNotMatch(html,/<script>/)
})
