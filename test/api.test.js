import test from 'node:test'
import assert from 'node:assert/strict'

const base = process.env.TEST_URL
test('La ruta de salut consulta la BD i identifica la versió', { skip: !base }, async () => {
  const resposta = await fetch(base + '/salut')
  assert.equal(resposta.status, 200)
  assert.equal(resposta.headers.get('cache-control'), 'no-store')
  const dades = await resposta.json()
  assert.equal(dades.ok, true)
  if (process.env.GITHUB_SHA) assert.equal(dades.commit, process.env.GITHUB_SHA)
})

test('SSR, favorits, CRUD de notes i separació per navegador', { skip: !base }, async () => {
  const inici = await fetch(base)
  const html = await inici.text()
  assert.match(html.split('<script type="application/json"')[0], /<b>Real Zaragoza<\/b>/)
  const cookie = inici.headers.get('set-cookie').split(';')[0]
  function peticio(ruta, method, dades, galeta = cookie) {
    return fetch(base+'/api/'+ruta, { method, headers: {cookie:galeta,'content-type':'application/json'},
      body: JSON.stringify(dades) })
  }
  assert.equal((await peticio('notes','POST',{partit:24,text:' '})).status,400)
  const text = 'Pressió alta </script>'
  const resposta = await peticio('notes','POST',{partit:24,text})
  const {notes} = await resposta.json()
  assert.equal(notes[0].text,text)
  const ruta = 'notes/'+notes[0].id
  assert.equal((await peticio(ruta,'DELETE',{},'')).status,404)
  const canvi = await peticio(ruta,'PUT',{text:'Bloc baix'})
  assert.equal((await canvi.json()).notes[0].text,'Bloc baix')
  const fav = await peticio('favorits/24','PUT',{actiu:true})
  assert.deepEqual((await fav.json()).favorits,[24])
  const pagina = await fetch(base+'/?vista=partit&id=24',{headers:{cookie}})
  assert.match(await pagina.text(), /<p>Bloc baix<\/p>/)
  assert.equal((await (await peticio(ruta,'DELETE',{})).json()).notes.length,0)
  assert.deepEqual((await (await peticio('favorits/24','PUT',{actiu:false})).json()).favorits,[])
})
