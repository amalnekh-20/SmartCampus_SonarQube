/* eslint-disable react/prop-types, react-refresh/only-export-components --
   Pas de paquet prop-types dans le projet ; ce module partage la mise en page
   et quelques éléments d'interface entre BookingPage et BookingHistory. */
/**
 * Mise en page commune du module Réservations : en-tête global (Header), bandeau,
 * styles (jetons --sc-* de index.css), badge de statut,
 * fenêtre de dialogue et notifications.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import Header from './Header'

/* ── Statuts (valeurs de l'API -> libellé) ──────────────────────────────── */
export const STATUS = {
  confirmed: { label: 'Confirmée', cls: 'sc-st-confirmed' },
  pending:   { label: 'En attente', cls: 'sc-st-pending' },
  cancelled: { label: 'Annulée', cls: 'sc-st-cancelled' },
  rejected:  { label: 'Refusée', cls: 'sc-st-rejected' },
}

/* ── Icônes ─────────────────────────────────────────────────────────────── */
const svgProps = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }

export const Ico = {
  Cap: (p) => <svg {...svgProps} {...p}><path d="M22 10 12 5 2 10l10 5 10-5Z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>,
  Calendar: (p) => <svg {...svgProps} {...p}><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>,
  Clock: (p) => <svg {...svgProps} {...p}><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>,
  Users: (p) => <svg {...svgProps} {...p}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  Pin: (p) => <svg {...svgProps} {...p}><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>,
  Shield: (p) => <svg {...svgProps} {...p}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/></svg>,
  Check: (p) => <svg {...svgProps} {...p}><path d="M20 6 9 17l-5-5"/></svg>,
  Alert: (p) => <svg {...svgProps} {...p}><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>,
  X: (p) => <svg {...svgProps} {...p}><path d="M18 6 6 18M6 6l12 12"/></svg>,
  Edit: (p) => <svg {...svgProps} {...p}><path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>,
  Ban: (p) => <svg {...svgProps} {...p}><circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/></svg>,
  Plus: (p) => <svg {...svgProps} {...p}><path d="M12 5v14M5 12h14"/></svg>,
  Search: (p) => <svg {...svgProps} {...p}><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>,
  Back: (p) => <svg {...svgProps} {...p}><path d="M19 12H5M12 19l-7-7 7-7"/></svg>,
  List: (p) => <svg {...svgProps} {...p}><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>,
}

