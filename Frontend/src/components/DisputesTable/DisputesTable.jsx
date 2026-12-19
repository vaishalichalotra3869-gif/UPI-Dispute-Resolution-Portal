
import styles from './DisputesTable.module.css'

function DisputesTable({
  isAdmin,
  filteredDisputes,
  disputesLoading,
  disputesError,
  updateMessage,
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  updatingId,
  handleStatusChange,
}) {
  return (
    <section className={styles.panel}>
      <div className={styles.panelHeading}>
        <div>
          <h2>{isAdmin ? 'All disputes' : 'My disputes'}</h2>
          <p>Review transaction details and current status.</p>
        </div>

        <span className={styles.recordCount}>
          {filteredDisputes.length} records
        </span>
      </div>

      {updateMessage && (
        <p className={styles.notice} role="status">
          {updateMessage}
        </p>
      )}

      {disputesError && (
        <p className={styles.error} role="alert">
          {disputesError}
        </p>
      )}

      <div className={styles.toolbar}>
        <input
          className={styles.searchInput}
          type="search"
          placeholder="Search transaction or reason..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          className={styles.filterSelect}
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          aria-label="Filter disputes by status"
        >
          <option value="all">All statuses</option>
          <option value="pending">Pending</option>
          <option value="under_review">Under review</option>
          <option value="resolved">Resolved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {disputesLoading ? (
        <div className={styles.emptyState}>Loading disputes...</div>
      ) : filteredDisputes.length === 0 ? (
        <div className={styles.emptyState}>
          <div className={styles.emptyStateIcon}>▤</div>
          <strong>No disputes found</strong>
          <p>Try changing your search or status filter.</p>
        </div>
      ) : (
        <div className={styles.tableScroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Transaction</th>
                {isAdmin && <th>User ID</th>}
                <th>Amount</th>
                <th>Reason</th>
                <th>Description</th>
                <th>Status</th>
                {isAdmin && <th>Update status</th>}
              </tr>
            </thead>

            <tbody>
              {filteredDisputes.map((dispute) => (
                <tr key={dispute._id}>
                  <td>
                    <strong className={styles.transactionId}>
                      {dispute.transactionId}
                    </strong>
                    <span className={styles.cellSubtitle}>
                      {dispute._id.slice(-6)}
                    </span>
                  </td>

                  {isAdmin && (
                    <td className={styles.userIdCell}>
                      {dispute.user || '—'}
                    </td>
                  )}

                  <td className={styles.amountCell}>
                    ₹{Number(dispute.amount).toLocaleString('en-IN')}
                  </td>

                  <td>{(dispute.reason || '—').replaceAll('_', ' ')}</td>

                  <td className={styles.descriptionCell}>
                    {dispute.description || 'Not provided'}
                  </td>

                  <td>
                    <span
                      className={`${styles.statusBadge} ${
                        styles[`status_${dispute.status}`] || ''
                      }`}
                    >
                      {(dispute.status || 'unknown').replaceAll('_', ' ')}
                    </span>
                  </td>

                  {isAdmin && (
                    <td>
                      <select
                        className={styles.statusSelect}
                        value={dispute.status}
                        disabled={updatingId === dispute._id}
                        onChange={(event) =>
                          handleStatusChange(
                            dispute._id,
                            event.target.value
                          )
                        }
                        aria-label={`Update status for ${dispute.transactionId}`}
                      >
                        <option value="pending">Pending</option>
                        <option value="under_review">Under review</option>
                        <option value="resolved">Resolved</option>
                        <option value="rejected">Rejected</option>
                      </select>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

export default DisputesTable
