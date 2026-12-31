---
title: "Slack Webhook URL: Create One and Build the Message"
titleTemplate: false
description: "Get a Slack webhook URL in four steps, then build the message to send: text, link or image, as curl, Python or Node.js. With Slack's error codes explained."
headline: "How to get a Slack webhook URL"
date: "2026-11-28"
updated: "2026-12-31"
keyword: "slack webhook url"
faq: [{"q": "Where do I find my Slack webhook URL?", "a": "In your Slack app's settings at api.slack.com/apps, under Incoming Webhooks, in the list called Webhook URLs for Your Workspace."}, {"q": "Can one Slack webhook post to several channels?", "a": "No. Each incoming webhook URL is tied to one channel. Add another webhook for each extra channel."}, {"q": "Can a Slack webhook send an image?", "a": "Yes, from a public web address. Add an image block with image_url and alt_text. A webhook cannot upload a file from your computer."}, {"q": "Is a Slack webhook URL secret?", "a": "Yes. Anyone who has it can post into the channel. Slack looks for leaked webhook URLs and revokes them."}]
---

# How to get a Slack webhook URL

<p class="post-meta">By <a href="https://halit.org">Halit Sever</a> · <time datetime="2026-11-28">28 November 2026</time> · Updated <time datetime="2026-12-31">31 December 2026</time></p>

<p class="lead">A Slack webhook URL is an address that posts a message into one channel when you send it JSON. You get it by creating a Slack app, turning on Incoming Webhooks and picking a channel. The first half of this page gets you the address, the second half builds the message.</p>

## Create the webhook

These steps follow Slack's guide to [sending messages with incoming webhooks](https://docs.slack.dev/messaging/sending-messages-using-incoming-webhooks/).