/* ── Styles ─────────────────────────────────────────────────────────────── */
const css = `
.sc-bk {
  position: fixed; inset: 0; overflow-y: auto; background: var(--sc-bg); color: var(--sc-text);
  font-family: var(--sc-font); text-align: left; line-height: 1.5; z-index: 1;
}
.sc-bk *, .sc-bk *::before, .sc-bk *::after { box-sizing: border-box; }
.sc-bk h1, .sc-bk h2, .sc-bk h3, .sc-bk p { margin: 0; }
.sc-bk a { color: var(--sc-primary); font-weight: 500; }


/* Bandeau */
.sc-bk-hero { background: var(--sc-hero-bg); color: #fff; }
.sc-bk-hero-in { max-width: 1240px; margin: 0 auto; padding: 2.25rem clamp(1rem, 3vw, 2rem) 4.75rem; display: flex; align-items: flex-end; justify-content: space-between; gap: 1.5rem; flex-wrap: wrap; }
.sc-bk-hero h1 { font-size: clamp(1.6rem, 3vw, 2.2rem); font-weight: 800; letter-spacing: -.02em; }
.sc-bk-hero h1 span { color: var(--sc-gold); }
.sc-bk-hero p { margin-top: .4rem; color: rgba(255,255,255,.75); max-width: 40rem; }
.sc-bk-main { max-width: 1240px; margin: -3.25rem auto 0; padding: 0 clamp(1rem, 3vw, 2rem) 3rem; }

/* Cartes */
.sc-card { background: var(--sc-surface); border: 1px solid var(--sc-border-soft); border-radius: 18px; box-shadow: 0 18px 48px -24px rgba(15,23,42,.25); }
.sc-card-body { padding: 1.25rem 1.5rem; }
.sc-card h2 { font-size: 1.1rem; font-weight: 750; }
.sc-section-title { display: flex; align-items: center; gap: .5rem; font-size: .95rem; font-weight: 700; margin-bottom: .75rem; }
.sc-section-title b { width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center; background: var(--sc-primary-soft); color: var(--sc-primary); font-size: .78rem; }
.sc-muted { color: var(--sc-muted); }
.sc-split { display: grid; grid-template-columns: minmax(260px, 340px) minmax(0, 1fr); gap: 1.25rem; align-items: start; }
@media (max-width: 900px) { .sc-split { grid-template-columns: minmax(0, 1fr); } }

/* Boutons */
.sc-bk button.sc-btn, .sc-bk a.sc-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: .5rem; height: 42px; padding: 0 1.1rem;
  border-radius: 12px; border: 1.5px solid transparent; font: inherit; font-size: .9rem; font-weight: 600; cursor: pointer;
  text-decoration: none; white-space: nowrap; transition: filter .15s, background .15s, border-color .15s;
}
.sc-bk .sc-btn svg { width: 17px; height: 17px; }
.sc-bk .sc-btn.sc-sm { height: 34px; padding: 0 .7rem; font-size: .82rem; border-radius: 10px; }
.sc-bk .sc-btn.sc-primary { color: #fff; background: linear-gradient(180deg, var(--sc-primary-2), var(--sc-primary)); box-shadow: 0 8px 20px -8px rgba(33,82,217,.6); }
.sc-bk .sc-btn.sc-gold { color: var(--sc-navy); background: linear-gradient(135deg, var(--sc-gold), var(--sc-gold-2)); }
.sc-bk .sc-btn.sc-ghost { color: var(--sc-text-2); background: var(--sc-surface); border-color: var(--sc-border); }
.sc-bk .sc-btn.sc-ghost:hover:not(:disabled) { background: var(--sc-subtle); border-color: var(--sc-border-strong); }
.sc-bk .sc-btn.sc-danger { color: #fff; background: var(--sc-danger); }
.sc-bk .sc-btn.sc-danger-ghost { color: var(--sc-danger); background: var(--sc-surface); border-color: var(--sc-danger-bd); }
.sc-bk .sc-btn.sc-danger-ghost:hover:not(:disabled) { background: var(--sc-danger-bg); }
.sc-bk .sc-btn:hover:not(:disabled) { filter: brightness(1.05); }
.sc-bk .sc-btn:disabled { opacity: .6; cursor: not-allowed; }
.sc-bk .sc-btn:focus-visible, .sc-bk a:focus-visible { outline: 3px solid var(--sc-primary-ring); outline-offset: 2px; }
.sc-spin { width: 16px; height: 16px; border-radius: 50%; border: 2.5px solid rgba(255,255,255,.35); border-top-color: #fff; animation: sc-bk-spin .7s linear infinite; }
@keyframes sc-bk-spin { to { transform: rotate(360deg); } }

/* Champs */
.sc-bk input.sc-input, .sc-bk select.sc-input, .sc-bk textarea.sc-input {
  width: 100%; height: 44px; padding: 0 .9rem; font: inherit; font-size: .93rem; color: var(--sc-text); background: var(--sc-surface);
  border: 1.5px solid var(--sc-border); border-radius: 12px; outline: none; transition: border-color .15s, box-shadow .15s;
}
.sc-bk textarea.sc-input { height: auto; min-height: 88px; padding: .7rem .9rem; resize: vertical; }
.sc-bk .sc-input:hover { border-color: var(--sc-border-strong); }
.sc-bk .sc-input:focus { border-color: var(--sc-primary); box-shadow: 0 0 0 4px var(--sc-primary-ring); }
.sc-bk .sc-input[aria-invalid="true"] { border-color: var(--sc-danger); background: var(--sc-danger-bg); }
.sc-field { display: grid; gap: .4rem; min-width: 0; }
.sc-field label { font-size: .86rem; font-weight: 600; color: var(--sc-text); display: flex; justify-content: space-between; gap: .5rem; }
.sc-field label small { font-weight: 400; color: var(--sc-muted); }
.sc-field-err { color: var(--sc-danger); font-size: .8rem; }
.sc-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 1rem; }

/* Alertes, badges, étiquettes */
.sc-alert { display: flex; gap: .6rem; align-items: flex-start; padding: .8rem 1rem; border-radius: 12px; font-size: .9rem; background: var(--sc-danger-bg); border: 1px solid var(--sc-danger-bd); color: var(--sc-danger-text); }
.sc-alert svg { flex: none; margin-top: 2px; }
.sc-alert.sc-info { background: var(--sc-primary-soft); border-color: var(--sc-info-bd); color: var(--sc-info-text); }
.sc-alert.sc-warn { background: var(--sc-warning-bg); border-color: var(--sc-warning-bd); color: var(--sc-warning-text); }
.sc-badge { display: inline-flex; align-items: center; gap: .35rem; padding: .2rem .65rem; border-radius: 999px; font-size: .78rem; font-weight: 600; white-space: nowrap; }
.sc-badge::before { content: ''; width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
.sc-st-confirmed { background: var(--sc-success-bg); color: var(--sc-success-text); }
.sc-st-pending { background: var(--sc-warning-bg); color: var(--sc-warning-text); }
.sc-st-cancelled { background: var(--sc-neutral-bg); color: var(--sc-muted); }
.sc-st-rejected { background: var(--sc-danger-bg); color: var(--sc-danger-text); }
.sc-tags { display: flex; flex-wrap: wrap; gap: .35rem; }
.sc-tag { padding: .22rem .6rem; border-radius: 8px; background: var(--sc-neutral-bg); color: var(--sc-text-2); font-size: .78rem; font-weight: 500; }
.sc-tag.sc-warn { background: var(--sc-warning-bg); color: var(--sc-warning-text); }

/* Dialogue */
.sc-modal-back { position: fixed; inset: 0; z-index: 50; background: rgba(11,31,75,.45); backdrop-filter: blur(3px); display: grid; place-items: center; padding: 1.25rem; }
.sc-modal { width: 100%; max-width: 460px; background: var(--sc-surface); border-radius: 20px; box-shadow: 0 30px 80px -20px rgba(11,31,75,.45); overflow: hidden; outline: none; }
.sc-modal-head { padding: 1.25rem 1.5rem .5rem; }
.sc-modal-head h2 { font-size: 1.15rem; font-weight: 750; }
.sc-modal-body { padding: .5rem 1.5rem 1.25rem; color: var(--sc-text-3); display: grid; gap: .75rem; }
.sc-modal-foot { display: flex; justify-content: flex-end; gap: .6rem; padding: 1rem 1.5rem; border-top: 1px solid var(--sc-border-soft); background: var(--sc-subtle); flex-wrap: wrap; }

/* Notifications */
.sc-toasts { position: fixed; top: 76px; right: 1rem; z-index: 60; display: grid; gap: .5rem; width: min(360px, calc(100vw - 2rem)); }
.sc-toast { display: flex; gap: .65rem; align-items: flex-start; padding: .8rem .9rem; border-radius: 14px; background: var(--sc-surface); border: 1px solid var(--sc-border-soft); border-left: 4px solid var(--sc-success); box-shadow: 0 16px 40px -16px rgba(15,23,42,.35); font-size: .88rem; }
.sc-toast.sc-error { border-left-color: var(--sc-danger); }
.sc-toast > svg { flex: none; margin-top: 1px; color: var(--sc-success); }
.sc-toast.sc-error > svg { color: var(--sc-danger); }
.sc-toast div { flex: 1; color: var(--sc-text-2); }
.sc-bk button.sc-toast-x { border: 0; background: transparent; padding: 0 .2rem; color: var(--sc-faint); font-size: 1.1rem; line-height: 1; cursor: pointer; }
`

