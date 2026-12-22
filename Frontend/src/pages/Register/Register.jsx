import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AuthLayout, PasswordField } from '../Login/App'
import styles from './Register.module.css'

// VITE_API_URL wins. The localhost fallback applies only during development.
const API_URL =
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000/api' : '')
const emptyForm = { name: '', email: '', mobile: '', password: '' }

function Register() {
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const update = (field) => (event) => setForm({ ...form, [field]: event.target.value })

  const handleRegister = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await response.json().catch(() => ({}))

      if (!response.ok || !data.success) {
        throw new Error(data.message || `Registration failed (error ${response.status} from ${response.url})`)
      }

      setSuccess('Registration successful! You can now sign in.')
      setForm(emptyForm)
    } catch (err) {
      setError(err instanceof TypeError ? 'Unable to connect to the server. Please try again.' : err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout title="Create account" description="Enter your details to get started.">
      <form onSubmit={handleRegister}>
        <div className={styles.field}>
          <label htmlFor="name">Full name</label>
          <input id="name" type="text" autoComplete="name" value={form.name} onChange={update('name')} required />
        </div>
        <div className={styles.field}>
          <label htmlFor="register-email">Email address</label>
          <input id="register-email" type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={update('email')} required />
        </div>
        <div className={styles.field}>
          <label htmlFor="mobile">Mobile number</label>
          <input id="mobile" type="tel" autoComplete="tel" value={form.mobile} onChange={update('mobile')} required />
        </div>
        <PasswordField id="register-password" label="Password" autoComplete="new-password" value={form.password} onChange={update('password')} />
        {error && <p className={styles.error} role="alert">{error}</p>}
        {success && <p className={styles.success} role="status">{success}</p>}
        <button className={styles.submit} type="submit" disabled={loading}>
          {loading ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className={styles.switch}>Already have an account? <Link to="/">Sign in</Link></p>
    </AuthLayout>
  )
}

export default Register