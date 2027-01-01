---
title: "Free WHOIS API With No Key: Scripts for Your Domains"
titleTemplate: false
description: "Get WHOIS data as JSON with no key and no sign-up. Enter your domains, copy a script for curl, Node.js, Python or PHP, and compare free limits of other APIs."
headline: "A free WHOIS API: query RDAP and get JSON back"
date: "2026-11-28"
updated: "2027-01-01"
keyword: "whois api"
faq: [{"q": "Is there a free WHOIS API?", "a": "For gTLDs, RDAP is one. Every gTLD registry and registrar must run an RDAP server that answers HTTPS requests with JSON, with no key. Public redirectors such as rdap.org send you to the right server."}, {"q": "Do I need an API key for RDAP?", "a": "No, not for public data. Servers may rate-limit you with HTTP 429, and some answer 403 to clients they do not like, so send a descriptive User-Agent and pause between requests."}, {"q": "Why does my RDAP request return 404?", "a": "The name may not be registered, you may have queried a subdomain, or the TLD has no RDAP server in IANA's bootstrap file, which is the case for many ccTLDs such as .io and .de."}]
---

# A free WHOIS API: query RDAP and get JSON back

<p class="post-meta">By <a href="https://halit.org">Halit Sever</a> · <time datetime="2026-11-28">28 November 2026</time> · Updated <time datetime="2027-01-01">1 January 2027</time></p>

<p class="lead">Most WHOIS APIs are paid services that parse text WHOIS replies into JSON. For gTLD domains you often do not need one: the registries already answer in JSON over RDAP, the protocol that replaced WHOIS, with no key and no sign-up. Enter your domains, pick a language and copy the script.</p>

<RdapCode />

Each script prints one line of JSON per domain. We ran all four on 1 January 2027 with the same names, and they gave the same fields. The curl, Node.js and Python scripts asked rdap.org live. The PHP one read saved copies of the same answers.

## Why RDAP works as a WHOIS API

