import { normalize } from './rdap'

export type Lang = 'curl' | 'node' | 'python' | 'php'

export const LANGS: [Lang, string, string][] = [
  ['curl', 'curl and jq', 'whois.sh'],
  ['node', 'Node.js', 'whois.mjs'],
  ['python', 'Python', 'whois.py'],
  ['php', 'PHP', 'whois.php'],
]

/** Domain names in the text, without doubles. Anything else is handed back in `bad`. */
export function domains(text: string): { good: string[]; bad: string[] } {
  const good = new Set<string>()
  const bad: string[] = []
  for (const word of text.split(/[\s,;]+/).filter(Boolean)) {
    const name = normalize(word)
    if (name) good.add(name)
    else bad.push(word)
  }
  return { good: [...good], bad }
}

export interface Row {
  domain: string
  registered: string | null
  expires: string | null
  registrar: string | null
  status: string[]
  nameservers: string[]
}

/** The same fields as the generated code prints. */
export function pick(data: any, domain: string): Row {
  const date = (action: string) => data.events?.find((e: any) => e.eventAction === action)?.eventDate ?? null
  const registrar = data.entities?.find((e: any) => e.roles?.includes('registrar'))
  return {
    domain,
    registered: date('registration'),
    expires: date('expiration'),
    registrar: registrar?.vcardArray?.[1]?.find((f: any[]) => f[0] === 'fn')?.[3] ?? null,
    status: data.status ?? [],
    nameservers: (data.nameservers ?? []).map((n: any) => n.ldhName.toLowerCase()),
  }
}

const quoted = (names: string[], open: string, close: string) => `${open}\n${names.map((n) => `  "${n}",`).join('\n')}\n${close}`

// The names come from normalize(), so they hold only letters, digits, dots and hyphens.
export function code(lang: Lang, names: string[]): string {
  if (lang === 'curl')
    return `#!/bin/bash
# Put your own contact address here.
agent="my-domain-tool/1.0 (+https://example.com/contact)"

for domain in ${names.join(' ')}; do
  if answer=$(curl -fsSL -A "$agent" "https://rdap.org/domain/$domain"); then
    printf '%s' "$answer" | jq -c --arg domain "$domain" '
      def date(action): [.events[]? | select(.eventAction == action) | .eventDate][0];
      {
        domain: $domain,
        registered: date("registration"),
        expires: date("expiration"),
        registrar: [.entities[]? | select(.roles // [] | index("registrar"))
          | .vcardArray[1][]? | select(.[0] == "fn") | .[3]][0],
        status: (.status // []),
        nameservers: [.nameservers[]?.ldhName | ascii_downcase]
      }'
  else
    echo "$domain: no answer" >&2
  fi
  sleep 1.1 # rdap.org allows 10 requests in 10 seconds
done
`
  if (lang === 'node')
    return `const domains = ${quoted(names, '[', ']')};
// Put your own contact address here.
const agent = "my-domain-tool/1.0 (+https://example.com/contact)";

for (const domain of domains) {
  const res = await fetch(\`https://rdap.org/domain/\${domain}\`, { headers: { "User-Agent": agent } });
  if (res.ok) {
    const data = await res.json();
    const date = (action) => data.events?.find((e) => e.eventAction === action)?.eventDate ?? null;
    const registrar = data.entities?.find((e) => e.roles?.includes("registrar"));
    console.log(JSON.stringify({
      domain,
      registered: date("registration"),
      expires: date("expiration"),
      registrar: registrar?.vcardArray?.[1]?.find((f) => f[0] === "fn")?.[3] ?? null,
      status: data.status ?? [],
      nameservers: (data.nameservers ?? []).map((n) => n.ldhName.toLowerCase()),
    }));
  } else {
    console.error(\`\${domain}: HTTP \${res.status}\`);
  }
  await new Promise((done) => setTimeout(done, 1100)); // rdap.org allows 10 requests in 10 seconds
}
`
  if (lang === 'python')
    return `import json
import sys
import time
import urllib.error
import urllib.request

domains = ${quoted(names, '[', ']')}
# Put your own contact address here.
agent = "my-domain-tool/1.0 (+https://example.com/contact)"


def date(data, action):
    return next((e.get("eventDate") for e in data.get("events", []) if e.get("eventAction") == action), None)


def registrar(data):
    for entity in data.get("entities", []):
        if "registrar" in entity.get("roles", []):
            return next((f[3] for f in entity.get("vcardArray", [None, []])[1] if f[0] == "fn"), None)


for domain in domains:
    request = urllib.request.Request("https://rdap.org/domain/" + domain, headers={"User-Agent": agent})
    try:
        with urllib.request.urlopen(request, timeout=20) as answer:
            data = json.load(answer)
        print(json.dumps({
            "domain": domain,
            "registered": date(data, "registration"),
            "expires": date(data, "expiration"),
            "registrar": registrar(data),
            "status": data.get("status", []),
            "nameservers": [n["ldhName"].lower() for n in data.get("nameservers", [])],
        }))
    except urllib.error.URLError as error:
        print(f"{domain}: {error}", file=sys.stderr)
    time.sleep(1.1)  # rdap.org allows 10 requests in 10 seconds
`
  return `<?php
$domains = ${quoted(names, '[', ']')};
// Put your own contact address here.
$agent = "my-domain-tool/1.0 (+https://example.com/contact)";
$context = stream_context_create(["http" => ["user_agent" => $agent, "timeout" => 20]]);

function first(array $list, callable $test) {
    foreach ($list as $item) {
        if ($test($item)) return $item;
    }
    return null;
}

foreach ($domains as $domain) {
    $answer = @file_get_contents("https://rdap.org/domain/$domain", false, $context);
    $data = $answer === false ? null : json_decode($answer, true);
    if ($data) {
        $date = fn($action) => first($data["events"] ?? [], fn($e) => $e["eventAction"] === $action)["eventDate"] ?? null;
        $registrar = first($data["entities"] ?? [], fn($e) => in_array("registrar", $e["roles"] ?? []));
        echo json_encode([
            "domain" => $domain,
            "registered" => $date("registration"),
            "expires" => $date("expiration"),
            "registrar" => first($registrar["vcardArray"][1] ?? [], fn($f) => $f[0] === "fn")[3] ?? null,
            "status" => $data["status"] ?? [],
            "nameservers" => array_map(fn($n) => strtolower($n["ldhName"]), $data["nameservers"] ?? []),
        ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE), "\\n";
    } else {
        fwrite(STDERR, "$domain: no answer\\n");
    }
    usleep(1100000); // rdap.org allows 10 requests in 10 seconds
}
`
}
