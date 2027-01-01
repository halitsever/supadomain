export interface Options { version: string; user: string; password: string; database: string; inside: boolean }

/** In a compose file `$` starts a variable, so a real one is written twice. JSON strings are valid YAML. */
const yaml = (text: string) => JSON.stringify(text.replace(/\$/g, '$$$$'))

/** encodeURIComponent leaves ! ' ( ) * alone, and some of them trip a shell. */
const encode = (text: string) => encodeURIComponent(text).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)

export const uri = ({ user, password, database, inside }: Options, host = inside ? 'mongo' : 'localhost') =>
  `mongodb://${encode(user)}:${encode(password)}@${host}:27017/${encode(database)}?authSource=admin`

export const compose = ({ version, user, password, inside }: Options) => `services:
  mongo:
    image: mongo:${version}
    restart: unless-stopped
    environment:
      MONGO_INITDB_ROOT_USERNAME: ${yaml(user)}
      MONGO_INITDB_ROOT_PASSWORD: ${yaml(password)}
${inside ? '' : '    ports:\n      - "127.0.0.1:27017:27017"\n'}    volumes:
      - mongo_data:/data/db
    healthcheck:
      test: ["CMD", "mongosh", "--quiet", "--eval", "db.adminCommand('ping').ok"]
      interval: 10s
      timeout: 5s
      retries: 5
      start_period: 20s

volumes:
  mongo_data:
`

export const test = (options: Options) => `docker compose exec mongo mongosh --quiet '${uri(options, 'localhost')}' --eval 'db.runCommand({ ping: 1 }).ok'`

/** MongoDB forbids these in a database name, or the name is taken by the server. */
export function problem({ user, password, database }: Options): string {
  if (!user.trim() || !password) return 'Enter a user name and a password.'
  if (/[\x00-\x1f]/.test(user + password)) return 'Use a user name and password without line breaks or tabs.'
  if (!/^[^/\\. "$*<>:|?\x00-\x1f]{1,63}$/.test(database)) return 'A database name has up to 63 characters and no spaces, dots, slashes or $.'
  return ''
}

/** 24 characters from an alphabet without look-alikes. Values past the last full round are thrown away, so each is equally likely. */
export function random(length = 24): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
  const limit = 256 - (256 % letters.length)
  let out = ''
  while (out.length < length) for (const n of crypto.getRandomValues(new Uint8Array(length))) if (n < limit && out.length < length) out += letters[n % letters.length]
  return out
}
