import React from "react";

export const Timeline = ({ timelineData = [], currentStatus = "Submitted" }) => {
  // Ordered statuses to show progress
  const standardStatuses = [
    "Submitted",
    "Documents Under Review",
    "Asset Verification",
    "Under Review",
    "Approved", // Or Rejected
  ];

  // If the status is Rejected, replace the last step with Rejected
  const displayStatuses = [...standardStatuses];
  if (currentStatus === "Rejected") {
    displayStatuses[4] = "Rejected";
  }

  // Find index of current status to highlight progress
  const getCurrentStepIndex = () => {
    const idx = displayStatuses.indexOf(currentStatus);
    if (idx !== -1) return idx;
    // Fallbacks
    if (currentStatus === "Rejected") return 4;
    return 0;
  };

  const currentIdx = getCurrentStepIndex();

  const formatDateTime = (dateStr) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="card" style={{ marginTop: "2rem" }}>
      <h3 className="card-title">Application Processing Progress</h3>
      
      {/* Visual Step Wizard (Indicator) */}
      <div className="wizard-steps" style={{ marginBottom: "3rem" }}>
        {displayStatuses.map((statusName, idx) => {
          let stepClass = "";
          if (idx < currentIdx) {
            stepClass = "completed";
          } else if (idx === currentIdx) {
            stepClass = "active";
          }

          return (
            <div className={`wizard-step ${stepClass}`} key={statusName}>
              <div className="step-num">
                {idx < currentIdx ? (
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                ) : (
                  idx + 1
                )}
              </div>
              <span className="step-label">{statusName}</span>
            </div>
          );
        })}
      </div>

      <h4 style={{ margin: "2rem 0 1rem 0", color: "var(--primary-color)", fontFamily: "var(--font-heading)" }}>
        Detailed Activity Audit Trail
      </h4>

      {timelineData.length === 0 ? (
        <p style={{ color: "var(--text-muted)", fontSize: "0.95rem" }}>No audit log entries recorded yet.</p>
      ) : (
        <div className="timeline">
          {timelineData.map((item, idx) => {
            let timelineClass = "";
            if (item.status === "Approved") timelineClass = "success";
            else if (item.status === "Rejected") timelineClass = "danger";
            else if (idx === 0) timelineClass = "active";

            return (
              <div className={`timeline-item ${timelineClass}`} key={item.id || idx}>
                <div className="timeline-dot"></div>
                <div className="timeline-content">
                  <div className="timeline-header">
                    <span className="timeline-status status-badge" style={{
                      backgroundColor: item.status === "Approved" ? "var(--success-bg)" :
                                       item.status === "Rejected" ? "var(--danger-bg)" : "var(--info-bg)",
                      color: item.status === "Approved" ? "var(--success)" :
                             item.status === "Rejected" ? "var(--danger)" : "var(--info)",
                      padding: "0.2rem 0.6rem",
                      fontSize: "0.75rem"
                    }}>
                      {item.status}
                    </span>
                    <span className="timeline-date">{formatDateTime(item.created_at)}</span>
                  </div>
                  <p className="timeline-desc">{item.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
