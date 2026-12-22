
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../../components/Sidebar/Sidebar'
import styles from './Statistics.module.css'

const API_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:5000/api' : '')

const initialStats = {
  totalDisputes: 0,
  pendingDisputes: 0,
  underReviewDisputes: 0,
  resolvedDisputes: 0,
  rejectedDisputes: 0,
  totalDisputedAmount: 0,
}

function RefreshIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 11a8 8 0 10-2.300 5.700" />
      <path d="M20 4v7h-7" />
    </svg>
  )
}

function Statistics() {
  const navigate = useNavigate()

  const [stats, setStats] = useState(initialStats)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [lastUpdated, setLastUpdated] = useState(null)

  // Safely read the logged-in user from session storage.
  let user = {}

  try {
    user = JSON.parse(sessionStorage.getItem('user') || '{}')
  } catch {
    user = {}
  }

  const handleLogout = () => {
    sessionStorage.removeItem('token')
    sessionStorage.removeItem('user')
    navigate('/', { replace: true })
  }

  // Fetch statistics from the existing backend API.
  const fetchStats = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const token = sessionStorage.getItem('token')

      if (!token) {
        throw new Error('Your session has expired. Please log in again.')
      }

      const response = await fetch(`${API_URL}/disputes/stats`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      const data = await response.json()

      if (!response.ok || !data.success) {
        if (response.status === 401) {
          sessionStorage.removeItem('token')
          sessionStorage.removeItem('user')
          navigate('/', { replace: true })
          return
        }

        if (response.status === 403) {
          navigate('/dashboard', { replace: true })
          return
        }

        throw new Error(data.message || 'Unable to load statistics')
      }

      const receivedStats = data.stats || {}

      setStats({
        totalDisputes: Number(receivedStats.totalDisputes) || 0,
        pendingDisputes: Number(receivedStats.pendingDisputes) || 0,
        underReviewDisputes: Number(receivedStats.underReviewDisputes) || 0,
        resolvedDisputes: Number(receivedStats.resolvedDisputes) || 0,
        rejectedDisputes: Number(receivedStats.rejectedDisputes) || 0,
        totalDisputedAmount: Number(receivedStats.totalDisputedAmount) || 0,
      })

      setLastUpdated(new Date())
    } catch (err) {
      setError(err.message || 'Unable to connect to the server')
    } finally {
      setLoading(false)
    }
  }, [navigate])

  // Check authentication and administrator access.
  useEffect(() => {
    const token = sessionStorage.getItem('token')

    if (!token) {
      navigate('/', { replace: true })
      return
    }

    if (user.role !== 'admin') {
      navigate('/dashboard', { replace: true })
      return
    }

    fetchStats()
  }, [navigate, user.role, fetchStats])

  const formatNumber = (value) =>
    Number(value || 0).toLocaleString('en-IN')

  const formatCurrency = (value) =>
    `₹${formatNumber(value)}`

  const resolutionRate =
    stats.totalDisputes > 0
      ? ((stats.resolvedDisputes / stats.totalDisputes) * 100).toFixed(1)
      : '0.0'

  // All six backend statistics.
  const cards = [
    {
      title: 'Total Disputes',
      value: formatNumber(stats.totalDisputes),
      description: 'All submitted disputes',
      icon: '▦',
      type: 'total',
    },
    {
      title: 'Pending',
      value: formatNumber(stats.pendingDisputes),
      description: 'Awaiting administrator review',
      icon: '◷',
      type: 'pending',
    },
    {
      title: 'Under Review',
      value: formatNumber(stats.underReviewDisputes),
      description: 'Currently being investigated',
      icon: '⌕',
      type: 'review',
    },
    {
      title: 'Resolved',
      value: formatNumber(stats.resolvedDisputes),
      description: 'Successfully resolved',
      icon: '✓',
      type: 'resolved',
    },
    {
      title: 'Rejected',
      value: formatNumber(stats.rejectedDisputes),
      description: 'Disputes not approved',
      icon: '×',
      type: 'rejected',
    },
    {
      title: 'Total Disputed Amount',
      value: formatCurrency(stats.totalDisputedAmount),
      description: 'Combined value of all disputes',
      icon: '₹',
      type: 'amount',
    },
  ]

  const statusItems = [
    {
      label: 'Pending',
      value: stats.pendingDisputes,
      color: '#d97706',
    },
    {
      label: 'Under Review',
      value: stats.underReviewDisputes,
      color: '#2563eb',
    },
    {
      label: 'Resolved',
      value: stats.resolvedDisputes,
      color: '#16a34a',
    },
    {
      label: 'Rejected',
      value: stats.rejectedDisputes,
      color: '#dc2626',
    },
  ]

  const getPercentage = (value) => {
    if (!stats.totalDisputes) return 0

    return Math.min(
      (value / stats.totalDisputes) * 100,
      100
    )
  }

  return (
    <div className={styles.layout}>
      <Sidebar
        user={user}
        isAdmin={true}
        onLogout={handleLogout}
      />

      <main className={styles.main}>
        <header className={styles.header}>
          <div>
            <p className={styles.eyebrow}>ADMINISTRATION</p>

            <h1>Dispute Statistics</h1>

            <p className={styles.subtitle}>
              Monitor dispute volume and resolution performance.
            </p>
          </div>

          <button
            className={styles.refreshButton}
            onClick={fetchStats}
            disabled={loading}
          >
            <RefreshIcon />
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </header>

        {error && (
          <div className={styles.error} role="alert">
            <span>{error}</span>

            <button
              type="button"
              onClick={fetchStats}
              disabled={loading}
            >
              Try again
            </button>
          </div>
        )}

        {/* Resolution performance */}
        <section
          className={styles.summary}
          aria-label="Resolution performance"
        >
          <div className={styles.resolution}>
            <span>Resolution rate</span>

            <h2>{loading ? '—' : `${resolutionRate}%`}</h2>

            <p>
              Percentage of disputes successfully resolved
            </p>
          </div>
        </section>

        {/* Six statistics cards */}
        <section
          className={styles.grid}
          aria-label="Dispute statistics"
        >
          {cards.map((card) => (
            <article
              className={styles.card}
              key={card.type}
            >
              <div
                className={`${styles.icon} ${styles[card.type]}`}
                aria-hidden="true"
              >
                {card.icon}
              </div>

              <p className={styles.cardTitle}>
                {card.title}
              </p>

              <h2>
                {loading ? '—' : card.value}
              </h2>

              <p className={styles.description}>
                {card.description}
              </p>
            </article>
          ))}
        </section>

        {/* Status distribution */}
        <section className={styles.breakdown}>
          <div className={styles.sectionHeader}>
            <div>
              <h2>Dispute Status Breakdown</h2>

              <p>
                Distribution of disputes across different statuses.
              </p>
            </div>

            <span className={styles.totalBadge}>
              {loading
                ? 'Loading...'
                : `${formatNumber(stats.totalDisputes)} Total`}
            </span>
          </div>

          {statusItems.map((item) => {
            const percentage = getPercentage(item.value)

            return (
              <div
                className={styles.statusRow}
                key={item.label}
              >
                <div className={styles.statusInfo}>
                  <span>{item.label}</span>

                  <strong>
                    {loading
                      ? '—'
                      : `${formatNumber(item.value)} (${percentage.toFixed(1)}%)`}
                  </strong>
                </div>

                <div
                  className={styles.progressTrack}
                  role="progressbar"
                  aria-label={`${item.label} disputes`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(percentage)}
                >
                  <div
                    className={styles.progressBar}
                    style={{
                      width: loading ? '0%' : `${percentage}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </div>
            )
          })}

          {!loading && !error && stats.totalDisputes === 0 && (
            <p className={styles.empty}>
              No disputes have been submitted yet.
            </p>
          )}
        </section>

        <footer className={styles.footer}>
          {lastUpdated
            ? `Last updated: ${lastUpdated.toLocaleString('en-IN')}`
            : 'Statistics are loaded from the server.'}
        </footer>
      </main>
    </div>
  )
}

export default Statistics
