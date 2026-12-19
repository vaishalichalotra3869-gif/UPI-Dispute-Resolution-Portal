
import { useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './Register.module.css'

function Register() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [mobile, setMobile] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const handleRegister = async (event) => {
    event.preventDefault()

    setError('')
    setSuccess('')
    setLoading(true)

    try {
      const response = await fetch(
        'http://localhost:5000/api/auth/register',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name,
            email,
            mobile,
            password,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Registration failed')
      }

      setSuccess('Registration successful! You can now sign in.')
      setName('')
      setEmail('')
      setMobile('')
      setPassword('')
    } catch (err) {
      setError(err.message || 'Unable to connect to the server')
    } finally {
      setLoading(false)
    }
  }

  
  return (
    <div className={styles.registerPage}>
      <div className={styles.registerCard}>
        <div className={styles.brand}>
          <div className={styles.brandIcon}>₹</div>
          <h1>UPI Dispute Portal</h1>
        </div>

        <p className={styles.subtitle}>
          Create your account to manage UPI disputes
        </p>

        <h2>Create Account</h2>
        <p className={styles.description}>
          Enter your details to get started.
        </p>

        <form onSubmit={handleRegister}>
          <div className={styles.formGroup}>
            <label htmlFor="name">Full Name</label>
            <input
              id="name"
              type="text"
              placeholder="Enter your full name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="register-email">Email Address</label>
            <input
              id="register-email"
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="mobile">Mobile Number</label>
            <input
              id="mobile"
              type="tel"
              placeholder="Enter your mobile number"
              value={mobile}
              onChange={(event) => setMobile(event.target.value)}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="register-password">Password</label>
            <input
              id="register-password"
              type="password"
              placeholder="Create a password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>

          {error && (
            <p className={styles.errorMessage}>{error}</p>
          )}

          {success && (
            <p className={styles.successMessage}>{success}</p>
          )}

          <button type="submit" disabled={loading}>
            {loading ? 'Creating account...' : 'Register'}
          </button>
        </form>

        <p className={styles.registerText}>
          Already have an account? <Link to="/">Sign In</Link>
        </p>

        <p className={styles.securityNote}>
          Your information is protected and secure.
        </p>
      </div>
    </div>
  )

}

export default Register
