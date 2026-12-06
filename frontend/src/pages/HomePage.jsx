/**
 * Accueil SmartCampus (page publique).
 * Données réelles : santé du backend (/api/health), catalogue des salles
 * (/api/facilities, lecture publique) et, si l'utilisateur est connecté,
 * ses indicateurs de réservation (/api/bookings -> stats).
 */
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api, useAuth } from '../context/AuthContext'
import FacilityCard, { FACILITY_TYPES } from '../components/FacilityCard'
import PageShell, { Icon, Kpi, SkeletonRows } from '../components/PageShell'

export default function HomePage() {
  const { user, isAdmin } = useAuth()
  const navigate = useNavigate()
  const [facilities, setFacilities] = useState(null)
  const [facilitiesError, setFacilitiesError] = useState('')
  const [health, setHealth] = useState('checking')
  const [stats, setStats] = useState(null)

  useEffect(() => {
    let cancelled = false
    api.get('/health')
      .then(() => { if (!cancelled) setHealth('up') })
      .catch(() => { if (!cancelled) setHealth('down') })
    api.get('/facilities')
      .then(({ data }) => { if (!cancelled) setFacilities(data?.data || []) })
      .catch((err) => {
        if (!cancelled) { setFacilities([]); setFacilitiesError(err.displayMessage || 'Catalogue indisponible.') }
      })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (!user) { setStats(null); return undefined }
    let cancelled = false
    api.get('/bookings')
      .then(({ data }) => { if (!cancelled) setStats(data?.stats || null) })
      .catch(() => { if (!cancelled) setStats(null) })
    return () => { cancelled = true }
  }, [user])

  const summary = useMemo(() => {
    const list = facilities || []
    return {
      count: list.length,
      capacity: list.reduce((sum, f) => sum + (Number(f.capacity) || 0), 0),
      types: new Set(list.map((f) => f.facility_type)).size,
    }
  }, [facilities])

  const featured = (facilities || []).slice(0, 3)
  const openFacility = () => navigate(user ? '/facilities' : '/login')

  return (
    <PageShell>
      <section className="sh-home-hero">
        <div className="sh-home-hero-in">
          <span className={`sh-chip sh-chip-${health}`}>
            <i aria-hidden="true" />
            {health === 'checking' ? 'Vérification du service…' : health === 'up' ? 'Service en ligne' : 'Service indisponible'}
          </span>
          <h1>Réservez et administrez les espaces du campus <span>sans conflit</span>.</h1>
          <p>
            Amphithéâtres, laboratoires, salles de cours et d&apos;étude : consultez les disponibilités en temps réel,
            réservez un créneau et suivez la validation par l&apos;administration.
          </p>
          <div className="sh-home-cta">
            {user ? (
              <>
                <Link to="/facilities" className="sh-btn sh-btn-gold">Réserver une salle <Icon.Arrow /></Link>
                <Link to={isAdmin ? '/admin' : '/dashboard'} className="sh-btn sh-btn-ghost-light">
                  {isAdmin ? 'Administration' : 'Mon tableau de bord'}
                </Link>
              </>
            ) : (
              <>
                <Link to="/login" className="sh-btn sh-btn-gold">Se connecter <Icon.Arrow /></Link>
                <Link to="/register" className="sh-btn sh-btn-ghost-light">Créer un compte</Link>
              </>
            )}
          </div>
        </div>
      </section>

      <div className="sh-container sh-home-body">
        <section className="sh-kpi-grid sh-kpi-overlap" aria-label="Chiffres clés">
          <Kpi icon={<Icon.Building />} label="Salles disponibles" value={facilities ? summary.count : '…'} tone="primary" />
          <Kpi icon={<Icon.Users />} label="Places au total" value={facilities ? summary.capacity : '…'} tone="info" />
          <Kpi icon={<Icon.Shield />} label="Types d'espaces" value={facilities ? summary.types : '…'} tone="gold" />
          {user && stats ? (
            <Kpi icon={<Icon.Calendar />} label={isAdmin ? 'Réservations à venir (campus)' : 'Mes réservations à venir'}
              value={stats.upcoming} tone="success" hint={stats.pending ? `${stats.pending} en attente` : undefined} />
          ) : (
            <Kpi icon={<Icon.Clock />} label="Disponibilités" value="Temps réel" tone="success" />
          )}
        </section>

        <section className="sh-section">
          <div className="sh-section-head">
            <div>
              <h2>Espaces à la une</h2>
              <p className="sh-muted">Un aperçu du catalogue des salles actives.</p>
            </div>
            <Link to={user ? '/facilities' : '/login'} className="sh-btn sh-btn-ghost">
              Tout le catalogue <Icon.Arrow />
            </Link>
          </div>
          {facilities === null ? (
            <SkeletonRows rows={3} />
          ) : facilitiesError ? (
            <div className="sh-alert sh-alert-danger"><Icon.Alert />{facilitiesError}</div>
          ) : featured.length === 0 ? (
            <div className="sh-alert sh-alert-info"><Icon.Alert />Aucune salle n&apos;est encore publiée.</div>
          ) : (
            <div className="sh-card-grid">
              {featured.map((f) => <FacilityCard key={f.id} facility={f} onView={openFacility} />)}
            </div>
          )}
        </section>

        <section className="sh-section">
          <div className="sh-section-head">
            <div>
              <h2>Comment ça marche ?</h2>
              <p className="sh-muted">Le cycle de vie d&apos;une réservation, de la recherche à la validation.</p>
            </div>
          </div>
          <ol className="sh-steps">
            <li>
              <b>1</b>
              <h3>Choisissez un espace</h3>
              <p>Filtrez par type ({Object.values(FACILITY_TYPES).slice(0, 3).map((t) => t.label.toLowerCase()).join(', ')}…), capacité ou équipements.</p>
            </li>
            <li>
              <b>2</b>
              <h3>Réservez un créneau</h3>
              <p>La grille de disponibilités empêche les chevauchements ; indiquez l&apos;objet et le nombre de participants.</p>
            </li>
            <li>
              <b>3</b>
              <h3>Validation et suivi</h3>
              <p>Les salles sensibles passent par l&apos;administration ; suivez le statut depuis votre tableau de bord.</p>
            </li>
          </ol>
        </section>
      </div>
    </PageShell>
  )
}
