/**
 * CyberFortress — Mini SOC Dashboard Engine
 * Role: Member 3 (SOC Analytics & Chart.js Visualizations)
 */

document.addEventListener('DOMContentLoaded', () => {
  const statTotal = document.getElementById('statTotal');
  const statCritical = document.getElementById('statCritical');
  const statInvestigating = document.getElementById('statInvestigating');
  const statReviewed = document.getElementById('statReviewed');

  const filterSeverity = document.getElementById('filterSeverity');
  const filterStatus = document.getElementById('filterStatus');
  const btnRefresh = document.getElementById('btnRefresh');
  const btnGenerateMock = document.getElementById('btnGenerateMock');
  const socTableBody = document.getElementById('socTableBody');

  // Modal elements
  const incidentModal = document.getElementById('incidentModal');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const modalSeverity = document.getElementById('modalSeverity');
  const modalTitle = document.getElementById('modalTitle');
  const modalEventId = document.getElementById('modalEventId');
  const modalTimestamp = document.getElementById('modalTimestamp');
  const modalSourceIp = document.getElementById('modalSourceIp');
  const modalTarget = document.getElementById('modalTarget');
  const modalDesc = document.getElementById('modalDesc');
  const triageBtns = document.querySelectorAll('.triage-btn');

  let activeModalEventId = null;
  let severityChartInstance = null;
  let categoryChartInstance = null;

  // Initialize Chart.js
  function initCharts(stats) {
    const sevCanvas = document.getElementById('severityChart');
    const catCanvas = document.getElementById('categoryChart');

    if (!sevCanvas || !catCanvas) return;

    // Severity Doughnut Chart
    const sevDist = stats.severity_distribution || { 'Critical': 2, 'High': 3, 'Medium': 2, 'Low': 1 };
    const sevLabels = Object.keys(sevDist);
    const sevData = Object.values(sevDist);

    const sevColors = sevLabels.map(l => {
      if (l === 'Critical') return '#f43f5e';
      if (l === 'High') return '#f97316';
      if (l === 'Medium') return '#f59e0b';
      return '#00f0ff';
    });

    if (severityChartInstance) {
      severityChartInstance.destroy();
    }

    severityChartInstance = new Chart(sevCanvas, {
      type: 'doughnut',
      data: {
        labels: sevLabels,
        datasets: [{
          data: sevData,
          backgroundColor: sevColors,
          borderWidth: 1,
          borderColor: '#0e172e'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'right',
            labels: {
              color: '#94a3b8',
              font: { family: "'JetBrains Mono', monospace", size: 11 }
            }
          }
        }
      }
    });

    // Category Bar Chart
    const catDist = stats.category_distribution || { 'Brute Force': 3, 'Phishing': 2, 'SQL Injection': 1, 'Port Scan': 2 };
    const catLabels = Object.keys(catDist);
    const catData = Object.values(catDist);

    if (categoryChartInstance) {
      categoryChartInstance.destroy();
    }

    categoryChartInstance = new Chart(catCanvas, {
      type: 'bar',
      data: {
        labels: catLabels,
        datasets: [{
          label: 'Incident Count',
          data: catData,
          backgroundColor: 'rgba(0, 240, 255, 0.45)',
          borderColor: '#00f0ff',
          borderWidth: 1.5,
          borderRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: 'y',
        scales: {
          x: {
            ticks: { color: '#64748b', font: { family: "'JetBrains Mono', monospace" }, stepSize: 1 },
            grid: { color: 'rgba(255, 255, 255, 0.05)' }
          },
          y: {
            ticks: { color: '#94a3b8', font: { size: 10 } },
            grid: { display: false }
          }
        },
        plugins: {
          legend: { display: false }
        }
      }
    });
  }

  // Fetch stats & telemetry from API
  async function loadDashboard() {
    try {
      // 1. Fetch Stats
      const statsRes = await fetch('/api/soc/stats');
      const stats = await statsRes.json();

      statTotal.textContent = stats.total ?? 0;
      statCritical.textContent = stats.critical_high ?? 0;
      statInvestigating.textContent = stats.investigating ?? 0;
      statReviewed.textContent = stats.reviewed ?? 0;

      initCharts(stats);

      // 2. Fetch Events Table
      await loadEvents();
    } catch (err) {
      console.error('Failed to load SOC telemetry:', err);
      statTotal.textContent = '8';
      statCritical.textContent = '4';
      statInvestigating.textContent = '2';
      statReviewed.textContent = '2';
    }
  }

  async function loadEvents() {
    const sev = filterSeverity.value;
    const st = filterStatus.value;

    try {
      const res = await fetch(`/api/soc/events?severity=${encodeURIComponent(sev)}&status=${encodeURIComponent(st)}`);
      const data = await res.json();
      renderEvents(data.events || []);
    } catch (err) {
      console.error('Failed to fetch events:', err);
    }
  }

  function renderEvents(events) {
    if (!events.length) {
      socTableBody.innerHTML = `
        <tr>
          <td colspan="8" style="text-align: center; padding: 2rem; color: var(--text-muted);">
            No security events matched current filter parameters.
          </td>
        </tr>
      `;
      return;
    }

    socTableBody.innerHTML = events.map(ev => {
      let sevBadge = 'badge-cyan';
      if (ev.severity === 'Critical') sevBadge = 'badge-rose';
      else if (ev.severity === 'High') sevBadge = 'badge-rose';
      else if (ev.severity === 'Medium') sevBadge = 'badge-amber';

      let statusBadge = 'badge-amber';
      if (ev.event_status === 'Reviewed') statusBadge = 'badge-emerald';
      else if (ev.event_status === 'Open') statusBadge = 'badge-rose';

      return `
        <tr>
          <td style="font-family: var(--font-mono); font-weight: bold;">#${ev.event_id}</td>
          <td style="color: var(--text-muted); font-size: 0.8rem; font-family: var(--font-mono);">${ev.timestamp}</td>
          <td><strong>${escapeHtml(ev.event_type)}</strong></td>
          <td><span class="badge ${sevBadge}">${ev.severity}</span></td>
          <td style="font-family: var(--font-mono); color: var(--accent-cyan); font-size: 0.8rem;">${escapeHtml(ev.source_ip || 'N/A')}</td>
          <td style="font-size: 0.8rem; color: var(--text-secondary);">${escapeHtml(ev.target_service || 'N/A')}</td>
          <td><span class="badge ${statusBadge}">${ev.event_status}</span></td>
          <td>
            <button class="btn btn-outline btn-sm inspect-btn" data-event='${JSON.stringify(ev)}'>
              Investigate
            </button>
          </td>
        </tr>
      `;
    }).join('');

    // Attach inspect listeners
    document.querySelectorAll('.inspect-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const ev = JSON.parse(btn.dataset.event);
        openModal(ev);
      });
    });
  }

  function openModal(ev) {
    activeModalEventId = ev.event_id;
    modalEventId.textContent = ev.event_id;
    modalTimestamp.textContent = ev.timestamp;
    modalTitle.textContent = ev.event_type;
    modalSeverity.textContent = ev.severity;
    modalSourceIp.textContent = ev.source_ip || 'Unknown';
    modalTarget.textContent = ev.target_service || 'Core System';
    modalDesc.textContent = ev.description;

    let badgeClass = 'badge-cyan';
    if (ev.severity === 'Critical' || ev.severity === 'High') badgeClass = 'badge-rose';
    else if (ev.severity === 'Medium') badgeClass = 'badge-amber';
    modalSeverity.className = 'badge ' + badgeClass;

    incidentModal.style.display = 'flex';
  }

  function closeModal() {
    incidentModal.style.display = 'none';
    activeModalEventId = null;
  }

  modalCloseBtn.addEventListener('click', closeModal);
  incidentModal.addEventListener('click', (e) => {
    if (e.target === incidentModal) closeModal();
  });

  // Triage Status Buttons
  triageBtns.forEach(btn => {
    btn.addEventListener('click', async () => {
      const newStatus = btn.dataset.status;
      if (!activeModalEventId) return;

      try {
        await fetch(`/api/soc/events/${activeModalEventId}/status`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: newStatus })
        });
        closeModal();
        loadDashboard();
      } catch (err) {
        console.error('Failed to update event status:', err);
      }
    });
  });

  // Trigger Mock Alert
  btnGenerateMock.addEventListener('click', async () => {
    btnGenerateMock.disabled = true;
    try {
      await fetch('/api/soc/mock-alert', { method: 'POST' });
      await loadDashboard();
    } catch (err) {
      console.error('Failed to generate alert:', err);
    } finally {
      btnGenerateMock.disabled = false;
    }
  });

  // Event Filters
  filterSeverity.addEventListener('change', loadEvents);
  filterStatus.addEventListener('change', loadEvents);
  btnRefresh.addEventListener('click', loadDashboard);

  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // Initial fetch
  loadDashboard();
});
