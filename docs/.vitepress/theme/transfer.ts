import type { DomainRecord } from './record'

const DAY = 86_400_000
/** ICANN's Transfer Policy, 3.7.5 and 3.7.6: a registrar may refuse for 60 days after a registration or a transfer. */
const LOCK_DAYS = 60

export type Answer = 'yes' | 'unlock' | 'wait' | 'restore' | 'no'

export interface Verdict {
  answer: Answer
  title: string
  notes: string[]
}

const fmt = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' })
const day = (ms: number) => fmt.format(new Date(ms))

/** Two letters are always a country. An xn-- ending can be either, so it gets the softer note. */
export const isCountry = (name: string) => name.split('.').pop()!.length === 2

const time = (value: string | null) => {
  const ms = value ? Date.parse(value) : NaN
  return Number.isNaN(ms) ? null : ms
}

export function judge(record: DomainRecord, transferred: string | null, now = Date.now()): Verdict {
  const codes = new Set(record.statuses.map((s) => s.code))
  const has = (...list: string[]) => list.some((c) => codes.has(c))
  const notes: string[] = []
  const country = isCountry(record.name)

  const registeredAt = time(record.registered)
  const movedAt = time(transferred)
  const expiresAt = time(record.expires)
  const until = (from: number | null) => (from !== null && now - from < LOCK_DAYS * DAY ? from + LOCK_DAYS * DAY : 0)
  const newUntil = until(registeredAt)
  const movedUntil = until(movedAt)
  const locked = has('clientTransferProhibited')

  if (has('redemptionPeriod', 'pendingRestore')) {
    return {
      answer: 'restore',
      title: 'Not yet. It has to be restored first.',
      notes: ['The registrar already deleted this domain. Ask the same registrar to restore it, which usually costs a redemption fee. A transfer is possible after that.'],
    }
  }
  if (has('pendingDelete')) {
    return { answer: 'no', title: 'No. It is about to be released.', notes: ['It can no longer be restored or transferred. After release, anyone can register it again.'] }
  }
  if (has('pendingTransfer')) {
    return { answer: 'no', title: 'A transfer is already running.', notes: ['If you did not start it, contact the current registrar at once.'] }
  }

  if (has('autoRenewPeriod')) {
    notes.push(`It reached its expiry date, and the registry renewed it by itself. That is why the expiry date${expiresAt ? ` (${day(expiresAt)})` : ''} can look a year too late. The expiry is no reason to refuse the transfer.`)
  } else if (expiresAt !== null && expiresAt < now) {
    notes.push(`It expired on ${day(expiresAt)}. The expiry alone is no reason to refuse the transfer, but the time to do it is short.`)
  } else if (expiresAt !== null && expiresAt - now < 15 * DAY) {
    notes.push(`It expires on ${day(expiresAt)}. A transfer can take several days, so start now or renew first.`)
  }

  if (has('serverTransferProhibited')) {
    notes.unshift('The registry itself blocks transfers. Ask the current registrar why: a dispute, a court order or a registry lock that the owner ordered.')
    return { answer: 'no', title: 'Not now. The registry blocks it.', notes }
  }
  if (!country && (newUntil || movedUntil)) {
    const last = Math.max(newUntil, movedUntil)
    const what = movedUntil >= newUntil ? `moved to its current registrar on ${day(movedAt!)}` : `was registered on ${day(registeredAt!)}`
    notes.unshift(`It ${what}. The registrar may refuse a transfer for 60 days, until ${day(last)}.`)
    if (locked) notes.push('It is also locked at the registrar. Turn the lock off when the 60 days are over.')
    return { answer: 'wait', title: `Probably not before ${day(last)}.`, notes }
  }
  if (locked) {
    notes.unshift('The registrar lock is on, which is normal. Turn it off in the account at the current registrar, then ask for the auth code.')
    return { answer: 'unlock', title: 'Yes, after you turn the lock off.', notes }
  }
  if (!codes.size) {
    notes.unshift('The registry publishes no status for this domain, so a lock would not show here. Look in your account at the current registrar.')
    return { answer: 'yes', title: 'No block is visible, but the registry says little.', notes }
  }
  if (country) {
    notes.unshift('The registry shows no transfer lock.')
    return { answer: 'yes', title: 'No transfer lock is visible.', notes }
  }
  notes.unshift('The registry shows no transfer lock. You need the auth code from the current registrar.')
  return { answer: 'yes', title: 'Yes, nothing public blocks it.', notes }
}