WHOIS on port 43 returns free-form text whose layout differs per registry. RDAP returns JSON in a format fixed by [RFC 9083](https://www.rfc-editor.org/rfc/rfc9083), over plain HTTPS. ICANN's [RDAP page](https://www.icann.org/rdap) says all gTLD registries and registrars must provide RDAP, and that since 28 January 2025 they no longer have to provide WHOIS (.com, .name and .post excepted). ICANN's own [lookup tool](/blog/icann-lookup) is an RDAP client.

Each TLD has its own RDAP server. IANA publishes which one in a bootstrap file, `https://data.iana.org/rdap/dns.json`; on 1 January 2027 it covered 1,205 endings. You can read that file yourself, or call a redirector such as [rdap.org](https://about.rdap.org/), which answers with an HTTP 302 to the right registry:

```bash
curl -sI https://rdap.org/domain/example.com | grep -i -E '^HTTP|^location'
```

```text
HTTP/2 302
location: https://rdap.verisign.com/com/v1/domain/example.com
```

## A lookup in curl

```bash
curl -sL -H 'Accept: application/rdap+json' https://rdap.org/domain/wikipedia.org \
  | jq '{name: .ldhName, status, events: [.events[] | {(.eventAction): .eventDate}]}'
```

The fields you usually want:

| Field | Where it is |
| --- | --- |
| Expiry date | `events[]` with `eventAction` `expiration` |
| Creation date | `events[]` with `eventAction` `registration` ([domain age](/blog/domain-age)) |
| Status | `status[]`, in RDAP spelling such as `client transfer prohibited` ([status codes](/blog/domain-status-codes)) |
| Registrar | the `entities[]` item whose `roles` include `registrar`, name in its `vcardArray` |
| Nameservers | `nameservers[].ldhName` |
| Contacts | other `entities[]`, usually redacted ([why](/blog/rdap-server-redacted-the-value)) |

## If a request fails

- **403.** rdap.org refuses the default User-Agent of Node. We got a 403 for `node` on 28 November 2026 and again on 1 January 2027, and the normal redirect with a descriptive one. Put your own name and contact address in the script.
- **404.** The name is not registered, it is a subdomain, or its ending has no RDAP server.
- **429.** You went too fast. rdap.org allows [10 requests in 10 seconds](https://about.rdap.org/), so the scripts wait 1.1 seconds after each name. For long lists, read IANA's file once and ask each registry directly.

The [domain expiry checker](/domain-expiry-checker/) on this site does the lookup in your browser for a whole list and sorts it by date.

## Free WHOIS APIs compared

These answer for endings that RDAP does not cover, or save you the parsing. The limits are from each provider's own page on 1 January 2027. We did not test the services.

| API | Key | Free limit |
| --- | --- | --- |
| RDAP through rdap.org | No | 10 requests in 10 seconds |
| [Domainee](https://domainee.dev/free-apis/whois-lookup) | No | 30 a minute, 500 a day |
| [WhoisJSON](https://whoisjson.com/free-domain-api) | Yes | 20 a minute, 1,000 a month |
| [WhoisXML API](https://whois.whoisxmlapi.com/) | Yes | 500 requests in total |
| [who-dat](https://github.com/Lissy93/who-dat) | No | None if you host it yourself |

Domainee is built on RDAP too, so it has the same gaps. who-dat is open source. It asks RDAP first and falls back to WHOIS, which helps with endings such as .io.

## Limits compared with a paid WHOIS API

- **No RDAP for many ccTLDs.** On 1 January 2027, .io, .co, .me, .us, .de, .eu, .es, .it, .ch, .se and .tr were not in the bootstrap file, so you get a 404. .uk, .fr, .nl, .ca, .au, .in, .br, .pl and .ai were. Paid APIs often scrape the missing registries' WHOIS or web pages. See [no registry RDAP server was identified](/blog/no-registry-rdap-server).
- **Not every registry publishes every field.** In our run, `nic.uk` came back with a registrar and nameservers but no dates.
- **Rate limits.** Registries and rdap.org can answer bursts with HTTP 429 or 403. Pause between requests and cache answers; expiry dates change about once a year.
- **Redacted contacts.** RDAP will not tell you who owns a domain when the registrar withholds it. No legitimate API can, apart from the disclosure processes ICANN describes.
- **No history.** RDAP answers with the current record only. Historic WHOIS is a separate, paid kind of product.

## Where Supadomain uses it

[Supadomain](/) calls `https://rdap.org/domain/<name>` from its server when you add a domain, once a day after that and whenever you press **Refresh**, and keeps the expiration, registration and last-changed events plus the nameservers (`server/rdap-query.ts`). That request carries its own User-Agent, because in a test on 28 November 2026 the same call with Node's default one got the 403 described above. Set a User-Agent in your own code too. The [RDAP vs WHOIS guide](/guide/rdap-vs-whois) compares the two protocols in more depth.

## FAQ

### Is there a free WHOIS API?

For gTLDs, RDAP is one. Every gTLD registry and registrar must run an RDAP server that answers HTTPS requests with JSON, with no key. Public redirectors such as rdap.org send you to the right server.

### Do I need an API key for RDAP?

No, not for public data. Servers may rate-limit you with HTTP 429, and some answer 403 to clients they do not like, so send a descriptive User-Agent and pause between requests.

### Why does my RDAP request return 404?

The name may not be registered, you may have queried a subdomain, or the TLD has no RDAP server in IANA's bootstrap file, which is the case for many ccTLDs such as .io and .de.

## Related posts

- [ICANN Lookup: what the registration data tool shows](/blog/icann-lookup)
- [Domain age: how to check when a domain was registered](/blog/domain-age)
- [Find a domain's expiry date with one RDAP command](/blog/check-domain-expiry-date)
- [All posts](/blog/)
