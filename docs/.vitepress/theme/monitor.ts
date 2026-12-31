import { normalize } from './rdap'

export type Alert = 'slack' | 'discord' | 'ntfy' | 'github'
export const MOST = 100

export function names(text: string) {
  const good = new Set<string>()
  const bad: string[] = []
  for (const part of text.split(/[\s,;"']+/).filter(Boolean)) {
    const name = normalize(part)
    if (name) good.add(name)
    else bad.push(part)
  }
  return { good: [...good].slice(0, MOST), bad }
}

const SEND: Record<Exclude<Alert, 'github'>, string> = {
  slack: `jq -n --arg text "$report" '{text: $text}' |
  curl -fsS -H 'Content-Type: application/json' --data @- "$ALERT_URL"`,
  discord: `jq -n --arg text "$report" '{content: $text[0:1900]}' |
  curl -fsS -H 'Content-Type: application/json' --data @- "$ALERT_URL"`,
  ntfy: `printf '%s\\n' "$report" |
  curl -fsS -H 'Title: Domains to renew' --data-binary @- "$ALERT_URL"`,
}

/** A POSIX shell script. It asks each registry itself, from IANA's list, so no lookup service has to be up. */
export function script(domains: string[], days: number, alert: Alert): string {
  const end = alert === 'github' ? 'printf \'%s\\n\' "$report"\nexit 1' : `${SEND[alert]}`
  return `#!/bin/sh
# Warns before a domain expires. Needs curl and jq.
WARN_DAYS=${days}
DOMAINS="
${domains.join('\n')}
"

now=$(date +%s)
servers=$(curl -fsS --retry 3 https://data.iana.org/rdap/dns.json) || exit 1
report=""

for domain in $DOMAINS; do
  server=$(printf '%s' "$servers" | jq -r --arg tld "\${domain##*.}" \\
    '[.services[] | select(.[0] | index($tld)) | .[1][] | select(startswith("https"))][0] // empty')
  days=""
  if [ -n "$server" ]; then
    days=$(curl -fsSL --retry 3 --max-time 30 "\${server%/}/domain/$domain" | jq -r --argjson now "$now" \\
      '[.events[]? | select(.eventAction == "expiration") | .eventDate[0:10]][0] // empty
       | (. + "T00:00:00Z" | fromdateiso8601) - $now | . / 86400 | ceil')
  fi

  if [ -z "$days" ]; then
    line="$domain: no expiry date found, check it by hand"
  elif [ "$days" -lt 0 ]; then
    line="$domain: expired $((0 - days)) days ago"
  else
    line="$domain: $days days left"
  fi
  echo "$line"

  if [ -z "$days" ] || [ "$days" -le "$WARN_DAYS" ]; then
    report="$report$line
"
  fi
  sleep 1
done

[ -n "$report" ] || exit 0
${end}
`
}

/** What runs the script once a day. The minute is not 0, because GitHub is busiest then. */
export function schedule(alert: Alert): string {
  if (alert !== 'github') return `17 8 * * * ALERT_URL='PUT-YOUR-URL-HERE' sh "$HOME/check-domains.sh"`
  return `name: Domains
on:
  schedule:
    - cron: "17 8 * * *"
  workflow_dispatch:
permissions:
  contents: read
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - run: sh check-domains.sh`
}
