/* eslint-disable react/prop-types -- pas de paquet prop-types dans le projet */
/**
 * Panneau d'administration (rôle admin, protégé côté routeur ET côté API).
 *  - Réservations : validation (PUT /api/bookings/{id} { status: 'confirmed' })
 *    ou refus motivé ({ status: 'rejected', admin_notes }) ; vue de toutes les réservations.
 *  - Salles : liste complète (includeInactive), création / modification
 *    (POST / PUT /api/facilities), désactivation (DELETE) et réactivation (PATCH …/activate).
 *  - Utilisateurs : consultation des comptes (GET /api/auth/users).
 * Toutes les données viennent de PostgreSQL via l'API existante.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../context/AuthContext'
import { FACILITY_TYPES, typeInfo } from './FacilityCard'
import {
  EmptyState, Icon, Kpi, Modal, SkeletonRows, Spinner, STATUS, StatusBadge, formatDate,
} from './PageShell'

const ROLE_LABELS = { student: 'Étudiant', faculty: 'Enseignant', admin: 'Administrateur' }

export default function AdminPanel() {
  const [tab, setTab] = useState('pending')
  const [bookings, setBookings] = useState([])
  const [facilities, setFacilities] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [busy, setBusy] = useState(null)
  const [toasts, setToasts] = useState([])
  const [rejecting, setRejecting] = useState(null)
  const [editing, setEditing] = useState(null) // null | {} (création) | facility
  const [deactivating, setDeactivating] = useState(null)

  const notify = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, message, type }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5000)
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const [b, f, u] = await Promise.all([
        api.get('/bookings'),
        api.get('/facilities', { params: { includeInactive: true } }),
        api.get('/auth/users'),
      ])
      setBookings(b.data?.data || [])
      setFacilities(f.data?.data || [])
      setUsers(u.data?.data || [])
    } catch (err) {
      setLoadError(err.displayMessage || 'Impossible de charger les données d’administration.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const pending = useMemo(
    () => bookings.filter((b) => b.status === 'pending')
      .sort((a, b) => (a.date + a.start_time).localeCompare(b.date + b.start_time)),
    [bookings],
  )

  const replaceBooking = (updated) => setBookings((list) => list.map((b) => (b.id === updated.id ? updated : b)))
  const replaceFacility = (updated) => setFacilities((list) => {
    const exists = list.some((f) => f.id === updated.id)
    return exists ? list.map((f) => (f.id === updated.id ? updated : f)) : [...list, updated]
  })

  const approve = async (booking) => {
    setBusy(`b-${booking.id}`)
    try {
      const { data } = await api.put(`/bookings/${booking.id}`, { status: 'confirmed' })
      replaceBooking(data.data)
      notify(`Réservation de « ${booking.facility_name} » confirmée. Le demandeur est notifié.`)
    } catch (err) {
      notify(err.displayMessage || 'Validation impossible.', 'error')
    } finally {
      setBusy(null)
    }
  }

  const reject = async (booking, reason) => {
    setBusy(`b-${booking.id}`)
    try {
      const { data } = await api.put(`/bookings/${booking.id}`, { status: 'rejected', admin_notes: reason })
      replaceBooking(data.data)
      setRejecting(null)
      notify(`Réservation de « ${booking.facility_name} » refusée.`)
    } catch (err) {
      notify(err.displayMessage || 'Refus impossible.', 'error')
    } finally {
      setBusy(null)
    }
  }

  const toggleFacility = async (facility) => {
    setBusy(`f-${facility.id}`)
    try {
      const { data } = facility.is_active
        ? await api.delete(`/facilities/${facility.id}`)
        : await api.patch(`/facilities/${facility.id}/activate`)
      replaceFacility(data.data)
      setDeactivating(null)
      notify(`Salle « ${facility.name} » ${facility.is_active ? 'désactivée' : 'réactivée'}.`)
    } catch (err) {
      notify(err.displayMessage || 'Opération impossible.', 'error')
    } finally {
      setBusy(null)
    }
  }

  const activeFacilities = facilities.filter((f) => f.is_active).length

  const tabs = [
    { id: 'pending', label: 'À valider', count: pending.length },
    { id: 'bookings', label: 'Toutes les réservations', count: bookings.length },
    { id: 'facilities', label: 'Salles', count: facilities.length },
    { id: 'users', label: 'Utilisateurs', count: users.length },
  ]

  return (
    <>
      <div className="sh-toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`sh-toast sh-toast-${t.type}`} role={t.type === 'error' ? 'alert' : 'status'}>
            {t.type === 'error' ? <Icon.Alert /> : <Icon.Check />}
            <span>{t.message}</span>
          </div>
        ))}
      </div>

      {loadError && (
        <div className="sh-alert sh-alert-danger sh-mb">
          <Icon.Alert /><span>{loadError}</span>
          <button type="button" className="sh-btn sh-btn-sm sh-btn-ghost" onClick={load}>Réessayer</button>
        </div>
      )}

      <section className="sh-kpi-grid" aria-label="Synthèse">
        <Kpi icon={<Icon.Clock />} tone="gold" label="En attente de validation" value={loading ? '…' : pending.length} />
        <Kpi icon={<Icon.Check />} tone="success" label="Confirmées"
          value={loading ? '…' : bookings.filter((b) => b.status === 'confirmed').length} />
        <Kpi icon={<Icon.Building />} label="Salles actives" value={loading ? '…' : `${activeFacilities} / ${facilities.length}`}
          hint={facilities.length - activeFacilities ? `${facilities.length - activeFacilities} désactivée(s)` : undefined} />
        <Kpi icon={<Icon.Users />} tone="info" label="Comptes" value={loading ? '…' : users.length} />
      </section>

      <div className="sh-card">
        <div className="sh-card-head sh-wrap">
          <div className="sh-tabs" role="tablist" aria-label="Sections d'administration">
            {tabs.map((t) => (
              <button key={t.id} type="button" role="tab" aria-selected={tab === t.id}
                className={`sh-tab${tab === t.id ? ' is-active' : ''}`} onClick={() => setTab(t.id)}>
                {t.label} <span className="sh-tab-count">{t.count}</span>
              </button>
            ))}
          </div>
          <div className="sh-toolbar">
            {tab === 'facilities' && (
              <button type="button" className="sh-btn sh-btn-sm sh-btn-primary" onClick={() => setEditing({})}>
                <Icon.Plus /> Nouvelle salle
              </button>
            )}
            <button type="button" className="sh-btn sh-btn-sm sh-btn-ghost" onClick={load} disabled={loading}>
              <Icon.Refresh /> Actualiser
            </button>
          </div>
        </div>

        {loading ? <div className="sh-card-body"><SkeletonRows rows={5} /></div> : (
          <>
            {tab === 'pending' && (
              <PendingList items={pending} busy={busy} onApprove={approve} onReject={setRejecting} />
            )}
            {tab === 'bookings' && (
              <BookingsTable items={bookings} busy={busy} onApprove={approve} onReject={setRejecting} />
            )}
            {tab === 'facilities' && (
              <FacilitiesTable items={facilities} busy={busy} onEdit={setEditing}
                onToggle={(f) => (f.is_active ? setDeactivating(f) : toggleFacility(f))} />
            )}
            {tab === 'users' && <UsersTable items={users} />}
          </>
        )}
      </div>

      {rejecting && (
        <RejectModal booking={rejecting} busy={busy === `b-${rejecting.id}`}
          onCancel={() => setRejecting(null)} onConfirm={(reason) => reject(rejecting, reason)} />
      )}

      {editing && (
        <FacilityFormModal initial={editing} onClose={() => setEditing(null)}
          onSaved={(saved, created) => {
            replaceFacility(saved)
            setEditing(null)
            notify(`Salle « ${saved.name} » ${created ? 'créée' : 'mise à jour'}.`)
          }} />
      )}

      {deactivating && (
        <Modal title="Désactiver la salle ?" onClose={() => setDeactivating(null)}
          footer={(
            <>
              <button type="button" className="sh-btn sh-btn-ghost" onClick={() => setDeactivating(null)}>Annuler</button>
              <button type="button" className="sh-btn sh-btn-danger" disabled={busy === `f-${deactivating.id}`}
                onClick={() => toggleFacility(deactivating)}>
                {busy === `f-${deactivating.id}` ? <Spinner /> : <Icon.Power />} Désactiver
              </button>
            </>
          )}>
          <p>
            « <strong>{deactivating.name}</strong> » ne sera plus proposée à la réservation.
            Les réservations existantes sont conservées et la salle peut être réactivée à tout moment.
          </p>
        </Modal>
      )}
    </>
  )
}

/* ── Réservations en attente ───────────────────────────────────────────── */
function PendingList({ items, busy, onApprove, onReject }) {
  if (items.length === 0) {
    return (
      <div className="sh-card-body">
        <EmptyState icon={<Icon.Check />} title="Aucune réservation en attente">Toutes les demandes ont été traitées.</EmptyState>
      </div>
    )
  }
  return (
    <ul className="sh-pending">
      {items.map((b) => {
        const isBusy = busy === `b-${b.id}`
        return (
          <li key={b.id}>
            <span className="sh-date-chip">
              <b>{formatDate(b.date, { day: '2-digit' })}</b>{formatDate(b.date, { month: 'short' })}
            </span>
            <div className="sh-pending-txt">
              <strong>{b.facility_name}</strong>
              <span className="sh-muted">
                {formatDate(b.date, { weekday: 'long', day: 'numeric', month: 'long' })} · {b.start_time} – {b.end_time}
                {b.attendees ? ` · ${b.attendees} pers.` : ''}
              </span>
              <span>{b.purpose || <em className="sh-muted">Sans objet précisé</em>}</span>
              <span className="sh-small sh-muted">Demandé par <strong>{b.user_name}</strong> ({b.user_email})</span>
            </div>
            <div className="sh-pending-actions">
              <button type="button" className="sh-btn sh-btn-sm sh-btn-success" disabled={isBusy} onClick={() => onApprove(b)}>
                {isBusy ? <Spinner /> : <Icon.Check />} Approuver
              </button>
              <button type="button" className="sh-btn sh-btn-sm sh-btn-danger-ghost" disabled={isBusy} onClick={() => onReject(b)}>
                <Icon.X /> Refuser
              </button>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

/* ── Toutes les réservations ───────────────────────────────────────────── */
function BookingsTable({ items, busy, onApprove, onReject }) {
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return items
      .filter((b) => filter === 'all' || b.status === filter)
      .filter((b) => !q || [b.facility_name, b.user_name, b.user_email, b.purpose]
        .some((v) => String(v || '').toLowerCase().includes(q)))
  }, [items, filter, search])

  return (
    <>
      <div className="sh-card-body sh-toolbar">
        <select className="sh-input sh-input-sm" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filtrer par statut">
          <option value="all">Tous les statuts</option>
          {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <label className="sh-search">
          <Icon.Search />
          <input type="search" placeholder="Salle, demandeur, objet…" value={search} onChange={(e) => setSearch(e.target.value)}
            aria-label="Rechercher une réservation" />
        </label>
        <span className="sh-muted sh-small">{rows.length} résultat(s)</span>
      </div>
      {rows.length === 0 ? (
        <div className="sh-card-body"><EmptyState icon={<Icon.Search />} title="Aucune réservation ne correspond" /></div>
      ) : (
        <div className="sh-table-wrap">
          <table className="sh-table">
            <thead>
              <tr><th>Salle</th><th>Demandeur</th><th>Date</th><th>Créneau</th><th>Statut</th><th>Note admin</th><th aria-label="Actions" /></tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.id}>
                  <td data-label="Salle"><strong>{b.facility_name}</strong><span className="sh-cell-sub">{b.purpose}</span></td>
                  <td data-label="Demandeur">{b.user_name}<span className="sh-cell-sub">{b.user_email}</span></td>
                  <td data-label="Date">{formatDate(b.date)}</td>
                  <td data-label="Créneau">{b.start_time} – {b.end_time}</td>
                  <td data-label="Statut"><StatusBadge status={b.status} /></td>
                  <td data-label="Note admin" className="sh-cell-clip">{b.admin_notes || '—'}</td>
                  <td className="sh-cell-actions">
                    {b.status === 'pending' && (
                      <>
                        <button type="button" className="sh-icon-btn sh-icon-btn-success" title="Approuver" aria-label={`Approuver la réservation de ${b.user_name}`}
                          disabled={busy === `b-${b.id}`} onClick={() => onApprove(b)}><Icon.Check /></button>
                        <button type="button" className="sh-icon-btn sh-icon-btn-danger" title="Refuser" aria-label={`Refuser la réservation de ${b.user_name}`}
                          disabled={busy === `b-${b.id}`} onClick={() => onReject(b)}><Icon.X /></button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

/* ── Salles ────────────────────────────────────────────────────────────── */
function FacilitiesTable({ items, busy, onEdit, onToggle }) {
  if (items.length === 0) {
    return <div className="sh-card-body"><EmptyState icon={<Icon.Building />} title="Aucune salle enregistrée" /></div>
  }
  return (
    <div className="sh-table-wrap">
      <table className="sh-table">
        <thead>
          <tr><th>Salle</th><th>Type</th><th>Capacité</th><th>Validation</th><th>État</th><th aria-label="Actions" /></tr>
        </thead>
        <tbody>
          {[...items].sort((a, b) => Number(b.is_active) - Number(a.is_active) || a.name.localeCompare(b.name)).map((f) => {
            const info = typeInfo(f.facility_type)
            return (
              <tr key={f.id} className={f.is_active ? undefined : 'sh-row-muted'}>
                <td data-label="Salle"><strong>{f.name}</strong><span className="sh-cell-sub">{f.location}</span></td>
                <td data-label="Type"><span className="sh-type" style={{ '--type-color': info.color }}>{info.label}</span></td>
                <td data-label="Capacité">{f.capacity} places</td>
                <td data-label="Validation">{f.requires_approval ? 'Requise' : 'Automatique'}</td>
                <td data-label="État">
                  <span className={`sh-badge ${f.is_active ? 'sh-badge-success' : 'sh-badge-neutral'}`}>{f.is_active ? 'Active' : 'Inactive'}</span>
                </td>
                <td className="sh-cell-actions">
                  <button type="button" className="sh-icon-btn" title="Modifier" aria-label={`Modifier ${f.name}`} onClick={() => onEdit(f)}><Icon.Edit /></button>
                  <button type="button" className={`sh-icon-btn ${f.is_active ? 'sh-icon-btn-danger' : 'sh-icon-btn-success'}`}
                    title={f.is_active ? 'Désactiver' : 'Réactiver'} aria-label={`${f.is_active ? 'Désactiver' : 'Réactiver'} ${f.name}`}
                    disabled={busy === `f-${f.id}`} onClick={() => onToggle(f)}>
                    {f.is_active ? <Icon.Power /> : <Icon.Restore />}
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/* ── Utilisateurs ──────────────────────────────────────────────────────── */
function UsersTable({ items }) {
  if (items.length === 0) {
    return <div className="sh-card-body"><EmptyState icon={<Icon.Users />} title="Aucun compte" /></div>
  }
  return (
    <div className="sh-table-wrap">
      <table className="sh-table">
        <thead><tr><th>Nom</th><th>Rôle</th><th>Matricule</th><th>Département</th><th>Inscription</th><th>État</th></tr></thead>
        <tbody>
          {items.map((u) => (
            <tr key={u.id}>
              <td data-label="Nom"><strong>{u.name}</strong><span className="sh-cell-sub">{u.email}</span></td>
              <td data-label="Rôle"><span className={`sh-badge sh-role-${u.role}`}>{ROLE_LABELS[u.role] || u.role}</span></td>
              <td data-label="Matricule">{u.student_id || '—'}</td>
              <td data-label="Département">{u.department || '—'}</td>
              <td data-label="Inscription">{u.created_at ? new Date(u.created_at).toLocaleDateString('fr-FR') : '—'}</td>
              <td data-label="État">
                <span className={`sh-badge ${u.is_active !== false ? 'sh-badge-success' : 'sh-badge-neutral'}`}>
                  {u.is_active !== false ? 'Actif' : 'Inactif'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/* ── Refus motivé ──────────────────────────────────────────────────────── */
function RejectModal({ booking, busy, onCancel, onConfirm }) {
  const [reason, setReason] = useState('')
  const [touched, setTouched] = useState(false)
  const error = touched && reason.trim().length < 3 ? 'Indiquez un motif (3 caractères minimum).' : ''
  const submit = (e) => {
    e.preventDefault()
    setTouched(true)
    if (reason.trim().length >= 3) onConfirm(reason.trim())
  }
  return (
    <Modal title="Refuser la réservation" onClose={onCancel}
      footer={(
        <>
          <button type="button" className="sh-btn sh-btn-ghost" onClick={onCancel}>Annuler</button>
          <button type="submit" form="sh-reject-form" className="sh-btn sh-btn-danger" disabled={busy}>
            {busy ? <Spinner /> : <Icon.X />} Refuser
          </button>
        </>
      )}>
      <form id="sh-reject-form" onSubmit={submit} noValidate className="sh-form">
        <p className="sh-muted">
          <strong>{booking.facility_name}</strong> · {formatDate(booking.date, { weekday: 'long', day: 'numeric', month: 'long' })},
          {' '}{booking.start_time} – {booking.end_time} · {booking.user_name}
        </p>
        <div className="sh-field">
          <label htmlFor="sh-reject-reason">Motif du refus <small>communiqué au demandeur</small></label>
          <textarea id="sh-reject-reason" className="sh-input" rows={3} maxLength={500} value={reason}
            onChange={(e) => setReason(e.target.value)} onBlur={() => setTouched(true)} aria-invalid={!!error || undefined} />
          {error && <span className="sh-field-err">{error}</span>}
        </div>
      </form>
    </Modal>
  )
}

/* ── Création / modification de salle ──────────────────────────────────── */
const EMPTY_FACILITY = { name: '', location: '', capacity: '', facility_type: 'room', description: '',
  amenities: '', image_url: '', requires_approval: false }

function validateFacility(f) {
  const e = {}
  if (f.name.trim().length < 2) e.name = 'Le nom doit contenir au moins 2 caractères.'
  if (f.location.trim().length < 2) e.location = 'La localisation doit contenir au moins 2 caractères.'
  const cap = Number(f.capacity)
  if (!Number.isInteger(cap) || cap < 1 || cap > 5000) e.capacity = 'Capacité entre 1 et 5000.'
  if (!FACILITY_TYPES[f.facility_type]) e.facility_type = 'Type invalide.'
  if (f.image_url.trim() && !/^https?:\/\/\S+$/.test(f.image_url.trim())) e.image_url = 'URL invalide (http:// ou https://).'
  return e
}

function FacilityFormModal({ initial, onClose, onSaved }) {
  const isEdit = Boolean(initial?.id)
  const [form, setForm] = useState(() => (isEdit ? {
    name: initial.name || '', location: initial.location || '', capacity: String(initial.capacity ?? ''),
    facility_type: initial.facility_type || 'other', description: initial.description || '',
    amenities: (initial.amenities || []).join(', '), image_url: initial.image_url || '',
    requires_approval: !!initial.requires_approval,
  } : EMPTY_FACILITY))
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [saving, setSaving] = useState(false)

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }

  const submit = async (e) => {
    e.preventDefault()
    const local = validateFacility(form)
    setErrors(local)
    if (Object.keys(local).length) return
    setSaving(true)
    setServerError('')
    const payload = {
      name: form.name.trim(),
      location: form.location.trim(),
      capacity: Number(form.capacity),
      facility_type: form.facility_type,
      description: form.description.trim() || null,
      amenities: form.amenities.split(',').map((a) => a.trim()).filter(Boolean),
      image_url: form.image_url.trim() || null,
      requires_approval: form.requires_approval,
    }
    try {
      const { data } = isEdit
        ? await api.put(`/facilities/${initial.id}`, payload)
        : await api.post('/facilities', payload)
      onSaved(data.data, !isEdit)
    } catch (err) {
      setServerError(err.displayMessage || 'Enregistrement impossible.')
      setErrors(err.fieldErrors || {})
    } finally {
      setSaving(false)
    }
  }

  const field = (key, label, input, hint) => (
    <div className="sh-field">
      <label htmlFor={`sh-f-${key}`}>{label}{hint && <small>{hint}</small>}</label>
      {input}
      {errors[key] && <span className="sh-field-err">{errors[key]}</span>}
    </div>
  )

  return (
    <Modal wide title={isEdit ? `Modifier « ${initial.name} »` : 'Nouvelle salle'} onClose={onClose}
      footer={(
        <>
          <button type="button" className="sh-btn sh-btn-ghost" onClick={onClose}>Annuler</button>
          <button type="submit" form="sh-facility-form" className="sh-btn sh-btn-primary" disabled={saving}>
            {saving ? <Spinner /> : <Icon.Check />} {isEdit ? 'Enregistrer' : 'Créer la salle'}
          </button>
        </>
      )}>
      <form id="sh-facility-form" className="sh-form" onSubmit={submit} noValidate>
        {serverError && <div className="sh-alert sh-alert-danger"><Icon.Alert />{serverError}</div>}
        <div className="sh-form-grid">
          {field('name', 'Nom', <input id="sh-f-name" className="sh-input" value={form.name} maxLength={200}
            onChange={(e) => set('name', e.target.value)} aria-invalid={!!errors.name || undefined} />)}
          {field('location', 'Localisation', <input id="sh-f-location" className="sh-input" value={form.location} maxLength={200}
            onChange={(e) => set('location', e.target.value)} aria-invalid={!!errors.location || undefined} />)}
          {field('facility_type', 'Type', (
            <select id="sh-f-facility_type" className="sh-input" value={form.facility_type}
              onChange={(e) => set('facility_type', e.target.value)} aria-invalid={!!errors.facility_type || undefined}>
              {Object.entries(FACILITY_TYPES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          ))}
          {field('capacity', 'Capacité', <input id="sh-f-capacity" className="sh-input" type="number" min={1} max={5000}
            value={form.capacity} onChange={(e) => set('capacity', e.target.value)} aria-invalid={!!errors.capacity || undefined} />)}
        </div>
        {field('description', 'Description', <textarea id="sh-f-description" className="sh-input" rows={3} maxLength={2000}
          value={form.description} onChange={(e) => set('description', e.target.value)} />, 'facultatif')}
        {field('amenities', 'Équipements', <input id="sh-f-amenities" className="sh-input" value={form.amenities}
          placeholder="Vidéoprojecteur, Wi-Fi, Tableau blanc" onChange={(e) => set('amenities', e.target.value)}
          aria-invalid={!!errors.amenities || undefined} />, 'séparés par des virgules')}
        {field('image_url', "URL de l'image", <input id="sh-f-image_url" className="sh-input" type="url" maxLength={255}
          value={form.image_url} placeholder="https://…" onChange={(e) => set('image_url', e.target.value)}
          aria-invalid={!!errors.image_url || undefined} />, 'facultatif')}
        <label className="sh-check">
          <input type="checkbox" checked={form.requires_approval} onChange={(e) => set('requires_approval', e.target.checked)} />
          <span>Les réservations de cette salle doivent être validées par un administrateur</span>
        </label>
      </form>
    </Modal>
  )
}
