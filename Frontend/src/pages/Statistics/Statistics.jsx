import { useEffect, useState } from 'react'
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
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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

  const user = JSON.parse(sessionStorage.getItem('user') || '{}')

  const handleLogout = () => {
    sessionStorage.removeItem('token')
    sessionStorage.removeItem('user')
    navigate('/', { replace: true })
  }

  const fetchStats = async () => {
    setLoading(true)
    setError('')

    try {
      const token = sessionStorage.getItem('token')

      const response = await fetch(`${API_URL}/disputes/stats`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to load statistics')
      }

      setStats({
        ...initialStats,
        ...data.stats,
      })

      setLastUpdated(new Date())
    } catch (err) {
      setError(err.message || 'Unable to connect to the server')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!sessionStorage.getItem('token')) {
      navigate('/', { replace: true })
      return
    }

    if (user.role !== 'admin') {
      navigate('/dashboard', { replace: true })
      return
    }

    fetchStats()
  }, [])

  const cards = [
    {
      title: 'Total Disputes',
      value: stats.totalDisputes,
      description: 'All submitted disputes',
      icon: '▦',
      type: 'total',
    },
    {
      title: 'Pending',
      value: stats.pendingDisputes,
      description: 'Awaiting administrator review',
      icon: '◷',
      type: 'pending',
    },
    {
      title: 'Under Review',
      value: stats.underReviewDisputes,
      description: 'Currently being investigated',
      icon: '⌕',
      type: 'review',
    },
    {
      title: 'Resolved',
      value: stats.resolvedDisputes,
      description: 'Successfully resolved',
      icon: '✓',
      type: 'resolved',
    },
    {
      title: 'Rejected',
      value: stats.rejectedDisputes,
      description: 'Disputes not approved',
      icon: '×',
      type: 'rejected',
    },
  ]

  const resolutionRate =
    stats.totalDisputes > 0
      ? ((stats.resolvedDisputes / stats.totalDisputes) * 100).toFixed(1)
      : '0.0'

  const statusItems = [
    { label: 'Pending', value: stats.pendingDisputes, color: '#d97706' },
    { label: 'Under Review', value: stats.underReviewDisputes, color: '#2563eb' },
    { label: 'Resolved', value: stats.resolvedDisputes, color: '#16a34a' },
    { label: 'Rejected', value: stats.rejectedDisputes, color: '#dc2626' },
  ]

  const getPercentage = (value) => {
    if (!stats.totalDisputes) return 0
    return (value / stats.totalDisputes) * 100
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
            {error}
          </div>
        )}

        <section className={styles.summary} aria-label="Summary">
          <div>
            <span>Total disputed amount</span>
            <h2>
              ₹{Number(stats.totalDisputedAmount || 0).toLocaleString('en-IN')}
            </h2>
            <p>Combined value of submitted disputes</p>
          </div>

          <div className={styles.resolution}>
            <span>Resolution rate</span>
            <h2>{resolutionRate}%</h2>
            <p>Resolved disputes / total disputes</p>
          </div>
        </section>

        <section className={styles.grid} aria-label="Disputes by status">
          {cards.map((card) => (
            <article className={styles.card} key={card.type}>
              <div className={`${styles.icon} ${styles[card.type]}`} aria-hidden="true">
                {card.icon}
              </div>

              <p className={styles.cardTitle}>{card.title}</p>

              <h2>
                {loading ? '—' : card.value.toLocaleString('en-IN')}
              </h2>

              <p className={styles.description}>
                {card.description}
              </p>
            </article>
          ))}
        </section>

        <section className={styles.breakdown}>
          <div className={styles.sectionHeader}>
            <h2>Dispute status breakdown</h2>
            <p>Distribution of all submitted disputes.</p>
          </div>

          {statusItems.map((item) => (
            <div className={styles.statusRow} key={item.label}>
              <div className={styles.statusInfo}>
                <span>{item.label}</span>
                <strong>
                  {loading
                    ? '—'
                    : `${item.value.toLocaleString('en-IN')} (${getPercentage(item.value).toFixed(0)}%)`}
                </strong>
              </div>

              <div
                className={styles.progressTrack}
                role="progressbar"
                aria-label={`${item.label} disputes`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(getPercentage(item.value))}
              >
                <div
                  className={styles.progressBar}
                  style={{
                    width: `${getPercentage(item.value)}%`,
                    backgroundColor: item.color,
                  }}
                />
              </div>
            </div>
          ))}

          {!loading && stats.totalDisputes === 0 && (
            <p className={styles.empty}>
              No disputes have been submitted yet.
            </p>
          )}
        </section>

        <footer className={styles.footer}>
          {lastUpdated
            ? `Last updated: ${lastUpdated.toLocaleString()}`
            : 'Statistics are loaded from the server.'}
        </footer>
      </main>
    </div>
  )
}

export default Statistics