---
title: "Can I Transfer an Expired Domain? Check Yours"
titleTemplate: false
description: "Usually yes, until it enters redemption. Enter your domain to see if it can move now, what blocks it, and when the 60-day transfer lock ends."
headline: "Can you transfer a domain that has expired?"
date: "2026-11-28"
updated: "2027-01-01"
keyword: "can i transfer a domain that expired 3 days ago"
faq: [{"q": "Can I transfer a domain that expired 3 days ago?", "a": "For .com, .net, .org and other generic endings, yes. Three days after expiry the domain is normally still at its registrar and not in redemption. Turn the lock off, get the auth code and start the transfer at the new registrar."}, {"q": "Do I have to wait 60 days to transfer a domain?", "a": "After a registration, a transfer or an owner change, the registrar may refuse for 60 days. ICANN's board adopted a shorter 30-day lock on 7 June 2026, but it is not in force yet. A renewal does not start a lock."}, {"q": "Can I transfer a domain that is in redemption?", "a": "Not directly. The registry blocks transfers during the Redemption Grace Period, so the current registrar has to restore the domain first, usually for a redemption fee."}, {"q": "Does transferring an expired domain add a year?", "a": "A completed transfer adds one year. If the registry had already auto-renewed the name, as .com does, the losing registrar is credited for that renewal, so the result is usually one added year."}]
---

# Can you transfer a domain that has expired?

<p class="post-meta">By <a href="https://halit.org">Halit Sever</a> · <time datetime="2026-11-28">28 November 2026</time>, updated <time datetime="2027-01-01">1 January 2027</time></p>

<p class="lead">Usually yes. For .com, .net, .org and other generic TLDs, ICANN's rules say a registrar cannot refuse a transfer just because the domain has expired. The catch is timing: once the registrar deletes the domain, it has to be restored before it can move. Enter yours to see where it stands.</p>

<TransferCheck />

## What the policy says

ICANN's [transfer FAQ for domain name holders](https://www.icann.org/resources/pages/name-holder-faqs-2017-10-10-en) puts it plainly: you have the right to transfer an expired domain, and registrars cannot deny a transfer because of expiration or non-renewal, unless you have not paid for a previous registration period. The underlying [Transfer Policy](https://www.icann.org/resources/pages/transfer-policy-2016-06-01-en) lists "no payment for previous registration period" as a reason to deny once a domain is past its expiry date, and forbids denying a transfer over a pending or future period. The renewal you skipped does not count against you.

These are gTLD rules. Country-code domains such as .uk or .de follow their own registries' policies.

## It expired 3 days ago

A domain that expired three days ago is almost always still at its registrar, in the period where you can renew it. You have two options:

1. **Renew at the current registrar.** This is the fastest way to get DNS back.
2. **Transfer it.** The gaining registrar charges for the transfer, and a completed transfer adds one year to the registration.

If the registry runs an auto-renew grace period, as .com does with 45 days, a transfer inside that window does not stack two years. ICANN's [2002 registrar advisory](https://www.icann.org/announcements/advisory-06jun02.htm) explains that the losing registrar is credited for the registry's auto-renewal and the transfer adds its own year, so the result is usually one added year. Whether the losing registrar refunds you anything is up to it.

The same rule can make you pay twice. If you pay the old registrar after the expiry date and then transfer within those 45 days, the old year is cancelled and only the transfer's year counts. Ask for a refund, or wait until the 45 days are over before you move.

How long the door stays open depends on your registrar:

