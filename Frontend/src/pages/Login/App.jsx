import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import styles from './Login.module.css'
import Brand from '../../components/Brand/Brand'

function App() {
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
    const response = await fetch(
      'http://localhost:5000/api/auth/login',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          password,
        }),
      }
    )

    const data = await response.json()

    if (!response.ok || !data.success) {
      throw new Error(data.message || 'Login failed')
    }

    sessionStorage.setItem('token', data.token)
sessionStorage.setItem('user', JSON.stringify(data.user))

navigate('/dashboard')

    console.log('Login successful')
    console.log('Logged-in user:', data.user)

    // Token handling and navigation will be added later.
  } catch (error) {
    setError(error.message || 'Unable to connect to the server')
  } finally {
    setLoading(false)
  }
}

  return (
    <div className={styles.loginPage}>
      <div className={styles.loginCard}>
       <Brand />

        <p className={styles.subtitle}>
          Secure and simple UPI dispute resolution
        </p>

        <h2>Welcome Back</h2>
        <p className={styles.description}>
          Sign in to track and manage your disputes.
        </p>

        <form onSubmit={handleLogin}>
          <div className={styles.formGroup}>
            <label htmlFor="email">Email Address</label>
            <input
  type="email"
  id="email"
  name="email"
  placeholder="Enter your email"
  value={email}
  onChange={(event) => setEmail(event.target.value)}
  required
/>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="password">Password</label>
            <input
  type="password"
  id="password"
  name="password"
  placeholder="Enter your password"
  value={password}
  onChange={(event) => setPassword(event.target.value)}
  required
/>
          </div>

          {error && <p className={styles.errorMessage}>{error}</p>}

          <button type="submit" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className={styles.registerText}>
          Don't have an account? <a href="/register">Register</a>
        </p>

        <p className={styles.securityNote}>
          Your information is protected and secure.
        </p>
      </div>
    </div>
  )
}

export default App