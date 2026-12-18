import { Page } from '../Layout'
import { Card, useNarrow } from '../ui'
import { ListLink } from './Dashboard'

const GROUPS = [
  ['Pay', [
    { to: '/qr', icon: 'qr-code', title: 'QR Pay', text: 'Scan a QRIS code to pay a merchant.', wide: true },
    { to: '/topup', icon: 'smartphone', title: 'Top Up', text: 'Send money to GoPay, OVO, DANA and more.', wide: true },
    { to: '/card', icon: 'card', title: 'Virtual Card', text: 'Manage your card and one-time payment settings.' },
  ]],
  ['Plan ahead', [
    { to: '/payday', icon: 'calendar', title: 'Payday Planner', text: 'See bills and paydays on one calendar.', wide: true },
    { to: '/thr', icon: 'gift', title: 'THR Planner', text: 'Allocate your holiday bonus and send a GIFT.', mText: 'Allocate your holiday bonus and send an angpao.' },
    { to: '/transfer/impact', icon: 'shield-check', title: 'Transfer Impact', text: 'Preview the effects of a transfer before it is sent.' },
  ]],
  ['Groups and giving', [
    { to: '/arisan', icon: 'users', title: 'Arisan', text: "Track your group's contributions and the next draw.", wide: true },
    { to: '/pockets/family', icon: 'wallet', title: 'Shared Pocket', text: 'Save together and approve withdrawals.' },
    { to: '/zakat', icon: 'heart', title: 'Zakat & Giving', text: 'Estimate zakat or send a donation.' },
  ]],
]

// The mobile Figma lists only what the home screen does not already link to.
export default function Services() {
  const narrow = useNarrow()
  return (
    <Page title="Banking Services" subtitle="Everything VAloBank can do, in one place.">
      <div className="grid grid--3">
        {GROUPS.map(([title, items]) => (
          <Card key={title} title={title}>
            <div className="stack stack--sm">
              {items.filter((i) => !(narrow && i.wide)).map(({ wide: _wide, mText, ...i }) => <ListLink key={i.title} {...i} text={(narrow && mText) || i.text} />)}
            </div>
          </Card>
        ))}
      </div>
    </Page>
  )
}