/* ── Mise en page ───────────────────────────────────────────────────────── */
export default function BookingLayout({ title, subtitle, actions, children }) {
  return (
    <div className="sc-bk">
      <style>{css}</style>

      <Header />

      <section className="sc-bk-hero">
        <div className="sc-bk-hero-in">
          <div>
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>
          {actions}
        </div>
      </section>

      <main className="sc-bk-main">{children}</main>
    </div>
  )
}

/* ── Petits composants partagés ─────────────────────────────────────────── */
export function StatusBadge({ status }) {
  const info = STATUS[status] || { label: status, cls: '' }
  return <span className={`sc-badge ${info.cls}`}>{info.label}</span>
}

/** Fenêtre de dialogue : Échap ou clic à l'extérieur pour fermer, focus sur le premier champ. */
export function Dialog({ title, labelId, onClose, footer, children }) {
  const ref = useRef(null)
  const onCloseRef = useRef(onClose)
  useEffect(() => { onCloseRef.current = onClose })

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onCloseRef.current() }
    document.addEventListener('keydown', onKey)
    const previous = document.activeElement
    const first = ref.current?.querySelector('textarea, input, button')
    ;(first || ref.current)?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      previous?.focus?.()
    }
  }, [])

  return (
    <div className="sc-modal-back" onMouseDown={(e) => { if (e.target === e.currentTarget) onCloseRef.current() }}>
      <div ref={ref} className="sc-modal" role="dialog" aria-modal="true" aria-labelledby={labelId} tabIndex={-1}>
        <div className="sc-modal-head"><h2 id={labelId}>{title}</h2></div>
        <div className="sc-modal-body">{children}</div>
        <div className="sc-modal-foot">{footer}</div>
      </div>
    </div>
  )
}

export function useToasts() {
  const [toasts, setToasts] = useState([])
  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), [])
  const notify = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, message, type }])
    setTimeout(() => dismiss(id), 4500)
  }, [dismiss])
  return { toasts, notify, dismiss }
}

export function Toasts({ items, onDismiss }) {
  return (
    <div className="sc-toasts" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={`sc-toast sc-${t.type}`} role={t.type === 'error' ? 'alert' : 'status'}>
          {t.type === 'error' ? <Ico.Alert /> : <Ico.Check />}
          <div>{t.message}</div>
          <button type="button" className="sc-toast-x" onClick={() => onDismiss(t.id)} aria-label="Fermer la notification">×</button>
        </div>
      ))}
    </div>
  )
}
