---
title: 'Domain Expiration Monitoring: Free Script and Alerts'
titleTemplate: false
description: Monitor domain expiration for free. Build a script for your domains that warns you in Slack, Discord, ntfy or by email, or use a self-hosted monitor.
---

# Monitor domain expiration with a free script or a self-hosted tool

The cheapest way to monitor domain expiration is a small script that asks the registry for each date once a day and writes to you when one is close. Enter your domains and pick where the warning should go.

<MonitorScript />

The script needs `curl` and `jq`. It finds the right registry for each domain in [IANA's list](https://data.iana.org/rdap/dns.json) and asks it over RDAP, so it does not depend on a lookup website. It writes nothing when every domain has enough time left.

## Set the script up

**On a server or a Mac that stays on:**

1. Save the script as `check-domains.sh` in your home folder.
2. Run it once with your address: `ALERT_URL='https://...' sh check-domains.sh`. For Slack that is an [incoming webhook URL](/blog/slack-webhook-url), for Discord a channel webhook URL, for ntfy the address of your topic, such as `https://ntfy.sh/your-topic`.
3. To see a test message, set `WARN_DAYS` to 4000 for one run.
4. Run `crontab -e` and add the line above. It runs every day at 08:17.

**Without a server, on GitHub Actions:** put both files in a private repository. The job fails when a domain needs attention, and GitHub notifies you about the failed run if your notification settings allow it. Two rules from [GitHub's documentation](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) matter here: scheduled jobs run only from the default branch, and in a public repository they are switched off after 60 days without activity.

## What the script cannot see

- **Some country endings have no public RDAP server**, `.de` among them. The script says "no expiry date found" for those every day. Take them off the list and put the date in a calendar.
- **It cannot tell you that it stopped.** If the server is off, no warning comes. Keep the registrar's own reminders on as well.
- **It knows the registry's date, not your payment.** A domain with auto-renew and an expired card looks the same as a healthy one until the date is near.

To check a list once, without setting anything up, use the [domain expiry checker](/domain-expiry-checker/).

## Other ways to keep track

### Rely on the registrar

Registrars email the account holder before a domain expires, and most offer auto-renew. This costs nothing and you should leave it on.

It fails in quiet ways. The reminder goes to one mailbox, often the person who registered the name years ago. Auto-renew depends on a payment card that can expire before the domain does. If your domains are spread across several registrars, there is no single place to look.

### Check the date by hand

You can check a domain's expiration date yourself with one RDAP request. This command prints the expiry date the registry holds:

```bash
curl -sL https://rdap.org/domain/example.com \
  | jq -r '.events[] | select(.eventAction == "expiration") | .eventDate'
```

It is the same lookup Supadomain makes. A manual check is fine for one domain you are curious about. As a routine it depends on someone remembering to run it.

### Put it in a calendar

A calendar entry a month before each expiry date is a real improvement, because a shared calendar reaches more than one person. The weakness is upkeep. Each renewal moves the date, each new domain needs an entry, and nothing tells you when the calendar and the registry disagree.

### Run a domain monitor

A domain monitoring tool keeps the list for you, reads the dates from the registry and sends the reminder to a place your team already watches. Hosted services do this for a subscription. Supadomain does it on your own server, with the list stored in your own MongoDB.

The trade is simple. A hosted service is someone else's job to keep running. A self-hosted monitor is yours, and in return the list of what you own never leaves your infrastructure.

## Monitoring with Supadomain

### Set it up

1. [Install Supadomain](./getting-started) and sign in.
2. Add each domain on the **Domains** page. The app reads its expiry date over RDAP as you add it.
3. [Connect a Slack webhook](./slack-alerts) under **Notifications** and send a test.
4. Decide how much notice you want per domain. The default alert comes when a domain has 30 days or fewer left.

### Read the dashboard

The dashboard counts your domains by status and lists the five that expire soonest.

| Status | Days left |
| --- | --- |
| Healthy | More than 30 |
| Warning | 30 or fewer |
| Critical | 7 or fewer |
| Expired | The date has passed |
| Unknown | The registry sent no expiry date |

An **Unknown** domain needs another method from this page, because Supadomain has no date to watch for it.

### Act on an alert

When the Slack message arrives, renew the domain at its registrar. Supadomain reads the expiry date of every domain again once a day, so the new date appears by itself and the alerts start over for the next cycle. To see it right away, open the domain and press **Refresh** on its page.

## A short checklist

- Keep auto-renew on at the registrar, with a payment method that outlives the domain.
- Send registrar email to a shared mailbox.
- Keep every domain in one list, whatever registrar holds it.
- Route the alert to a channel several people read.
- After a renewal, check that the list shows the new date.

For the protocol behind the lookups, read [RDAP vs WHOIS](./rdap-vs-whois).
