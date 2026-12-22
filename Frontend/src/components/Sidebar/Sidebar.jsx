
import styles from './Sidebar.module.css';
import { Link } from 'react-router-dom';

function Sidebar({ user, isAdmin, onLogout }) {
  return (
    <aside className={styles.sidebar}>
      {/* Brand */}
      <div className={styles.brand}>
        <span className={styles.brandIcon}>₹</span>
        <span>UPI Dispute Portal</span>
      </div>

      {/* Workspace Section */}
      <div className={styles.sectionLabel}>WORKSPACE</div>

      {/* Dashboard Link */}
      <Link to={isAdmin ? '/admin/dashboard' : '/dashboard'} className={styles.sidebarLink}>
        <span>▦</span>
        <span>{isAdmin ? 'Admin Dashboard' : 'My Dashboard'}</span>
      </Link>

      {/* Admin-only Dispute Statistics Link */}
      {isAdmin && (
        <Link to="/admin/statistics" className={styles.sidebarLink}>
          <span>▥</span>
          <span>Dispute Statistics</span>
        </Link>
      )}

      {/* User Profile */}
      <div className={styles.profile}>
        <div className={styles.avatar}>
          {(user?.name || 'U').charAt(0).toUpperCase()}
        </div>

        <div className={styles.profileDetails}>
          <strong>{user?.name || 'User'}</strong>
          <span>{user?.role || 'user'}</span>
        </div>
      </div>

      {/* Logout Button */}
      <button className={styles.logoutButton} onClick={onLogout}>
        Log out
      </button>
    </aside>
  );
}

export default Sidebar;
