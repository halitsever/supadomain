export type Level = 'fine' | 'watch' | 'act'

export interface Status {
  code: string
  setBy: 'registrar' | 'registry'
  level: Level
  means: string
  action: string
}

const locked = (what: string, by: 'client' | 'server') =>
  by === 'client'
    ? `Your registrar told the registry to refuse ${what}.`
    : `The registry itself refuses ${what}. This is uncommon: a dispute, a redemption period or a registry lock you asked for.`

const s = (code: string, setBy: Status['setBy'], level: Level, means: string, action: string): Status => ({ code, setBy, level, means, action })

/** Every status in RFC 5731 and RFC 3915 that can stand on a domain, in ICANN's wording made shorter. */
export const STATUSES: Status[] = [
  s('clientTransferProhibited', 'registrar', 'fine', locked('transfers to another registrar', 'client'), 'Nothing, this is the normal domain lock. To move the domain, turn the lock off in your registrar account.'),
  s('clientDeleteProhibited', 'registrar', 'fine', locked('to delete the domain', 'client'), 'Nothing. It protects the domain.'),
  s('clientUpdateProhibited', 'registrar', 'fine', locked('changes, such as new nameservers', 'client'), 'Nothing. Turn it off at the registrar if a change is refused.'),
  s('clientRenewProhibited', 'registrar', 'act', locked('renewals', 'client'), 'Ask your registrar why. It is uncommon and points to a dispute or a coming deletion.'),
  s('clientHold', 'registrar', 'act', 'Your registrar took the domain out of DNS, so the website and email do not work.', 'Contact your registrar. Usual causes are an unpaid bill, a dispute or a coming deletion.'),
  s('serverTransferProhibited', 'registry', 'watch', locked('transfers', 'server'), 'If you did not order a registry lock, ask your registrar why it is there.'),
  s('serverDeleteProhibited', 'registry', 'watch', locked('to delete the domain', 'server'), 'If you did not order a registry lock, ask your registrar why it is there.'),
  s('serverUpdateProhibited', 'registry', 'watch', locked('changes', 'server'), 'If you did not order a registry lock, ask your registrar why it is there.'),
  s('serverRenewProhibited', 'registry', 'act', 'The registry does not let your registrar renew the domain.', 'Contact your registrar. It points to a dispute or a coming deletion.'),
  s('serverHold', 'registry', 'act', 'The registry keeps the domain out of DNS, so the website and email do not work.', 'Contact your registrar and ask what the registry needs.'),
  s('ok', 'registry', 'fine', 'No lock and nothing in progress.', 'Nothing is wrong, but the domain has no transfer lock. Turn it on at your registrar.'),
  s('inactive', 'registry', 'act', 'The domain has no nameservers, so it does not resolve.', 'Set nameservers at your registrar.'),
  s('addPeriod', 'registry', 'fine', 'The domain was registered in the last few days.', 'Nothing.'),
  s('renewPeriod', 'registry', 'fine', 'The domain was renewed in the last few days.', 'Nothing.'),
  s('transferPeriod', 'registry', 'fine', 'The domain moved to a new registrar in the last few days.', 'Nothing.'),
  s('autoRenewPeriod', 'registry', 'watch', 'The domain reached its expiry date and the registry renewed it by itself. The registrar can still delete it.', 'If it is yours, check that the renewal is paid. The new expiry date does not prove it.'),
  s('redemptionPeriod', 'registry', 'act', 'The registrar asked for deletion. The domain stays in this state for 30 days.', 'If it is yours, ask the registrar to restore it now. Expect a fee.'),
  s('pendingRestore', 'registry', 'watch', 'A restore was requested, and the registry waits for the paperwork.', 'Ask the registrar to send it in time, or the domain goes back to redemption.'),
  s('pendingDelete', 'registry', 'act', 'The domain is about to be deleted and released.', 'Next to a redemption or restore code it can still be saved. Alone, it can only be registered again after release.'),
  s('pendingCreate', 'registry', 'watch', 'The registration is being processed.', 'Wait. If you did not ask for it, contact your registrar.'),
  s('pendingRenew', 'registry', 'watch', 'A renewal is being processed.', 'Wait. If you did not ask for it, contact your registrar.'),
  s('pendingTransfer', 'registry', 'watch', 'A transfer to another registrar is being processed.', 'If you did not ask for it, contact your registrar at once.'),
  s('pendingUpdate', 'registry', 'watch', 'A change is being processed.', 'Wait. If you did not ask for it, contact your registrar.'),
]

