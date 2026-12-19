import styles from './Sidebar.module.css'

<div className={styles.sidebar}>
  Sidebar content
</div>


function Sidebar({ user, isAdmin, onLogout }) {
  return (
    <aside className={styles.sidebar}>
      <div className={styles.brand}>
        <span className={styles.brandIcon}>₹</span>
        <span>UPI Dispute Portal</span>
      </div>

      <div className={styles.sectionLabel}>WORKSPACE</div>

      <div className={styles.sidebarLink}>
        <span>▦</span>
        <span>{isAdmin ? 'Admin Dashboard' : 'My Dashboard'}</span>
      </div>

      <div className={styles.profile}>
        <div className={styles.avatar}>
          {(user.name || 'U').charAt(0).toUpperCase()}
        </div>

        <div className={styles.profileDetails}>
          <strong>{user.name || 'User'}</strong>
          <span>{user.role || 'user'}</span>
        </div>
      </div>

      <button className={styles.logoutButton} onClick={onLogout}>
        Log out
      </button>
    </aside>
  )
}

export default Sidebar
