/**
 * En-tête global unique de SmartCampus (toutes les pages : connexion, salles,
 * réservations, accueil, tableau de bord, administration).
 * Navigation selon l'état de connexion et le rôle (lien Administration réservé
 * aux administrateurs), bouton de thème, menu mobile (fermé par Échap,
 * changement de page ou clic sur un lien).
 * Styles : section « En-tête global » de index.css.
 */
import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import ThemeToggle from './ThemeToggle'

const ROLE_LABELS = { student: 'Étudiant', faculty: 'Enseignant', admin: 'Administrateur' }

const svgProps = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }

export default function Header() {
  const { user, isAdmin, logout, loading } = useAuth()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  // Ferme le menu mobile à chaque changement de page.
  useEffect(() => { setOpen(false) }, [location.pathname])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  const handleLogout = async () => {
    setOpen(false)
    await logout()
    navigate('/login', { replace: true })
  }

  // Pendant la restauration de la session, seuls les liens publics sont affichés.
  const items = user
    ? [
        { to: '/', label: 'Accueil', end: true },
        { to: '/facilities', label: 'Salles' },
        { to: '/bookings', label: isAdmin ? 'Réservations' : 'Mes réservations' },
        { to: '/dashboard', label: 'Tableau de bord' },
        ...(isAdmin ? [{ to: '/admin', label: 'Administration' }] : []),
      ]
    : [{ to: '/', label: 'Accueil', end: true }]

  const initials = (user?.name || '?').split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase()
  const navCls = ({ isActive }) => `sh-nav-link${isActive ? ' is-active' : ''}`

  return (
    <header className="sh-top">
      <div className="sh-top-in">
        <Link to="/" className="sh-logo">
          <span className="sh-logo-mark">
            <svg {...svgProps}><path d="M22 10 12 5 2 10l10 5 10-5Z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
          </span>
          <span className="sh-logo-txt"><b>SmartCampus</b><small>ENSA Khouribga</small></span>
        </Link>

        <nav id="sh-nav" className={`sh-nav${open ? ' is-open' : ''}`} aria-label="Navigation principale">
          {items.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={navCls}>{item.label}</NavLink>
          ))}
          <div className="sh-nav-mobile-extra">
            {loading ? null : user ? (
              <button type="button" className="sh-hbtn" onClick={handleLogout}>Déconnexion</button>
            ) : (
              <>
                <Link to="/login" className="sh-hbtn">Connexion</Link>
                <Link to="/register" className="sh-hbtn sh-hbtn-gold">Inscription</Link>
              </>
            )}
          </div>
        </nav>

        <div className="sh-top-actions">
          <ThemeToggle />
          {loading ? null : user ? (
            <div className="sh-user">
              <span className="sh-avatar" aria-hidden="true">{initials}</span>
              <span className="sh-user-txt">{user.name}<small>{ROLE_LABELS[user.role] || user.role}</small></span>
              <button type="button" className="sh-hbtn sh-hide-mobile" onClick={handleLogout}>Déconnexion</button>
            </div>
          ) : (
            <div className="sh-user sh-hide-mobile">
              <Link to="/login" className="sh-hbtn">Connexion</Link>
              <Link to="/register" className="sh-hbtn sh-hbtn-gold">Inscription</Link>
            </div>
          )}
          <button
            type="button"
            className="sh-hicon sh-burger"
            aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-expanded={open}
            aria-controls="sh-nav"
            onClick={() => setOpen((o) => !o)}
          >
            {open
              ? <svg {...svgProps}><path d="M18 6 6 18M6 6l12 12"/></svg>
              : <svg {...svgProps}><path d="M3 6h18M3 12h18M3 18h18"/></svg>}
          </button>
        </div>
      </div>
    </header>
  )
}