/** RDAP writes the same names with spaces, and calls ok "active" (RFC 8056). */
export const rdapName = (code: string) => (code === 'ok' ? 'active' : code.replace(/[A-Z]/g, (c) => ` ${c.toLowerCase()}`))

/** Longest name first, because "auto renew period" also contains "renew period". */
const patterns = STATUSES.map(({ code }): [string, RegExp] => [
  code,
  code === 'ok' ? /\b(?:ok|active)\b/gi : new RegExp(`\\b${rdapName(code).split(' ').join('[\\s_-]*')}\\b`, 'gi'),
]).sort((x, y) => y[0].length - x[0].length)

/** Finds codes in a pasted WHOIS answer, an RDAP list or a plain list of codes. */
export function find(text: string): Status[] {
  const lines = text.split(/\r?\n/).filter((l) => /status\s*:/i.test(l))
  let source = (lines.length ? lines.map((l) => l.replace(/^.*?status\s*:/i, '')) : [text]).join('\n')
  const hits: string[] = []
  for (const [code, pattern] of patterns) {
    const rest = source.replace(pattern, ';')
    if (rest !== source) hits.push(code)
    source = rest
  }
  return STATUSES.filter((x) => hits.includes(x.code))
}

/** One token with a dot in it is a domain; anything else is text with codes. */
export const looksLikeDomain = (text: string) => /^\S+\.\S+$/.test(text.trim()) && !/epp#/i.test(text)

export function answers(found: Status[]): { question: string; answer: string; level: Level }[] {
  const has = (...codes: string[]) => codes.some((c) => found.some((f) => f.code === c))
  const out: { question: string; answer: string; level: Level }[] = []
  out.push(
    has('clientHold', 'serverHold')
      ? { question: 'Does it work?', answer: 'No, it is on hold and out of DNS.', level: 'act' }
      : has('inactive')
        ? { question: 'Does it work?', answer: 'No, it has no nameservers.', level: 'act' }
        : has('redemptionPeriod', 'pendingDelete')
          ? { question: 'Does it work?', answer: 'Probably not, it is being deleted.', level: 'act' }
          : { question: 'Does it work?', answer: 'No code here stops it.', level: 'fine' },
  )
  out.push(
    has('redemptionPeriod', 'pendingDelete', 'pendingRestore')
      ? { question: 'Can it be transferred?', answer: 'No, it has to be restored first.', level: 'act' }
      : has('serverTransferProhibited')
        ? { question: 'Can it be transferred?', answer: 'No, the registry blocks it. Ask your registrar.', level: 'watch' }
        : has('pendingTransfer')
          ? { question: 'Can it be transferred?', answer: 'A transfer is already running.', level: 'watch' }
          : has('clientTransferProhibited')
            ? { question: 'Can it be transferred?', answer: 'Yes, after you turn off the lock at your registrar.', level: 'fine' }
            : { question: 'Can it be transferred?', answer: 'No lock is set.', level: 'fine' },
  )
  out.push(
    has('redemptionPeriod', 'pendingDelete')
      ? { question: 'Can it be lost?', answer: 'Yes, deletion has started.', level: 'act' }
      : has('autoRenewPeriod', 'pendingRestore', 'clientRenewProhibited', 'serverRenewProhibited')
        ? { question: 'Can it be lost?', answer: 'Yes, if the renewal is not settled.', level: 'watch' }
        : { question: 'Can it be lost?', answer: 'No code here points to deletion.', level: 'fine' },
  )
  return out
}
