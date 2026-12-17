# Blaugrana Lab

[Obre l’aplicació a Railway](https://blaugrana-lab-isomorphic-production.up.railway.app/) · [Proves de GitHub Actions](https://github.com/Shadow-Sile/blaugrana-lab-isomorphic/actions)

Projecte d’AEA3. He adaptat una versió anterior de Blaugrana Lab per estudiar el renderitzat isomòrfic amb HTML, CSS i JavaScript. Express genera la primera pàgina. El navegador reutilitza les mateixes funcions per canviar de vista i recalcular les estadístiques.

## Una prova en un minut

1. Obre el resum i tria **Champions**. El recompte passa de 24 a 6 partits i de 91 a 20 gols a favor.
2. Al mapa del Manchester City, tria el tir de Raphinha del minut 78. El punt queda ressaltat.
3. Entra a **Veure el partit i les notes**, marca l’estrella i escriu una observació. Recarrega la pàgina per comprovar que tant la nota com el favorit es conserven. Pots editar la nota i eliminar-la.
4. A **Jugadors**, obre una fitxa. A **Comparador**, selecciona dos jugadors. Els totals respecten el filtre de competició.

Els favorits i les notes pertanyen al navegador. Una galeta aleatòria HttpOnly amb una durada de 90 dies identifica la sessió. A PostgreSQL se’n desa un resum SHA-256. Esborrar la galeta implica perdre l’accés a les anotacions. És una demostració sense comptes d’usuari. Evita escriure-hi informació privada.

## On es veu l’isomorfisme?

| Fase | Què passa | Codi |
|---|---|---|
| Renderitzat al servidor (SSR) | Express llegeix els paràmetres de la URL i el quadern de PostgreSQL. Crida `render(dades, params)` i insereix el resultat a la plantilla HTML. | [server.js](server.js) i [index.html](index.html) |
| Hidratació manual | El navegador llegeix les dades JSON incloses al document i connecta els esdeveniments a l’HTML existent. Es conserva el contingut inicial. | [public/client.js](public/client.js) |
| Renderitzat al client (CSR) | Quan canvia un filtre, el navegador actualitza la URL amb `history.pushState`, torna a cridar `render` i substitueix el contingut de la vista. El botó enrere funciona amb `popstate`. | [public/vistes.js](public/vistes.js) |
| Escriptura | El client envia JSON amb `fetch`. El servidor valida la petició, executa una consulta SQL parametritzada i retorna el quadern actualitzat. | [bd.js](bd.js) |

El mòdul compartit exporta `render`, `plantilla` i `validaNota`. No necessita accedir a `window`, al DOM ni a PostgreSQL. Tant el client com el servidor comproven el text de les notes. El servidor aplica la validació encara que la petició arribi directament a l’API.

**Comprova-ho al navegador.** Obre [el resum de Champions](https://blaugrana-lab-isomorphic-production.up.railway.app/?vista=resum&c=Champions) i mira el codi font de la pàgina. Dins de `<main>` ja hi ha els sis partits comptabilitzats i el mapa en SVG. Amb JavaScript desactivat encara es veuen les dades. Torna’l a activar i comprova a la pestanya Network que canviar de competició no descarrega cap document HTML nou.

## Dades i criteris

- [partits.json](data/partits.json) és una mostra fixa del projecte original Blaugrana Lab, amb estadístiques de partit procedents de les fitxes d’ESPN segons la documentació del projecte. Inclou 24 partits del 23 d’agost al 15 de desembre de 2026 i 479 tirs del Barça. Les dades serveixen per practicar i no s’actualitzen en directe.
- El marcador segueix l’ordre local–visitant. Les victòries, els empats i les derrotes es calculen des del punt de vista del Barça. La possessió és la mitjana aritmètica dels percentatges dels partits seleccionats.
- Els gràfics petits mostren fins a 12 partits en ordre cronològic i amb escala pròpia. Representen la diferència de gols, els gols a favor, els gols en contra i la possessió.
- Les coordenades del mapa estan arrodonides i poden coincidir. El selector permet consultar també els tirs superposats. El groc indica gol. Contra el Villarreal, el Racing Santander i el Rayo Vallecano hi ha un gol a favor sense tir propi associat a cada partit. Es conserva el marcador i només es compten els gols atribuïts a cada jugador.
- L’aplicació no distribueix vídeos, dades de seguiment continu ni escuts oficials. És un projecte acadèmic independent del club.

## API

| Mètode | Ruta | Operació |
|---|---|---|
| GET | `/salut` | Comprova l’accés a PostgreSQL i mostra el commit de Railway |
| GET | `/api/quadern` | Llegeix els favorits i les notes de la sessió |
| PUT | `/api/favorits/:partit` | Marca o desmarca amb `{"actiu":true}` o `{"actiu":false}` |
| POST | `/api/notes` | Crea una nota amb `{"partit":22,"text":"Pressió alta"}` |
| PUT | `/api/notes/:id` | Modifica una nota amb `{"text":"Bloc baix"}` |
| DELETE | `/api/notes/:id` | Elimina una nota de la sessió amb un cos JSON `{}` |

Les escriptures fan servir `Content-Type: application/json`. Cada nota admet fins a 400 caràcters i el quadern té un límit de 100 notes.

## Execució local

Amb Docker, des de l’arrel del repositori, executa

```sh
docker build -t blaugrana-lab .
docker run --rm -p 127.0.0.1:3000:3000 -e NODE_ENV=production -v blaugrana-pg:/var/lib/postgresql/data blaugrana-lab
```

Obre [localhost:3000](http://localhost:3000). El volum conserva les taules entre execucions. En producció la galeta és segura. Per treballar en local amb Node.js 22 i una base PostgreSQL pròpia, defineix `DATABASE_URL` a l’entorn amb accés a una base buida i executa

```sh
npm ci
npm start
```

Per comprovar la sintaxi i executar totes les proves, amb l’aplicació de proves en marxa, obre una altra terminal i executa

```sh
npm ci
npm run check
TEST_URL=http://127.0.0.1:3000 npm test
```

Sense `TEST_URL`, l’ordre `npm test` executa només les proves unitàries.

## Desplegament i CI/CD

[GitHub Actions](.github/workflows/ci.yml) valida la sintaxi, construeix el contenidor, arrenca PostgreSQL, consulta `/salut` i executa les proves a cada push i pull request. Railway segueix la branca `main` amb «Wait for CI» activat. Quan les proves passen, Railway desplega automàticament el commit. Si fallen, es manté la versió anterior. El control de salut de Railway comprova el servidor i les taules abans d’acceptar el desplegament.

Per verificar el desplegament, compara el camp `commit` de [la ruta de salut](https://blaugrana-lab-isomorphic-production.up.railway.app/salut) amb el SHA de l’última execució correcta de `main` a [GitHub Actions](https://github.com/Shadow-Sile/blaugrana-lab-isomorphic/actions). En local, el camp val `null` si no s’ha definit `RAILWAY_GIT_COMMIT_SHA`.

Per adaptar-se al límit de serveis del pla gratuït, el [Dockerfile](Dockerfile) inclou Node.js i PostgreSQL 15. [inici.sh](inici.sh) inicialitza el volum només si està buit, arrenca PostgreSQL amb un sòcol Unix local i executa l’aplicació amb un usuari sense privilegis. Només s’exposa el port HTTP de l’aplicació. Aquesta configuració utilitza una sola rèplica.

Per reproduir el desplegament, connecta el repositori a un servei de Railway, munta un volum a `/var/lib/postgresql/data`, configura `NODE_ENV=production` i `PORT=8080` i genera un domini per al port 8080. A la configuració del servei, activa el desplegament automàtic de `main` i «Wait for CI». Afegeix `/salut` com a control de salut amb un temps límit de 120 segons. Si es defineix `DATABASE_URL`, l’aplicació utilitza el PostgreSQL extern i omet l’arrencada del servidor local.
