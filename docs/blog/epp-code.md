---
title: "EPP Code: Get It From GoDaddy, Namecheap and Others"
titleTemplate: false
description: "An EPP code, or auth code, lets you move a domain to a new registrar. Where GoDaddy, Namecheap, Squarespace, Cloudflare, IONOS and Hostinger show it."
headline: "EPP code: what it is and where your registrar shows it"
date: "2026-11-28"
updated: "2027-01-01"
keyword: "epp code"
faq: [{"q": "Where do I find the EPP code in GoDaddy?", "a": "Open your Domain Portfolio, select the domain, choose Transfer to Another Registrar under Transfer, continue with the transfer and select Click here to see Authorization Code. GoDaddy also emails the code to the registrant address."}, {"q": "What is an EPP code?", "a": "It is the password-like code a registry stores for each domain. The new registrar sends it with the transfer request to show that the domain holder agreed. It is also called an auth code, transfer code or AuthInfo code."}, {"q": "How long does a registrar have to give me the EPP code?", "a": "Under ICANN's Transfer Policy for gTLDs, a registrar that offers no self-service tool must give you the AuthInfo code and remove the transfer lock within five calendar days of your request."}, {"q": "Can a registrar refuse to give me the EPP code?", "a": "Not because of a payment dispute alone, under ICANN's Transfer Policy. It can deny a transfer for the reasons the policy lists, such as a court order, a dispute proceeding or the 60-day locks."}]
---

# EPP code: what it is and where your registrar shows it

<p class="post-meta">By <a href="https://halit.org">Halit Sever</a> · <time datetime="2026-11-28">28 November 2026</time>, updated <time datetime="2027-01-01">1 January 2027</time></p>

<p class="lead">To move a domain to another registrar, the new registrar asks for an EPP code. It goes by many names (auth code, authorization code, transfer key, AuthInfo) and it is the one piece of the transfer that proves the request comes from the domain's holder. Your current registrar gives it to you, usually in the domain's settings.</p>

## Where to find it at your registrar

These are the steps from each registrar's own help page, read on 1 January 2027.

### GoDaddy

1. Open your **Domain Portfolio** and select the domain.
2. Under **Transfer**, select **Transfer to Another Registrar**.
3. Read the checklist and select **Continue with transfer**. This turns Domain Privacy off.
4. Confirm it is you if GoDaddy asks, then select **Click here to see Authorization Code** and copy it.

