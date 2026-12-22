import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AuthLayout, PasswordField } from '../Login/App'
import styles from './ResetPassword.module.css'

const API_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:5000/api' : '')

function ResetPassword() {
  const { token } = useParams()
  const navigate = useNavigate()

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (password.length < 8) {
      setError('Password must be at least 8 characters long')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    setLoading(true)

    try {
      const response = await fetch(
        `${API_URL}/auth/reset-password/${encodeURIComponent(token)}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ password }),
        }
      )

      const data = await response.json().catch(() => ({}))

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Password reset failed')
      }

      setSuccess('Your password has been reset successfully. Redirecting to sign in...')

      setPassword('')
      setConfirmPassword('')

      setTimeout(() => {
        navigate('/', { replace: true })
      }, 1800)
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
      title="Create a new password"
      description="Choose a new password for your UPI Dispute Portal account."
    >
      <form onSubmit={handleSubmit}>
        <PasswordField
          id="password"
          label="New password"
          placeholder="Enter new password"
          autoComplete="new-password"
          minLength={8}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />

        <PasswordField
          id="confirmPassword"
          name="confirmPassword"
          label="Confirm new password"
          placeholder="Confirm new password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
        />

        <p className={styles.hint}>
          Your password must contain at least 8 characters.
        </p>

        {error && (
          <p className={styles.error} role="alert">{error}</p>
        )}

        {success && (
          <p className={styles.success} role="status">{success}</p>
        )}

        <button
          type="submit"
          className={styles.submit}
          disabled={loading || Boolean(success)}
        >
          {loading ? 'Updating password...' : 'Reset password'}
        </button>
      </form>

      <p className={styles.switch}>
        <Link to="/">← Back to sign in</Link>
      </p>
    </AuthLayout>
  )
}

export default ResetPassword