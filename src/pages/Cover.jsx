import { useEffect, useMemo, useRef } from 'react'
import Helix from '../components/Helix.jsx'
import { navigate } from '../lib/router.jsx'
import { GENES, geneList } from '../lib/genes.js'
import { VISION, GOAL, TERMS } from '../lib/terms.js'
import { useStore } from '../store.jsx'

// The cover (כריכה): the shared <app-cover> frame from AppOfApp-GH, with this app's own art,
// a helix drawn from the average strength of every gene in the collection, and the four words of the app.
export default function Cover() {
  const ref = useRef(null)
  const { dnas, articles } = useStore()
  const avg = useMemo(() => GENES.map((g) => {
    const vals = dnas.map((d) => geneList(d).find((x) => x.key === g.key)?.intensity ?? 0)
    return { ...g, intensity: vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 60 }
  }), [dnas])
  const stories = articles.filter((a) => a.kind === 'story').length

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.config = {
      name: 'זיקוק DNA',
      subtitle: 'כל רעיון נושא קוד',
      kicker: ['זיקוק · הכלאה · מוטציה', 'שישה גנים · משפט אחד · תמונה'],
      haiku: ['רעיון גולמי', 'נפתח לשישה גנים', 'ונשאר משפט אחד'],
      vision: VISION,
      goal: GOAL,
      open: { label: 'פתיחה', href: '/open' },
      share: { title: 'זיקוק DNA', text: 'כל רעיון נושא קוד. מזקקים אותו לשישה גנים, משפט אחד ותמונה.' },
      credit: `${dnas.length} גנומים · ${stories} כתבות · אד' ענת שטיבלמן`,
      palette: { ink: '#ece8e1', paper: '#262a2f', accent: '#e3c26f', marker: 'rgba(227,194,111,.42)' },
    }
    // The shared frame is drawn for paper; on this dark app its opening button needs dark letters.
    const fix = document.createElement('style')
    fix.textContent = 'a.open { color: #121417; } a.open:hover { color: #121417; }'
    el.shadowRoot?.appendChild(fix)
  }, [dnas.length, stories])

  useEffect(() => {
    const el = ref.current
    const open = (e) => { e.preventDefault(); navigate('/open') }
    el?.addEventListener('cover-open', open)
    return () => el?.removeEventListener('cover-open', open)
  }, [])

  return (
    <section className="cover-page" data-testid="cover">
      <app-cover ref={ref}>
        <div slot="art" className="cover-art">
          <Helix genes={avg} rungs={30} amplitude={0.24} speed={0.4} label="הסליל המשותף של כל הזיקוקים" />
          <dl className="cover-terms" aria-label="ארבע המילים של האפליקציה">
            {TERMS.map((t) => (
              <div key={t.key} data-testid="cover-term"><dt>{t.word}</dt><dd>{t.short}</dd></div>
            ))}
          </dl>
        </div>
      </app-cover>
    </section>
  )
}
