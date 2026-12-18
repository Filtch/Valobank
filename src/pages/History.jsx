import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Page } from '../Layout'
import { Icon } from '../icons'
import { dayLabel, fmtDate, fmtTime, rp, useStore } from '../store'
import { Card, KV } from '../ui'

export function TxnRow({ t, masked }) {
  const inbound = t.amount > 0
  return (
    <li>
      <Link to={'/receipt/' + t.id} className="txn txn--link">
      <span className={'txn__icon' + (inbound ? ' txn__icon--in' : '')}>
        <Icon name={inbound ? 'arrow-down-left' : 'arrow-up-right'} size={18} />
      </span>
      <span className="grow min0">
        <span className="strong block ellipsis">{t.title}</span>
        <span className="caption muted">
          {t.kind} · {fmtTime(t.date)}
        </span>
      </span>
      <span className={'strong nowrap' + (inbound ? ' pos' : '')}>{masked ? 'Rp •••••' : rp(t.amount, true)}</span>
      </Link>
    </li>
  )
}

export function TxnGroups({ txns, masked }) {
  const groups = []
  for (const t of txns) {
    const label = dayLabel(t.date)
    const g = groups.at(-1)
    if (g?.label === label) g.items.push(t)
    else groups.push({ label, items: [t] })
  }
  return groups.map((g) => (
    <div key={g.label}>
      <p className="overline">{g.label}</p>
      <ul className="list-plain">
        {g.items.map((t) => (
          <TxnRow key={t.id} t={t} masked={masked} />
        ))}
      </ul>
    </div>
  ))
}

export function TxnTable({ txns, masked }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Description</th>
            <th scope="col">Reference</th>
            <th scope="col">Type</th>
            <th scope="col" className="num">Amount</th>
          </tr>
        </thead>
        <tbody>
          {txns.map((t) => (
            <tr key={t.id}>
              <td className="nowrap">{fmtDate(t.date)}</td>
              <td className="strong"><Link to={'/receipt/' + t.id} className="link-quiet">{t.title}</Link></td>
              <td className="muted mono">{t.id}</td>
              <td>
                <span className={'badge ' + (t.amount > 0 ? 'badge--success' : 'badge--neutral')}>{t.amount > 0 ? 'In' : 'Out'}</span>
              </td>
              <td className={'num strong nowrap' + (t.amount > 0 ? ' pos' : '')}>{masked ? 'Rp •••••' : rp(t.amount, true)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function HistoryCard() {
  const { state } = useStore()
  const [filter, setFilter] = useState('All')
  const txns = state.txns.filter((t) => filter === 'All' || (filter === 'In' ? t.amount > 0 : t.amount < 0))
  return (
    <Card
      title="Transaction History"
      action={
        <div className="segmented" role="group" aria-label="Filter transactions">
          {['All', 'In', 'Out'].map((f) => (
            <button key={f} type="button" aria-pressed={filter === f} className="segmented__item" onClick={() => setFilter(f)}>
              {f}
            </button>
          ))}
        </div>
      }
    >
      {txns.length === 0 ? (
        <div className="empty">
          <Icon name="clock" size={28} />
          <p className="strong">No {filter === 'In' ? 'incoming' : 'outgoing'} transactions yet</p>
          <p className="caption muted">Money you {filter === 'In' ? 'receive' : 'send or spend'} will show up here.</p>
        </div>
      ) : (
        <>
          <div className="only-wide">
            <TxnTable txns={txns} />
          </div>
          <div className="only-narrow">
            <TxnGroups txns={txns} />
          </div>
        </>
      )}
    </Card>
  )
}

export default function History() {
  const { state } = useStore()
  const amount = (n) => state.settings.privacy ? 'Rp •••••' : rp(n)
  return (
    <Page title="History" subtitle="Every transfer, payment and top up on your Main Account">
      <div className="stack">
        <HistoryCard />
        {state.splitRequests.length > 0 && (
          <Card title="Split Bill requests">
            {state.splitRequests.map((request) => (
              <details key={request.id}>
                <summary className="strong">
                  {fmtDate(request.date)} · {fmtTime(request.date)} · {amount(request.total)}
                </summary>
                <KV rows={request.shares.map((s) => [s.name, amount(s.amount)])} />
                {request.note && <p className="caption muted ellipsis">{request.note}</p>}
              </details>
            ))}
          </Card>
        )}
      </div>
    </Page>
  )
}
