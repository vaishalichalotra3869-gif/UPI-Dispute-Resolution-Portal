import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AuthLayout } from '../Login/App'
import styles from './ForgotPassword.module.css'

const API_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:5000/api' : '')

function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      const response = await fetch(`${API_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
        }),
      })

      const data = await response.json().catch(() => ({}))

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to process request')
      }

      setSuccess(
        data.message ||
        'If an account exists, password reset instructions will be sent.'
      )
      setEmail('')
    } catch (err) {
      setError(
        err instanceof TypeError
          ? 'Unable to connect to the server. Please try again.'
          : err.message
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Forgot your password?"
      description="Enter your registered email address. We will send you instructions to reset your password."
    >
      <form onSubmit={handleSubmit}>
        <div className={styles.field}>
          <label htmlFor="email">Email address</label>
          <input
            id="email"
            name="email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
          />
        </div>

        {error && (
          <p className={styles.error} role="alert">{error}</p>
        )}

        {success && (
          <p className={styles.success} role="status">{success}</p>
        )}

        <button className={styles.submit} type="submit" disabled={loading}>
          {loading ? 'Sending instructions...' : 'Send reset link'}
        </button>
      </form>

      <p className={styles.switch}>
        <Link to="/">← Back to sign in</Link>
      </p>

      <p className={styles.note}>
        For your security, reset links expire after 15 minutes.
      </p>
    </AuthLayout>
  )
}

export default ForgotPassword