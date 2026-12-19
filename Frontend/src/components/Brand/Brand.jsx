
import styles from './Brand.module.css'

function Brand() {
  return (
    <div className={styles.brand}>
      <div className={styles.brandIcon}>₹</div>
      <h1 className={styles.title}>UPI Dispute Portal</h1>
    </div>
  )
}

export default Brand