| Registrar | Expired domains |
| --- | --- |
| [GoDaddy](https://www.godaddy.com/help/transfer-my-domain-away-from-godaddy-3560) | Can be transferred until they are in redemption |
| [Squarespace](https://support.squarespace.com/hc/en-us/articles/205812338-Transfer-a-domain-away-from-Squarespace) | Can be transferred for 30 days after expiry, if no lock is active |

Ask the new registrar too. Squarespace warns that some providers do not accept expired domains.

## The 60-day lock

A registrar may refuse a transfer for 60 days after the domain was registered, and for 60 days after it moved from another registrar. A change of the owner's name, organization or email starts a 60-day lock as well, unless the registrar let you opt out before the change. A renewal starts no lock.

So if you want to change the owner and the registrar, change the registrar first.

**This will get shorter.** On 7 June 2026 ICANN's board [adopted the recommendations of the Transfer Policy Review](https://www.icann.org/en/board-activities-and-meetings/materials/approved-resolutions-regular-meeting-of-the-icann-board-07-06-2026-en). They cut the lock after a registration or a transfer to 30 days and drop the one after an owner change. ICANN still has to put them into force, and I found no date for that on 1 January 2027. Until then the 60 days apply.

## When a transfer can still be refused

A registrar **may** deny a transfer for:

- evidence of fraud, or a reasonable dispute over who asked for the transfer
- unpaid fees for a previous period, including credit card chargebacks
- a written objection from the domain holder
- the domain being locked (status `client transfer prohibited`)
- the first 60 days after registration, or 60 days after a previous transfer

It **must** deny a transfer during a UDRP, URS or TDRP proceeding, under a court order, or within 60 days after a change of registrant, unless you opted out of that lock when the registrar offered it.

## Deleted domains: restore first

If the registrar has already deleted the domain, it sits in the 30-day Redemption Grace Period, and the registry blocks transfers. ICANN's FAQ says the name must be restored by your current registrar before it can be transferred, usually with a redemption fee. After redemption and the 5-day pending delete period, the name is released and the old owner has no special claim to it.

## Check the status before you start

The form at the top reads the domain's status codes for you. To read them yourself:

```bash
curl -sL https://rdap.org/domain/example.com | jq '.status'
```

| RDAP status | Meaning for a transfer |
| --- | --- |
| `client transfer prohibited` | Locked at the registrar. Unlock it in your account first. |
| `auto renew period` | Inside the registry's auto-renew grace period. A transfer works. |
| `redemption period` | Deleted. Restore at the current registrar first. |
| `pending delete` | Too late to restore or transfer. |

Every other code, from `server hold` to `pending transfer`, is in [domain status codes](/blog/domain-status-codes).

## The transfer steps

1. Unlock the domain in the current registrar's dashboard.
2. Get the auth code (AuthInfo). If the registrar has no self-service tool, it must give you the code within five calendar days of your request. [EPP code](/blog/epp-code) covers where to find it and how to keep it safe.
3. Start the transfer at the new registrar with the code and pay for the added year.
4. Approve the transfer if the registrar sends a confirmation email.

When the transfer is done, look up the expiry date again to confirm the extra year, and if you monitor the domain in [Supadomain](/), press **Refresh** on it to count down to the new date right away. The daily lookup picks it up otherwise.

## FAQ

### Can I transfer a domain that expired 3 days ago?

For .com, .net, .org and other generic endings, yes. Three days after expiry the domain is normally still at its registrar and not in redemption. Turn the lock off, get the auth code and start the transfer at the new registrar.

### Do I have to wait 60 days to transfer a domain?

After a registration, a transfer or an owner change, the registrar may refuse for 60 days. ICANN's board adopted a shorter 30-day lock on 7 June 2026, but it is not in force yet. A renewal does not start a lock.

### Can I transfer a domain that is in redemption?

Not directly. The registry blocks transfers during the Redemption Grace Period, so the current registrar has to restore the domain first, usually for a redemption fee.

### Does transferring an expired domain add a year?

A completed transfer adds one year. If the registry had already auto-renewed the name, as .com does, the losing registrar is credited for that renewal, so the result is usually one added year.

## Related posts

- [Domain renewal: grace period, redemption and auto-renew](/blog/domain-renewal)
- [Find a domain's expiry date with one RDAP command](/blog/check-domain-expiry-date)
- [The life of an expired domain name, from grace period to drop](/blog/what-happens-to-expired-domains)
- [All posts](/blog/)
