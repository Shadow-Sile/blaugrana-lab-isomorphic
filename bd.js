import pg from 'pg'

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5 })
pool.on('error', err => console.error('Connexió PostgreSQL', err.code))

export async function preparaBD() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS favorits (
      usuari text NOT NULL, partit integer NOT NULL,
      PRIMARY KEY (usuari, partit)
    );
    CREATE TABLE IF NOT EXISTS notes (
      id serial PRIMARY KEY, usuari text NOT NULL, partit integer NOT NULL,
      text varchar(400) NOT NULL CHECK (length(trim(text)) > 0)
    );
    CREATE INDEX IF NOT EXISTS notes_usuari ON notes(usuari);
  `)
}

export async function llegeix(usuari) {
  const fav = await pool.query('SELECT partit FROM favorits WHERE usuari=$1', [usuari])
  const notes = await pool.query('SELECT id, partit, text FROM notes WHERE usuari=$1 ORDER BY id DESC', [usuari])
  return { favorits: fav.rows.map(f => f.partit), notes: notes.rows }
}

export function favorit(usuari, partit, actiu) {
  const sql = actiu ? 'INSERT INTO favorits VALUES ($1,$2) ON CONFLICT DO NOTHING'
                    : 'DELETE FROM favorits WHERE usuari=$1 AND partit=$2'
  return pool.query(sql, [usuari, partit])
}

export function crea(usuari, partit, text) {
  return pool.query(`INSERT INTO notes (usuari, partit, text)
    SELECT $1,$2,$3 WHERE (SELECT count(*) FROM notes WHERE usuari=$1) < 100`,
    [usuari, partit, text])
}

export function edita(usuari, id, text) {
  return pool.query('UPDATE notes SET text=$3 WHERE usuari=$1 AND id=$2', [usuari, id, text])
}

export function elimina(usuari, id) {
  return pool.query('DELETE FROM notes WHERE usuari=$1 AND id=$2', [usuari, id])
}

export const tancaBD = () => pool.end()
