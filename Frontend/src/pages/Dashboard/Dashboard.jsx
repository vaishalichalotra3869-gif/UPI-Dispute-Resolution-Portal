
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import styles from './Dashboard.module.css'
import DisputesTable from '../../components/DisputesTable/DisputesTable'
import StatCard from '../../components/StatCard/StatCard'
import Sidebar from '../../components/Sidebar/Sidebar'

const API_URL = 'http://localhost:5000/api'

function Dashboard() {
  const navigate = useNavigate()

  const [isVerified, setIsVerified] = useState(false)
  const [loading, setLoading] = useState(true)

  const [disputes, setDisputes] = useState([])
  const [disputesLoading, setDisputesLoading] = useState(false)
  const [disputesError, setDisputesError] = useState('')

  // Admin statistics
  const [stats, setStats] = useState(null)
  const [statsLoading, setStatsLoading] = useState(false)
  const [statsError, setStatsError] = useState('')

  const [updatingId, setUpdatingId] = useState('')
  const [updateMessage, setUpdateMessage] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const user = JSON.parse(sessionStorage.getItem('user') || '{}')
  const isAdmin = user.role === 'admin'

  // Fetch disputes
  const fetchDisputes = async () => {
    setDisputesLoading(true)
    setDisputesError('')

    try {
      const token = sessionStorage.getItem('token')

      const endpoint = isAdmin
        ? `${API_URL}/disputes/all`
        : `${API_URL}/disputes/my`

      const response = await fetch(endpoint, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to fetch disputes')
      }

      setDisputes(data.disputes || [])
    } catch (error) {
      setDisputesError(error.message || 'Unable to load disputes')
    } finally {
      setDisputesLoading(false)
    }
  }

  // Fetch admin dashboard statistics
  const fetchStats = async () => {
    if (!isAdmin) return

    setStatsLoading(true)
    setStatsError('')

    try {
      const token = sessionStorage.getItem('token')

      const response = await fetch(`${API_URL}/disputes/stats`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to fetch statistics')
      }

      setStats(data.stats)
    } catch (error) {
      setStatsError(error.message || 'Unable to load statistics')
    } finally {
      setStatsLoading(false)
    }
  }

  // Refresh disputes and statistics together
  const handleRefresh = async () => {
    await Promise.all([
      fetchDisputes(),
      isAdmin ? fetchStats() : Promise.resolve(),
    ])
  }

  // Verify user session
  useEffect(() => {
    const verifySession = async () => {
      const token = sessionStorage.getItem('token')

      if (!token) {
        sessionStorage.removeItem('user')
        navigate('/', { replace: true })
        return
      }

      try {
        const response = await fetch(`${API_URL}/auth/protected`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        const data = await response.json()

        if (!response.ok || !data.success) {
          sessionStorage.removeItem('token')
          sessionStorage.removeItem('user')
          navigate('/', { replace: true })
          return
        }

        setIsVerified(true)

        await handleRefresh()
      } catch (error) {
        console.error('Session verification failed:', error)
        setIsVerified(false)
      } finally {
        setLoading(false)
      }
    }

    verifySession()
  }, [navigate])

  // Update dispute status
  const handleStatusChange = async (disputeId, status) => {
    setUpdatingId(disputeId)
    setUpdateMessage('')

    try {
      const token = sessionStorage.getItem('token')

      const response = await fetch(
        `${API_URL}/disputes/${disputeId}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status }),
        }
      )

      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Could not update status')
      }

      setDisputes((current) =>
        current.map((dispute) =>
          dispute._id === disputeId
            ? { ...dispute, status: data.dispute.status }
            : dispute
        )
      )

      setUpdateMessage('Status updated successfully.')

      // Refresh statistics after status update
      await fetchStats()
    } catch (error) {
      setUpdateMessage(error.message || 'Could not update status')
    } finally {
      setUpdatingId('')
    }
  }

  // Logout
  const handleLogout = () => {
    sessionStorage.removeItem('token')
    sessionStorage.removeItem('user')
    navigate('/', { replace: true })
  }

  // Search and status filtering
  const filteredDisputes = disputes.filter((dispute) => {
    const query = search.toLowerCase()

    const matchesSearch =
      (dispute.transactionId || '').toLowerCase().includes(query) ||
      (dispute.reason || '').toLowerCase().includes(query) ||
      (dispute.description || '').toLowerCase().includes(query)

    const matchesStatus =
      statusFilter === 'all' || dispute.status === statusFilter

    return matchesSearch && matchesStatus
  })

  if (loading) {
    return (
      <main className={styles.dashboardMessage}>
        Verifying your session...
      </main>
    )
  }

  if (!isVerified) {
    return (
      <main className={styles.dashboardMessage}>
        Unable to verify your session. Please log in again.
      </main>
    )
  }

  return (
    <div className="dashboard-shell">
      <Sidebar
        user={user}
        isAdmin={isAdmin}
        onLogout={handleLogout}
      />

      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <div>
            <p className="eyebrow">OVERVIEW</p>

            <h1>{isAdmin ? 'Admin Dashboard' : 'My Dashboard'}</h1>

            <p className="dashboard-subtitle">
              {isAdmin
                ? 'Monitor and manage submitted UPI disputes.'
                : 'Track the status of your UPI disputes.'}
            </p>

            {!isAdmin && (
              <button
                className="refresh-button"
                onClick={() => navigate('/create-dispute')}
              >
                + Submit Dispute
              </button>
            )}
          </div>

          <button
            className="refresh-button"
            onClick={handleRefresh}
            disabled={disputesLoading || statsLoading}
          >
            {disputesLoading || statsLoading
              ? 'Refreshing...'
              : '↻ Refresh'}
          </button>
        </header>

        {/* Admin Dashboard Statistics */}
        {isAdmin && (
          <section className="stats-grid">
            {statsError && (
              <p className="error-message">{statsError}</p>
            )}

            <StatCard
              label="Total disputes"
              value={statsLoading ? '...' : stats?.totalDisputes ?? 0}
              description="All submissions"
            />

            <StatCard
              label="Pending"
              value={statsLoading ? '...' : stats?.pendingDisputes ?? 0}
              description="Awaiting review"
            />

            <StatCard
              label="Under review"
              value={statsLoading ? '...' : stats?.underReviewDisputes ?? 0}
              description="Being investigated"
            />

            <StatCard
              label="Resolved"
              value={statsLoading ? '...' : stats?.resolvedDisputes ?? 0}
              description="Successfully resolved"
            />

            <StatCard
              label="Rejected"
              value={statsLoading ? '...' : stats?.rejectedDisputes ?? 0}
              description="Rejected disputes"
            />

            <StatCard
              label="Total disputed amount"
              value={
                statsLoading
                  ? '...'
                  : `₹${(stats?.totalDisputedAmount ?? 0).toLocaleString('en-IN')}`
              }
              description="Total amount across all disputes"
            />
          </section>
        )}

        <DisputesTable
          isAdmin={isAdmin}
          filteredDisputes={filteredDisputes}
          disputesLoading={disputesLoading}
          disputesError={disputesError}
          updateMessage={updateMessage}
          search={search}
          setSearch={setSearch}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          updatingId={updatingId}
          handleStatusChange={handleStatusChange}
        />

        <footer className="dashboard-footer">
          UPI Dispute Portal · Secure dispute management
        </footer>
      </main>
    </div>
  )
}

export default Dashboard
