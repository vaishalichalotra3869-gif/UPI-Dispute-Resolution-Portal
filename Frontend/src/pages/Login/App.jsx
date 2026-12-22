import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import styles from './Login.module.css'

// VITE_API_URL wins. The localhost fallback applies only during development.
const API_URL =
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000/api' : '')

const stages = [
  ['Pending', 'Your dispute is submitted and waiting for review.'],
  ['Under Review', 'An administrator is checking the transaction.'],
  ['Resolved or Rejected', 'The final status appears on your dashboard.'],
]

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.500-1-8-4-8-9V6z" />
      <path d="M8.5 12l2.500 2.500 4.500-5" />
    </svg>
  )
}

export function PasswordField({ id, label, value, onChange, ...props }) {
  const [visible, setVisible] = useState(false)

  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <div className={styles.passwordWrap}>
        <input id={id} name="password" type={visible ? 'text' : 'password'} value={value} onChange={onChange} required {...props} />
        <button type="button" className={styles.toggle} onClick={() => setVisible(!visible)} aria-label={visible ? 'Hide password' : 'Show password'}>
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
    </div>
  )
}

export function AuthLayout({ title, description, children }) {
  return (
    <div className={styles.page}>
      <aside className={styles.panel}>
        <div className={styles.brand}>
          <span className={styles.logo}><ShieldIcon /></span>
          UPI Dispute Resolution Portal
        </div>
        <div>
          <p className={styles.headline}>Raise a UPI dispute and follow it to a decision.</p>
          <ol className={styles.timeline}>
            {stages.map(([name, text]) => (
              <li key={name}>
                <strong>{name}</strong>
                <span>{text}</span>
              </li>
            ))}
          </ol>
        </div>
        <p className={styles.footnote}>Never share your UPI PIN or OTP with anyone.</p>
      </aside>

      <main className={styles.main}>
        <div className={styles.card}>
          <h1>{title}</h1>
          <p className={styles.description}>{description}</p>
          {children}
        </div>
      </main>
    </div>
  )
}

function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = await response.json().catch(() => ({}))

      if (!response.ok || !data.success) {
        throw new Error(data.message || `Login failed (error ${response.status} from ${response.url})`)
      }

      sessionStorage.setItem('token', data.token)
      sessionStorage.setItem('user', JSON.stringify(data.user))
      navigate('/dashboard')
    } catch (err) {
      setError(err instanceof TypeError ? 'Unable to connect to the server. Please try again.' : err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout title="Sign in" description="Track and manage your UPI disputes.">
      <form onSubmit={handleLogin}>
        <div className={styles.field}>
          <label htmlFor="email">Email address</label>
          <input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <PasswordField id="password" label="Password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <Link className={styles.forgot} to="/forgot-password">Forgot password?</Link>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <button className={styles.submit} type="submit" disabled={loading}>
          {loading ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
      <p className={styles.switch}>Don’t have an account? <Link to="/register">Register</Link></p>
    </AuthLayout>
  )
}

export default Login