GoDaddy also emails the code to the registrant address. If the domain cannot be transferred yet, you can still get the code by exporting your domain info. A .uk domain needs no code. ([GoDaddy's page](https://www.godaddy.com/help/get-the-auth-code-for-my-domain-1685))

### Namecheap

Open **Domain List**, click **Manage** next to the domain and go to the **Sharing & Transfer** tab. In **Transfer Out**, unlock the domain and ask for the auth code. It goes to the registrant's email address, which can differ from your account's. ([Namecheap's page](https://www.namecheap.com/support/knowledgebase/article.aspx/258/84/what-should-i-do-to-transfer-a-domain-from-namecheap/))

### Squarespace

Open the domains dashboard, click the domain and switch **Domain Lock** off. Click **Request transfer code** and confirm with your password or 2FA. The code arrives at the registrant's email address within 24 hours. Click it once only: if you ask again, only the newest code works. ([Squarespace's page](https://support.squarespace.com/hc/en-us/articles/205812338-Transfer-a-domain-away-from-Squarespace))

### Cloudflare

In **Manage Domains**, select **Manage** next to the domain, then **Configuration** and **Unlock**. After **Confirm and Unlock**, Cloudflare shows the code. **Regenerate** gives you a new one. ([Cloudflare's page](https://developers.cloudflare.com/registrar/account-options/transfer-out-from-cloudflare/))

### IONOS

In the **Domains** section, open the domain's **Renewal & Transfer** page and click **Show Authorization Code**. It can take a few minutes to appear. ([IONOS's page](https://www.ionos.com/help/domains/transferring-your-domain-away-from-ionos-to-another-provider/getting-the-authorization-code-for-your-domain-with-11-ionos/))

### Hostinger

In the **Domains** section, click **Manage** next to the domain. In **Domain Overview**, click **Get code** below **Authorization code**. ([Hostinger's page](https://www.hostinger.com/support/1583203-how-to-get-the-epp-code-at-hostinger/))

## What the code is

Registries and registrars speak EPP, the Extensible Provisioning Protocol. In EPP's domain mapping, [RFC 5731](https://www.rfc-editor.org/rfc/rfc5731), every domain object has an `authInfo` element: authorization information the registry checks before it lets another registrar take the domain. The code is set by the current registrar (the registrar of record) and stored at the registry. When the gaining registrar sends the `transfer` command, it includes the code, and the registry only accepts the request if the code matches.

ICANN's [Transfer Policy](https://www.icann.org/resources/pages/transfer-policy-2016-06-01-en) adds rules for gTLDs such as .com, .net and .org:

- Codes generated by a registrar must be unique per domain.
- The code identifies the domain holder. It does not replace the separate authorization step the policy requires, usually a confirmation email.
- A registrar that does not let you generate the code yourself must give it to you, and remove the transfer lock, within five calendar days of your request.
- It must not make getting the code harder than changing your contact or nameserver details.
- It must not refuse to release the code, or lift the lock, only because of a payment dispute with you.

ccTLDs set their own rules. Some use a code under another name, some move domains differently. Check the country registry's transfer page.

## Any other registrar

1. **Sign in at your current registrar** and open the domain's settings. The code is usually under "Transfer", "Auth code" or "EPP code". Many registrars email it rather than show it.
2. **Unlock the domain** in the same place. The lock is the status `clientTransferProhibited` (`client transfer prohibited` in RDAP), and the registry refuses transfers while it is set. [Domain status codes](/blog/domain-status-codes) lists the other locks.
3. **Check the status.** Run `curl -sL https://rdap.org/domain/example.com | jq -r '.status[]'`, or let the [transfer check](/blog/transfer-expired-domain) tell you if the domain can move. The transfer lock should be gone. If a `server transfer prohibited` remains, the registry set it and your registrar has to ask for its removal.
4. **Give the code to the new registrar** when you start the transfer, and approve the confirmation email if one arrives.

If the registrar does not answer, ICANN's five-day rule applies to gTLDs, and ICANN accepts complaints about registrars that ignore it.

## Why a transfer can still be refused

A correct code is not the only check. The Transfer Policy lets or requires the losing registrar to deny a transfer in listed cases, including evidence of fraud, an unpaid previous registration period, a pending dispute proceeding (UDRP, URS or TDRP), a court order, an express objection by the holder, and the 60-day windows after a registration, a previous transfer or a change of registrant, unless the holder opted out of the last one. Expiry on its own is not a reason. [Can you transfer a domain that has expired?](/blog/transfer-expired-domain) goes through each case and checks your domain for the ones that are public.

## Keep the code private

Anyone with the code and an unlocked domain can start a transfer. Treat it like a password:

- Request it only when you are ready to move, and keep the domain locked until then.
- Enter it only at the registrar you chose to move to. Do not send it to anyone who emails or calls about your domain. [Domain expiry scam emails](/blog/domain-expiry-scam-email) shows the pattern of these messages.
- If you think the code leaked, ask your registrar for a new one; registrars can change the stored `authInfo` value.

## After the transfer

A completed gTLD transfer usually adds one year to the registration. Look the domain up again to confirm the new expiry date and registrar. If you monitor it in [Supadomain](/), the daily lookup reads the new expiry date from RDAP. Press **Refresh** on the domain to see it right away.

## FAQ

### Where do I find the EPP code in GoDaddy?

Open your Domain Portfolio, select the domain, choose Transfer to Another Registrar under Transfer, continue with the transfer and select Click here to see Authorization Code. GoDaddy also emails the code to the registrant address.

### What is an EPP code?

It is the password-like code a registry stores for each domain. The new registrar sends it with the transfer request to show that the domain holder agreed. It is also called an auth code, transfer code or AuthInfo code.

### How long does a registrar have to give me the EPP code?

Under ICANN's Transfer Policy for gTLDs, a registrar that offers no self-service tool must give you the AuthInfo code and remove the transfer lock within five calendar days of your request.

### Can a registrar refuse to give me the EPP code?

Not because of a payment dispute alone, under ICANN's Transfer Policy. It can deny a transfer for the reasons the policy lists, such as a court order, a dispute proceeding or the 60-day locks.

## Related posts

- [Domain status codes: clientTransferProhibited and the rest](/blog/domain-status-codes)
- [Can you transfer a domain that has expired?](/blog/transfer-expired-domain)
- [ICANN Lookup: what the registration data tool shows](/blog/icann-lookup)
- [All posts](/blog/)
