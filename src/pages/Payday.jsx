import { useState } from 'react'
import { Page } from '../Layout'
import { Icon } from '../icons'
import { rp } from '../store'
import { Button, Card, KV, Modal, useNarrow } from '../ui'

// December 2026 plan from the Figma Payday Planner.
export const EVENTS = {
  5: { type: 'installment', tag: 'Installment due', title: 'Laptop installment', amount: -650000, balance: 4550000 },
  12: { type: 'bill', tag: 'Bill due', title: 'Home internet', amount: -350000, balance: 3650000 },
  23: { type: 'low', tag: 'Low balance', title: 'Scheduled bill payments', amount: -900000, balance: 1200000 },
  25: { type: 'payday', tag: 'Payday', title: 'Salary · PT Nusantara', amount: 12500000, balance: 13700000 },
}
const SERIES = [
  [1, 5200000], [5, 4550000], [8, 4300000], [12, 3650000], [16, 3100000], [20, 2100000],
  [23, 1200000], [25, 13700000], [28, 12600000], [31, 12100000],
]
const MAX = 14000000

export function ForecastChart({ compact }) {
  const w = 320
  const h = compact ? 110 : 180
  const x = (d) => ((d - 1) / 30) * w
  const y = (v) => h - 8 - (v / MAX) * (h - 16)
  const line = SERIES.map(([d, v], i) => `${i ? 'L' : 'M'}${x(d).toFixed(1)},${y(v).toFixed(1)}`).join('')
  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label="Estimated balance for December: falls to Rp 1.200.000 on the 23rd, rises to Rp 13.700.000 on payday, the 25th.">
        <path d={`${line}L${w},${h}L0,${h}Z`} className="chart__area" />
        <path d={line} className="chart__line" vectorEffect="non-scaling-stroke" />
        <line x1="0" x2={w} y1={y(4000000)} y2={y(4000000)} className="chart__floor" vectorEffect="non-scaling-stroke" />
      </svg>
      <figcaption className="chart__axis caption muted" aria-hidden="true">
        <span>Dec 1</span>
        <span>12</span>
        <span>23</span>
        <span>25</span>
        <span>31</span>
      </figcaption>
    </figure>
  )
}

export function DayDetail({ day, onClose }) {
  const e = EVENTS[day]
  const narrow = useNarrow()
  return (
    <Modal title={`${day} December`} onClose={onClose} size="sm">
      {narrow ? <p className="muted">{e.tag}</p> : <span className={`badge badge--${e.type === 'payday' ? 'success' : e.type === 'low' ? 'danger' : 'neutral'}`}>{e.tag}</span>}
      <KV
        rows={[
          [e.title, rp(e.amount, true), e.amount > 0 ? 'pos' : ''],
          ['Estimated balance', rp(e.balance), 'strong'],
        ]}
      />
      <Button className="btn--block" variant="secondary" onClick={onClose}>
        Close
      </Button>
    </Modal>
  )
}

export function PaydayCalendar({ onPick }) {
  const cells = [null, ...Array.from({ length: 31 }, (_, i) => i + 1)] // 1 Dec 2026 is a Tuesday
  const today = new Date()
  const isDec = today.getFullYear() === 2026 && today.getMonth() === 11
  return (
    <div className="cal">
      <p className="strong">December 2026</p>
      <div className="cal__grid" role="grid" aria-label="December 2026">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
          <span key={d} className="cal__dow" role="columnheader">
            {d}
          </span>
        ))}
        {cells.map((d, i) => {
          if (!d) return <span key={'e' + i} />
          const e = EVENTS[d]
          const cls = `cal__day${e ? ' cal__day--' + e.type : ''}${isDec && today.getDate() === d ? ' cal__day--today' : ''}`
          return e ? (
            <button key={d} type="button" className={cls} onClick={() => onPick(d)} aria-label={`${d} December: ${e.tag}`}>
              {d}
            </button>
          ) : (
            <span key={d} className={cls}>
              {d}
            </span>
          )
        })}
      </div>
      <ul className="legend" aria-label="Legend">
        <li><span className="legend__dot legend__dot--payday" />Payday</li>
        <li><span className="legend__dot legend__dot--bill" />Bill</li>
        <li><span className="legend__dot legend__dot--installment" />Installment</li>
        <li><span className="legend__dot legend__dot--low" />Low balance</li>
      </ul>
    </div>
  )
}

export default function Payday() {
  const [day, setDay] = useState(null)
  const narrow = useNarrow()
  return (
    <Page title="Payday Planner" subtitle="December 2026">
      <div className="grid grid--main">
        <Card>
          <PaydayCalendar onPick={setDay} />
        </Card>
        <div className="stack">
          <Card title="Estimated balance">
            <p className="caption muted">{narrow ? 'Cash flow over the current month.' : 'Cash flow over the current month. The dashed line is your protected balance.'}</p>
            <ForecastChart />
          </Card>
          {narrow ? (
            <>
              <p className="banner banner--rose">
                <Icon name="shield-check" size={18} />
                <span><span className="strong block">Balance forecast</span>On the 23rd your balance drops to {rp(1200000)}</span>
              </p>
              <Button variant="secondary" onClick={() => setDay(23)}>View 23 December</Button>
            </>
          ) : (
          <Card className="card--alert">
            <div className="row row--top">
              <Icon name="alert" className="text-danger" />
              <div className="stack stack--sm">
                <p className="strong">Balance forecast</p>
                <p>On the 23rd your balance drops to {rp(1200000)}</p>
                <Button variant="secondary" onClick={() => setDay(23)}>
                  View 23 December
                </Button>
              </div>
            </div>
          </Card>
          )}
          {!narrow && (
          <Card title="This month">
            <ul className="list-plain list-rows">
              {Object.entries(EVENTS).map(([d, e]) => (
                <li key={d}>
                  <button type="button" className="row-btn" onClick={() => setDay(Number(d))}>
                    <span className="date-chip">{d}</span>
                    <span className="grow">
                      <span className="strong block">{e.title}</span>
                      <span className="caption muted">{e.tag}</span>
                    </span>
                    <span className={e.amount > 0 ? 'pos strong' : 'strong'}>{rp(e.amount, true)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>
          )}
        </div>
      </div>
      {day && <DayDetail day={day} onClose={() => setDay(null)} />}
    </Page>
  )
}