1. Open [api.slack.com/apps](https://api.slack.com/apps) and click **Create New App**. Select **Pick features** and click **Continue**, give the app a name and choose the workspace. An existing app works too.
2. In the app settings, open **Incoming Webhooks** and switch **Activate Incoming Webhooks** on.
3. Click **Add New Webhook to Workspace**.
4. Pick the channel the app should post to and click **Authorize**. For a private channel you have to be a member of it first.

The new address appears under **Webhook URLs for Your Workspace**. It looks like this:

```text
https://hooks.slack.com/services/<workspace ID>/<webhook ID>/<secret>
```

The workspace ID starts with `T`, the webhook ID with `B`, and the last part is a random secret.

GovSlack workspaces use the `slack-gov.com` domain instead of `slack.com`.

**Is your address different?** One that starts with `https://hooks.slack.com/triggers` belongs to a workflow in Slack's Workflow Builder. It expects the variables you set up in that workflow, so the messages below are not for it. Slack explains it in its [help article](https://slack.com/help/articles/360041352714).

## Build the message

Fill in what you want to say and copy the result. The three characters `&`, `<` and `>` are [replaced for you](https://docs.slack.dev/messaging/formatting-message-text#escaping), because Slack reads them as commands.

<SlackMessage />

Put the address in a variable first, so it stays out of your code and your shell history. In bash:

```bash
read -rs SLACK_WEBHOOK_URL    # paste the URL, then press Enter
export SLACK_WEBHOOK_URL
```

A working webhook answers HTTP 200 with the plain text `ok`, and the message shows up in the channel. If that works, any problem later is in the tool that sends the message, not in Slack.

The Node.js version uses `await` at the top level, so save it as a `.mjs` file.

## Send an image

A webhook can show an image that is already on the web. Slack's [image block](https://docs.slack.dev/reference/block-kit/blocks/image-block) takes a public address to a png, jpg or gif file and needs a short description in `alt_text`. Keep the normal `text` next to it, as the builder does.

A webhook cannot upload a file from your computer. Put the file on a public address first, or use a Slack app with a bot token.

## Format the text

Slack uses [its own marks](https://docs.slack.dev/messaging/formatting-message-text), which look like Markdown but are not the same:

| You write | You get |
| --- | --- |
| `*bold*` | bold, with one star |
| `_italic_` | italic |
| `<https://example.com\|status page>` | a link with its own text |
| `<!here>` | a notice to active members |
| `<!channel>` | a notice to everyone in the channel |

## Error responses

When something is wrong, Slack answers with an error name in the body. The [status codes](https://docs.slack.dev/changelog/2016-05-17-changes-to-errors-for-incoming-webhooks) are from Slack's own list; `no_team` was seen when a made-up address was tried on 31 December 2026.

- **`invalid_payload` (400):** The body is not valid JSON. Compare it with the builder's result.
- **`no_text`:** Add a `text` field.
- **`no_team` (404):** The first part of the address is wrong. Copy the whole address again.
- **`no_service`:** The webhook was turned off, removed or never existed. Create a new one.
- **`no_active_hooks`:** The webhook is turned off.
- **`invalid_token`:** The last part of the address is wrong or no longer valid.
- **`channel_not_found` (404):** The channel no longer exists.
- **`channel_is_archived` (410):** Pick another channel with a new webhook.
- **`action_prohibited` (403):** An admin blocked this way of posting. Ask them; retrying won't help.
- **`posting_to_general_channel_denied`:** Posting to #general is restricted. Use another channel.
- **HTTP 429:** Too many messages. Wait the seconds given in the `Retry-After` header.

Slack [allows one message per second](https://docs.slack.dev/apis/web-api/rate-limits) for each webhook, with short bursts above that.

## What a webhook cannot do

- **Post to more than one channel.** Each URL belongs to one channel. For a second channel, add a second webhook.
- **Change the name or icon per message.** Channel, user name and icon come from the app's settings and cannot be overridden in the payload.
- **Delete what it posted.** For that you need the Web API with a bot token.
- **Tell you the message's ID.** The answer is only `ok`. To [reply in a thread](https://docs.slack.dev/messaging/sending-messages-using-incoming-webhooks#threads) you have to look up the first message's `ts` another way and send it as `thread_ts`.

## Keep the URL secret

Anyone with the URL can post into your channel. Slack's docs call it a secret, ask you not to share it online or commit it to a public repository, and say Slack actively looks for leaked webhook URLs and revokes them. If one leaks, add a new webhook and replace the old URL everywhere it was saved.

## Use it in Supadomain

[Supadomain](/) sends its domain expiry alerts to one incoming webhook:

1. Open **Notifications** in the sidebar.
2. Paste the URL into **Incoming webhook URL** and press **Save**.
3. Press **Send test** and check the channel.

Look at the channel, not only at the app's success message. In the current code, `server/utils/notifications/slack.ts` catches a failed request and only writes it to the server log, so the test reports success even when Slack rejected the call. That is one more reason to run the curl test first. Each alert is a Slack attachment with the domain as the title and the days left as the text; the [Slack alerts guide](/guide/slack-alerts) shows the exact JSON and when an alert fires.

## Use it in Prometheus Alertmanager

Alertmanager's Slack receiver takes the same URL in `api_url` under `slack_configs`, as in the [Alertmanager configuration docs](https://prometheus.io/docs/alerting/latest/configuration/#slack_config). The [grafana-docker-compose](https://projects.halit.org/grafana-docker-compose/) stack sends its alerts this way.

## FAQ

### Where do I find my Slack webhook URL?

In your Slack app's settings at api.slack.com/apps, under Incoming Webhooks, in the list called Webhook URLs for Your Workspace.

### Can one Slack webhook post to several channels?

No. Each incoming webhook URL is tied to one channel. Add another webhook for each extra channel.

### Can a Slack webhook send an image?

Yes, from a public web address. Add an image block with `image_url` and `alt_text`. A webhook cannot upload a file from your computer.

### Is a Slack webhook URL secret?

Yes. Anyone who has it can post into the channel. Slack looks for leaked webhook URLs and revokes them.

## Related posts

- [Domain renewal: grace period, redemption and auto-renew](/blog/domain-renewal)
- [Domain expiry scam emails: check the real date first](/blog/domain-expiry-scam-email)
- [Find a domain's expiry date with one RDAP command](/blog/check-domain-expiry-date)
- [All posts](/blog/)
