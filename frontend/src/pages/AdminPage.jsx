/**
 * Page Administration : réservée au rôle admin (ProtectedRoute roles=['admin']
 * dans App.jsx ; l'API vérifie aussi le rôle avec @PreAuthorize).
 */
import AdminPanel from '../components/AdminPanel'
import PageShell from '../components/PageShell'

export default function AdminPage() {
  return (
    <PageShell
      title={<>Administration <span>SmartCampus</span></>}
      subtitle="Validez les demandes de réservation, gérez le parc de salles et consultez les comptes."
    >
      <AdminPanel />
    </PageShell>
  )
}
