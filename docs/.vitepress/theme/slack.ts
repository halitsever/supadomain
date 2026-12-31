export type Mention = 'none' | 'here' | 'channel'
export type Format = 'curl' | 'python' | 'node' | 'json'

export interface Draft {
  text: string
  link: string
  image: string
  mention: Mention
}

/** Slack reads these three characters as control characters. */
export const escapeText = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function webUrl(raw: string): string | null {
  try {
    const url = new URL(raw.trim())
    return /^https?:$/.test(url.protocol) && url.hostname.includes('.') ? url.href : null
  } catch {
    return null
  }
}

/** The first thing Slack would trip over, or an empty string. */
export function problem(draft: Draft): string {
  if (!draft.text.trim()) return 'Write a message first. Slack refuses a body without text.'
  if (draft.link.trim() && !webUrl(draft.link)) return 'The link has to be a full address, such as https://example.com/status.'
  if (draft.image.trim() && !webUrl(draft.image)) return 'The image has to be a full public address, such as https://example.com/chart.png.'
  if (draft.image.trim() && /\.(webp|svg|avif|bmp|tiff?|heic|pdf|mp4|mov|html?)$/i.test(new URL(draft.image.trim()).pathname)) return 'Slack shows only png, jpg and gif images.'
  if (escapeText(draft.text).length > 2800) return 'Too long: Slack allows 3,000 characters in one section of text.'
  return ''
}

export function payload(draft: Draft): Record<string, unknown> {
  const link = webUrl(draft.link)
  const parts = [draft.mention === 'none' ? '' : `<!${draft.mention}>`, escapeText(draft.text.trim())].filter(Boolean)
  const text = parts.join(' ') + (link ? `\n<${escapeText(link).replace(/\|/g, '%7C')}|Open the link>` : '')
  const image = webUrl(draft.image)
  if (!image) return { text }
  return {
    text,
    blocks: [
      { type: 'section', text: { type: 'mrkdwn', text } },
      { type: 'image', image_url: image, alt_text: 'Image from the webhook' },
    ],
  }
}

export function code(draft: Draft, format: Format): string {
  const json = JSON.stringify(payload(draft), null, 2)
  if (format === 'json') return json
  if (format === 'curl')
    return `curl -X POST -H 'Content-type: application/json' \\\n  --data @- "$SLACK_WEBHOOK_URL" <<'JSON'\n${json}\nJSON`
  if (format === 'python')
    return `import json, os, urllib.request

message = ${json}

request = urllib.request.Request(
    os.environ["SLACK_WEBHOOK_URL"],
    data=json.dumps(message).encode(),
    headers={"Content-type": "application/json"},
)
print(urllib.request.urlopen(request).read().decode())`
  return `const message = ${json}

const response = await fetch(process.env.SLACK_WEBHOOK_URL, {
  method: 'POST',
  headers: { 'Content-type': 'application/json' },
  body: JSON.stringify(message),
})
console.log(response.status, await response.text())`
}
