import { useState } from 'react'
import { Icon } from '../icons'
import { fmtDate, fmtTime, rp } from '../store'
import { KV, Modal, Toggle, download, useNarrow, useToast } from '../ui'

const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

// Receipt card as an SVG image, so "Save image" gives a real picture without a canvas library.
function receiptSvg({ amount, rows }) {
  const lines = rows
    .map(([k, v], i) => `<text x="28" y="${230 + i * 34}" fill="#5b6573" font-size="15">${esc(k)}</text><text x="372" y="${230 + i * 34}" fill="#0f1923" font-size="15" font-weight="600" text-anchor="end">${esc(v)}</text>`)
    .join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="${270 + rows.length * 34}" font-family="Inter, Arial, sans-serif">
<rect width="100%" height="100%" rx="20" fill="#ffffff"/>
<rect width="400" height="180" rx="20" fill="#be123c"/><rect y="160" width="400" height="20" fill="#be123c"/>
<text x="200" y="52" fill="#ffffff" font-size="16" font-weight="700" text-anchor="middle">VAloBank</text>
<text x="200" y="100" fill="#ffe4e6" font-size="15" text-anchor="middle">Money sent!</text>
<text x="200" y="146" fill="#ffffff" font-size="34" font-weight="700" text-anchor="middle">${esc(amount)}</text>
${lines}
<text x="200" y="${250 + rows.length * 34}" fill="#0f766e" font-size="13" text-anchor="middle">Verified by VAloShield</text>
</svg>`
}

export default function ShareReceipt({ t, meta, onClose }) {
  const toast = useToast()
  const narrow = useNarrow()
  const [hideAcct, setHideAcct] = useState(true)
  const acct = meta ? (hideAcct ? '•••• ' + meta.acct.replace(/\D/g, '').slice(-4) : meta.acct) : null
  const amount = rp(meta ? meta.amount : Math.abs(t.amount))
  const rows = [
    ['To', meta?.to ?? t.title],
    meta && ['Bank', `${meta.bank} · ${acct}`],
    ['Date', `${fmtDate(t.date)} · ${fmtTime(t.date)} WIB`],
    ['Reference', t.id],
  ].filter(Boolean)
  const text = `VAloBank · Money sent ${amount}\n` + rows.map(([k, v]) => `${k}: ${v}`).join('\n')

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      toast('Receipt details copied')
    } catch {
      toast("Couldn't copy. Use Save image instead.")
    }
  }
  const share = async () => {
    if (!navigator.share) return copy()
    try {
      await navigator.share({ title: 'VAloBank receipt', text })
    } catch {
      /* share sheet closed */
    }
  }
  const save = () => {
    download(`VAloBank-receipt-${t.id}.svg`, receiptSvg({ amount, rows }), 'image/svg+xml')
    toast(narrow ? 'Receipt image saved to Gallery' : 'Receipt image saved to Downloads')
  }

  return (
    <Modal title="Share receipt" onClose={onClose} size="sm">
      <div className="share-card">
        <div className="share-card__head">
          <span className="row row--sm strong"><Icon name="send" size={16} /> VAloBank</span>
          <span className="share-card__check"><Icon name="check" /></span>
          <span className="caption">Money sent!</span>
          <span className="display-sm">{amount}</span>
        </div>
        <div className="share-card__rows"><KV rows={rows} /></div>
        <p className="caption pos center"><Icon name="shield-check" size={14} /> {narrow ? 'Verified by VAloShield · scan to check' : 'Verified by VAloShield'}</p>
      </div>
      {meta && <Toggle icon="lock" label="Hide account number" checked={hideAcct} onChange={setHideAcct} />}
      <div className="share-actions">
        <a className="share-actions__item" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">
          <span className="quick__icon"><Icon name="message" /></span>WhatsApp
        </a>
        <button type="button" className="share-actions__item" onClick={share}>
          <span className="quick__icon"><Icon name="share" /></span>{narrow ? 'Story' : 'Share'}
        </button>
        <button type="button" className="share-actions__item" onClick={copy}>
          <span className="quick__icon"><Icon name="copy" /></span>{narrow ? 'Copy link' : 'Copy text'}
        </button>
        <button type="button" className="share-actions__item" onClick={save}>
          <span className="quick__icon"><Icon name="download" /></span>Save image
        </button>
      </div>
    </Modal>
  )
}
