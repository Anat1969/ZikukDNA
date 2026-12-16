import { motion } from 'framer-motion'
import DnaCard from '../components/DnaCard.jsx'
import { Link, useRoute, setQuery } from '../lib/router.jsx'
import { GENES, LENSES, mainImage } from '../lib/genes.js'
import { useStore } from '../store.jsx'

export default function Genome() {
  const { dnas, status } = useStore()
  const { query } = useRoute()
  const lens = query.get('lens') ?? ''
  const q = query.get('q') ?? ''
  const filtered = dnas.filter((d) => (!lens || d.lens === lens) && (!q || `${d.title} ${d.distillation} ${d.source_input ?? ''}`.includes(q)))
  const featured = dnas.find((d) => d.featured && mainImage(d)) ?? dnas.find((d) => d.mj_image_url) ?? dnas.find((d) => mainImage(d))
  const counts = { all: dnas.length, hybrid: dnas.filter((d) => d.kind === 'hybrid').length, mutation: dnas.filter((d) => d.kind === 'mutation').length }

  return (
    <>
      <section className="page genome-head">
        <span className="mono-label">מפת הגנום</span>
        <h1 className="display">כל הזיקוקים.</h1>
        <p className="lead">כל כרטיס הוא גנום: רעיון שזוקק לשישה גנים, משפט אחד ותמונה. לוחצים כדי לקרוא, להכליא או לבצע מוטציה.</p>
        <div className="hero-cta">
          <Link to="/distill" className="btn btn-accent btn-lg" data-testid="cta-distill">לזקק רעיון</Link>
          <Link to="/lab" className="btn btn-glass btn-lg" data-testid="cta-lab">מעבדת הכלאה</Link>
        </div>
        <div className="stats">
          <div><b>{counts.all}</b><span className="mono-label">גנומים</span></div>
          <div><b>{counts.hybrid}</b><span className="mono-label">הכלאות</span></div>
          <div><b>{counts.mutation}</b><span className="mono-label">מוטציות</span></div>
        </div>
        <ul className="gene-legend" aria-label="ששת הגנים">
          {GENES.map((g) => <li key={g.key}><i style={{ background: g.color }} />{g.label}</li>)}
        </ul>
      </section>

      {featured && (
        <section className="page">
          <Link to={`/dna/${featured.id}`} className="featured" data-testid="featured">
            <motion.img src={mainImage(featured)} alt={featured.title} initial={{ scale: 1.12 }} whileInView={{ scale: 1 }} viewport={{ once: true }} transition={{ duration: 1.6, ease: [0.2, 0.7, 0.2, 1] }} />
            <div className="featured-copy">
              <span className="mono-label">גנום מוביל / {featured.lens}</span>
              <h2>{featured.title}</h2>
              <p>{featured.distillation}</p>
            </div>
          </Link>
        </section>
      )}

      <section className="page" id="genome">
        <div className="section-head">
          <div>
            <span className="mono-label">סינון</span>
            <h2 className="h2">לפי עדשה או מילה</h2>
          </div>
          <input className="search" type="search" placeholder="חיפוש בגנום" value={q} onChange={(e) => setQuery({ q: e.target.value })} aria-label="חיפוש" data-testid="search" />
        </div>
        <div className="chips" role="tablist" aria-label="סינון לפי עדשה">
          <button role="tab" aria-selected={!lens} className={`chip ${!lens ? 'on' : ''}`} onClick={() => setQuery({ lens: null })} data-testid="lens-all">הכול</button>
          {LENSES.map((l) => (
            <button key={l} role="tab" aria-selected={lens === l} className={`chip ${lens === l ? 'on' : ''}`} onClick={() => setQuery({ lens: l })} data-testid="lens-chip">{l}</button>
          ))}
        </div>
        {status === 'loading' && <div className="grid">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton" />)}</div>}
        {status === 'error' && <p className="notice err" data-testid="load-error">לא הצלחנו לטעון את הגנום. בדקו חיבור ונסו לרענן.</p>}
        {status === 'ready' && !filtered.length && (
          <div className="empty" data-testid="empty">
            <p>{dnas.length ? 'אין גנום שמתאים לסינון.' : 'עדיין אין זיקוקים. הראשון מחכה לכם.'}</p>
            <Link to="/distill" className="btn btn-accent">לזקק רעיון</Link>
          </div>
        )}
        <div className="grid">
          {filtered.map((d, i) => <DnaCard key={d.id} dna={d} index={i} />)}
        </div>
      </section>
    </>
  )
}
