import { motion } from 'framer-motion'
import { Link } from '../lib/router.jsx'
import { StepGlyph } from '../components/Glyphs.jsx'
import { GENES } from '../lib/genes.js'
import { VISION, GOAL, TOOL, TERMS, GENE_MEANING } from '../lib/terms.js'
import { useStore } from '../store.jsx'

// The opening page (פתיחה): why and how. The vision, the goal and the tool, the words of the app,
// the six genes, the path of one idea, and the map of the pages.
const rich = (t) => t.split(/\*\*(.+?)\*\*/g).map((p, i) => (i % 2 ? <b key={i}>{p}</b> : p))

const PATH = [
  { n: '01', t: 'רעיון', d: 'משפט, מקום, תחושה או בעיה, במילים שלכם.' },
  { n: '02', t: 'גנום', d: 'משפט זיקוק, מתח, שישה גנים, פלטה ופרומפט.' },
  { n: '03', t: 'תמונה', d: 'נוצרת לבד, ואפשר להחליף בתמונה ממידג\'רני.' },
  { n: '04', t: 'כתבה', d: 'סיפור הזיקוק, מתובנה לתובנה, בדף A4.' },
  { n: '05', t: 'מגזין', d: 'כל כתבה עוברת לבד למגזין "חוט".' },
]

const PAGES = [
  { to: '/genome', t: 'מפת הגנום', d: 'כל הזיקוקים, עם סינון לפי עדשה.' },
  { to: '/distill', t: 'זיקוק חדש', d: 'רעיון גולמי נכנס, גנום יוצא.' },
  { to: '/lab', t: 'מעבדת הכלאה', d: 'שני גנומים, צאצא אחד.' },
  { to: '/articles', t: 'כתבות', d: 'סיפור לכל זיקוק, וסינתזה של כולם.' },
]

export default function Open() {
  const { dnas, articles } = useStore()
  const counts = [
    [dnas.length, 'גנומים'],
    [dnas.filter((d) => d.kind === 'hybrid').length, 'הכלאות'],
    [dnas.filter((d) => d.kind === 'mutation').length, 'מוטציות'],
    [articles.filter((a) => a.kind === 'story').length, 'כתבות'],
  ]
  const fade = (i = 0) => ({ initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.1 + i * 0.06, duration: 0.5 } })

  return (
    <article className="page open-page" data-testid="open">
      <header className="open-head">
        <span className="mono-label">פתיחה</span>
        <h1 className="display">למה לזקק רעיון.</h1>
        <dl className="open-vgt">
          <div data-testid="open-vision"><dt>החזון</dt><dd>{rich(VISION)}</dd></div>
          <div data-testid="open-goal"><dt>המטרה</dt><dd>{rich(GOAL)}</dd></div>
          <div data-testid="open-tool"><dt>הכלי</dt><dd>{TOOL}</dd></div>
        </dl>
        <ul className="open-counts" aria-label="מה יש כבר">
          {counts.map(([n, l]) => <li key={l}><b>{n}</b><span className="mono-label">{l}</span></li>)}
        </ul>
      </header>

      <section aria-labelledby="terms-title">
        <span className="mono-label">ארבע מילים</span>
        <h2 id="terms-title" className="h2">מה זה גנום, זיקוק, הכלאה ומוטציה</h2>
        <div className="terms">
          {TERMS.map((t, i) => (
            <motion.div key={t.key} className="term" data-testid="term" {...fade(i)}>
              <StepGlyph kind={t.glyph} />
              <h3>{t.word}</h3>
              <p className="term-short">{t.short}</p>
              <p>{t.text}</p>
              <Link to={t.to} className="text-link">{t.cta}</Link>
            </motion.div>
          ))}
        </div>
      </section>

      <section aria-labelledby="genes-title">
        <span className="mono-label">הגנים</span>
        <h2 id="genes-title" className="h2">שישה גנים בכל גנום</h2>
        <p className="muted open-note">לכל גן ערך במילים ועוצמה בין 0 ל-100: כמה הוא קובע את זהות הרעיון. הצבע של כל גן קבוע בכל האפליקציה.</p>
        <ul className="gene-table">
          {GENES.map((g, i) => (
            <motion.li key={g.key} style={{ '--gene': g.color }} data-testid="gene-def" {...fade(i)}>
              <i aria-hidden="true" /><b>{g.label}</b><span>{GENE_MEANING[g.key]}</span>
            </motion.li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="path-title">
        <span className="mono-label">הדרך</span>
        <h2 id="path-title" className="h2">מה קורה לרעיון</h2>
        <ol className="path">
          {PATH.map((p, i) => (
            <motion.li key={p.n} {...fade(i)}><span className="method-n">{p.n}</span><b>{p.t}</b><span>{p.d}</span></motion.li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="pages-title">
        <span className="mono-label">מפת הדפים</span>
        <h2 id="pages-title" className="h2">לאן ממשיכים</h2>
        <div className="page-map">
          {PAGES.map((p) => (
            <Link key={p.to} to={p.to} className="page-card" data-testid="page-card"><b>{p.t}</b><span>{p.d}</span></Link>
          ))}
        </div>
      </section>
    </article>
  )
}
