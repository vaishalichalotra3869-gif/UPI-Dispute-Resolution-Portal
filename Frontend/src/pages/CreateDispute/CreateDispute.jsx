import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import styles from './CreateDispute.module.css'

// VITE_API_URL wins. The localhost fallback applies only during development.
const API_URL =
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000/api' : '')

function CreateDispute() {
  const navigate = useNavigate()

  const [formData, setFormData] = useState({
    transactionId: '',
    amount: '',
    reason: '',
    description: '',
  })

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData((current) => ({
      ...current,
      [name]: value,
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    const amount = Number(formData.amount)

    if (!formData.transactionId.trim() || !formData.amount || amount <= 0 || !formData.reason) {
      setError('Please enter a transaction ID, a valid amount, and a reason.')
      return
    }

    setLoading(true)

    try {
      const token = sessionStorage.getItem('token')

      const response = await fetch(`${API_URL}/disputes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...formData,
          transactionId: formData.transactionId.trim(),
          amount,
        }),
      })

      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to submit dispute.')
      }

      setSuccess('Your dispute was submitted successfully. Redirecting to your dashboard...')

      setFormData({
        transactionId: '',
        amount: '',
        reason: '',
        description: '',
      })

      setTimeout(() => {
        navigate('/dashboard')
      }, 1200)
    } catch (error) {
      setError(error.message || 'Unable to submit dispute.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <button
          type="button"
          className={styles.backButton}
          onClick={() => navigate('/dashboard')}
        >
          ← Back to Dashboard
        </button>

        <p className={styles.eyebrow}>NEW DISPUTE</p>
        <h1>Submit a dispute</h1>
        <p className={styles.subtitle}>
          Enter your transaction details so our team can review your issue.
        </p>

        {error && <p className={styles.error} role="alert">{error}</p>}
        {success && <p className={styles.success} role="status">{success}</p>}

        <form onSubmit={handleSubmit}>
          <div className={styles.row}>
            <div className={styles.field}>
              <label htmlFor="transactionId">Transaction ID <span>*</span></label>
              <input
                id="transactionId"
                name="transactionId"
                value={formData.transactionId}
                onChange={handleChange}
                placeholder="Your UPI transaction ID"
                required
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="amount">Amount <span>*</span></label>
              <div className={styles.amountWrap}>
                <span className={styles.currency} aria-hidden="true">₹</span>
                <input
                  id="amount"
                  name="amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={formData.amount}
                  onChange={handleChange}
                  placeholder="0.00"
                  required
                />
              </div>
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="reason">Reason <span>*</span></label>
            <select
              id="reason"
              name="reason"
              value={formData.reason}
              onChange={handleChange}
              required
            >
              <option value="">Select a reason</option>
              <option value="failed_transaction">Failed transaction</option>
              <option value="pending_transaction">Pending transaction</option>
              <option value="wrong_transfer">Wrong transfer</option>
              <option value="fraud">Suspected fraud</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Explain what happened (optional)"
              rows="3"
            />
            <span className={styles.counter}>
              {formData.description.length} characters
            </span>
          </div>

          <div className={styles.actions}>
            <button
              type="button"
              className={styles.cancel}
              onClick={() => navigate('/dashboard')}
              disabled={loading}
            >
              Cancel
            </button>

            <button type="submit" className={styles.submit} disabled={loading}>
              {loading ? 'Submitting...' : 'Submit dispute'}
            </button>
          </div>
        </form>

        <p className={styles.note}>
          Never share your UPI PIN or OTP. Our team will never ask for it.
        </p>
      </section>
    </main>
  )
}

export default CreateDispute