
import styles from './StatCard.module.css'

function StatCard({ label, value, description }) {
  return (
    <article className={styles.card}>
      <span className={styles.label}>{label}</span>
      <strong className={styles.value}>{value}</strong>
      <span className={styles.description}>{description}</span>
    </article>
  )
}

export default StatCard
