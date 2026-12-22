import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import styles from './Dashboard.module.css'
import DisputesTable from '../../components/DisputesTable/DisputesTable'
import StatCard from '../../components/StatCard/StatCard'
import Sidebar from '../../components/Sidebar/Sidebar'

// VITE_API_URL wins. The localhost fallback applies only during development.
const API_URL =
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000/api' : '')

// "Under Review", "under_review" and "underreview" all become "underreview"
const normalizeStatus = (status = '') => status.toLowerCase().replace(/[^a-z]/g, '')

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

function RefreshIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 11a8 8 0 10-2.300 5.700" />
      <path d="M20 4v7h-7" />
    </svg>
  )
}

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
  const firstName = (user.name || '').trim().split(' ')[0]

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

  // User statistics, calculated from the user's own disputes
  const countByStatus = (key) =>
    disputes.filter((dispute) => normalizeStatus(dispute.status) === key).length
  const userValue = (value) => (disputesLoading ? '...' : value)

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
        <div>
          <p>Unable to verify your session. Please log in again.</p>
          <button
            className={styles.primaryButton}
            onClick={handleLogout}
          >
            Go to login
          </button>
        </div>
      </main>
    )
  }

  return (
    <div className={`${styles.dashboardShell} ${isAdmin ? styles.admin : ''}`}>
      <Sidebar
        user={user}
        isAdmin={isAdmin}
        onLogout={handleLogout}
      />

      <main className={styles.dashboardMain}>
        <header className={styles.dashboardTopbar}>
          <div>
            <p className={styles.eyebrow}>
              {isAdmin ? 'ADMINISTRATION' : 'OVERVIEW'}
              <span className={styles.roleBadge}>
                {isAdmin ? 'Administrator' : 'User'}
              </span>
            </p>

            <h1>{isAdmin ? 'Admin Dashboard' : 'My Dashboard'}</h1>

            <p className={styles.dashboardSubtitle}>
              {isAdmin
                ? 'Monitor and manage submitted UPI disputes.'
                : `Welcome back${firstName ? `, ${firstName}` : ''}. Track the status of your UPI disputes.`}
            </p>
          </div>

          <div className={styles.topbarActions}>
            <button
              className={styles.refreshButton}
              onClick={handleRefresh}
              disabled={disputesLoading || statsLoading}
            >
              <RefreshIcon />
              {disputesLoading || statsLoading ? 'Refreshing...' : 'Refresh'}
            </button>

            {!isAdmin && (
              <button
                className={styles.primaryButton}
                onClick={() => navigate('/create-dispute')}
              >
                <PlusIcon />
                Submit dispute
              </button>
            )}
          </div>
        </header>

        {/* Admin statistics, from the backend */}
        {isAdmin && (
          <section className={styles.statsGrid} aria-label="Dispute statistics">
            {statsError && (
              <p className={styles.errorMessage} role="alert">{statsError}</p>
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

        {/* User statistics, counted from the user's own disputes */}
        {!isAdmin && !disputesError && (
          <section className={styles.statsGrid} aria-label="Your dispute summary">
            <StatCard
              label="Total disputes"
              value={userValue(disputes.length)}
              description="All your submissions"
            />

            <StatCard
              label="Pending"
              value={userValue(countByStatus('pending'))}
              description="Awaiting review"
            />

            <StatCard
              label="Under review"
              value={userValue(countByStatus('underreview'))}
              description="Being investigated"
            />

            <StatCard
              label="Resolved"
              value={userValue(countByStatus('resolved'))}
              description="Successfully resolved"
            />
          </section>
        )}

        <div className={styles.tableArea}>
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
        </div>

        <footer className={styles.dashboardFooter}>
          UPI Dispute Portal · Secure dispute management
        </footer>
      </main>
    </div>
  )
}

export default Dashboard