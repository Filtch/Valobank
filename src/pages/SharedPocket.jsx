import { useState } from 'react'
import { Page } from '../Layout'
import { Icon } from '../icons'
import { rp, useStore } from '../store'
import { Avatar, Button, Card, KV, Modal, StatusHero, useNarrow } from '../ui'

export default function SharedPocket() {
  const { state, set } = useStore()
  const [modal, setModal] = useState(null) // review | approved | declined
  const fam = state.pockets.family
  const total = fam.members.reduce((a, m) => a + m.amount, 0)
  const req = fam.request
  const narrow = useNarrow()

  const decide = (status) => {
    set((s) => {
      const f = s.pockets.family
      // Approved withdrawals come out of the requester's share.
      const members = status === 'approved' ? f.members.map((m) => (m.name === f.request.by ? { ...m, amount: m.amount - f.request.amount } : m)) : f.members
      return { pockets: { ...s.pockets, family: { ...f, members, request: { ...f.request, status } } } }
    })
    setModal(status)
  }

  return (
    <Page title="Shared Pocket" subtitle="Save together and approve withdrawals.">
      {narrow ? (
        <div className="stack">
          <Card>
            <div>
              <h2 className="h3">Family Pocket</h2>
              <p className="muted">Shared with Dina and Naya</p>
            </div>
            <div className="row avatars-stack avatars-stack--light" aria-hidden="true">
              {fam.members.map((m) => <Avatar key={m.initials} initials={m.initials === 'RA' ? 'CH' : m.initials} size="sm" />)}
            </div>
            <p className="display-sm success__big">{rp(total)}</p>
          </Card>
          <Card title="Member contributions">
            <div>
              {fam.members.map((m) => (
                <p key={m.name} className="row row--between kv-line"><span className="strong">{m.name}</span><span className="strong">{rp(m.amount)}</span></p>
              ))}
            </div>
          </Card>
          <p className="banner banner--rose caption">
            <Icon name="info" size={18} />
            <span><span className="strong block">Partner approval required</span>Withdrawals over {rp(1000000)} need partner approval.</span>
          </p>
          {req.status === 'pending' ? (
            <Button onClick={() => setModal('review')}>Review withdrawal request</Button>
          ) : (
            <p className="caption muted center">No pending requests. Last request from {req.by} was {req.status}.</p>
          )}
        </div>
      ) : (
      <div className="grid grid--main">
        <div className="stack">
          <section className="card card--navy stack stack--sm">
            <div className="row row--between">
              <div>
                <h2 className="h2">Family Pocket</h2>
                <p className="caption">Shared with Dina and Naya</p>
              </div>
              <div className="row avatars-stack" aria-hidden="true">
                {fam.members.map((m) => <Avatar key={m.initials} initials={m.initials} size="sm" />)}
              </div>
            </div>
            <p className="display-sm">{rp(total)}</p>
          </section>
          <Card title="Member contributions">
            <ul className="list-plain">
              {fam.members.map((m) => (
                <li key={m.name} className="txn">
                  <Avatar initials={m.initials} />
                  <span className="grow">
                    <span className="strong block">{m.name}</span>
                    <span className="progress progress--thin" aria-hidden="true"><span style={{ width: (m.amount / total) * 100 + '%' }} /></span>
                  </span>
                  <span className="strong">{rp(m.amount)}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
        <div className="stack">
          <section className="card card--rose stack stack--sm">
            <p className="row row--sm strong text-primary"><Icon name="shield-check" size={18} /> Partner approval required</p>
            <p className="caption">Withdrawals over {rp(1000000)} need partner approval.</p>
          </section>
          <Card title="Withdrawal requests">
            {req.status === 'pending' ? (
              <div className="stack stack--sm">
                <p>{req.by} requested <strong>{rp(req.amount)}</strong> from Family Pocket.</p>
                <p className="caption muted">Only approve requests you recognize. Check the amount and recipient first.</p>
                <Button onClick={() => setModal('review')}>Review request</Button>
              </div>
            ) : (
              <div className="empty empty--left">
                <p className="strong">No pending requests</p>
                <p className="caption muted">Last request from {req.by} was {req.status}.</p>
              </div>
            )}
          </Card>
        </div>
      </div>
      )}

      {modal === 'review' && (
        <Modal title="Approve withdrawal?" onClose={() => setModal(null)}>
          <p className={narrow ? 'muted' : ''}>{req.by} requested {rp(req.amount)} from Family Pocket.</p>
          {narrow ? (
            <>
              <p className="banner banner--rose caption">
                <Icon name="info" size={18} />
                <span><span className="strong block">Approval required</span>Withdrawals over {rp(1000000)} need partner approval.</span>
              </p>
              <div className="row row--between">
                <span><span className="strong block">Requested by</span><span className="caption muted">Family Pocket</span></span>
                <span className="strong">{req.by}</span>
              </div>
            </>
          ) : (
            <>
              <div className="card card--rose">
                <p className="strong">Approval required</p>
                <p className="caption">Withdrawals over {rp(1000000)} need partner approval.</p>
              </div>
              <KV rows={[['Requested by', req.by], ['From', 'Family Pocket'], ['Amount', rp(req.amount), 'strong']]} />
            </>
          )}
          <div className="row row--end">
            <Button variant="secondary" onClick={() => decide('declined')}>Decline</Button>
            <Button onClick={() => decide('approved')}>Approve</Button>
          </div>
        </Modal>
      )}
      {modal === 'approved' && (
        <Modal title="Withdrawal approved" onClose={() => setModal(null)} size="sm">
          {narrow ? (
            <div className="result-box">
              <span className="row row--sm strong"><Icon name="check" size={18} /> Approved</span>
              <span className="caption">{req.by} can withdraw {rp(req.amount)} from Family Pocket.</span>
            </div>
          ) : (
            <StatusHero eyebrow="Approved" title={rp(req.amount)}>
              <p className="muted">{req.by} can withdraw {rp(req.amount)} from Family Pocket.</p>
            </StatusHero>
          )}
          <Button className="btn--block" onClick={() => setModal(null)}>Done</Button>
        </Modal>
      )}
      {modal === 'declined' && (
        <Modal title="Withdrawal declined" onClose={() => setModal(null)} size="sm">
          <StatusHero tone="neutral" icon="x" eyebrow="Declined" title="No money will leave Family Pocket." />
          <Button className="btn--block" onClick={() => setModal(null)}>Done</Button>
        </Modal>
      )}
    </Page>
  )
}
