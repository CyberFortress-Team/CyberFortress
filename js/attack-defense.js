/**
 * CyberFortress — Attack & Defense Simulator Engine
 * Role: Member 2 (Backend Logic) & Member 1 (Interactive UI)
 */

document.addEventListener('DOMContentLoaded', () => {
  const scenarioBtns = document.querySelectorAll('.scenario-btn');
  const scenarioHeading = document.getElementById('scenarioHeading');
  const scenarioDifficulty = document.getElementById('scenarioDifficulty');
  const scenarioDesc = document.getElementById('scenarioDesc');
  
  const defRateLimit = document.getElementById('defRateLimit');
  const defMfa = document.getElementById('defMfa');
  const defFirewall = document.getElementById('defFirewall');
  const defEmailFilter = document.getElementById('defEmailFilter');
  
  const runSimBtn = document.getElementById('runSimBtn');
  const resetSimBtn = document.getElementById('resetSimBtn');
  
  const kc1 = document.getElementById('kc1');
  const kc2 = document.getElementById('kc2');
  const kc3 = document.getElementById('kc3');
  const kc4 = document.getElementById('kc4');
  const kcSteps = [kc1, kc2, kc3, kc4];
  
  const simConsole = document.getElementById('simConsole');
  const simStatusBadge = document.getElementById('simStatusBadge');
  const outcomeBox = document.getElementById('outcomeBox');
  const outcomeTitle = document.getElementById('outcomeTitle');
  const outcomeMessage = document.getElementById('outcomeMessage');
  const outcomeIcon = document.getElementById('outcomeIcon');

  let currentScenario = 'brute_force';

  const scenarioMetadata = {
    brute_force: {
      title: 'Scenario: Weak Password Attack',
      severity: 'Severity: High',
      badgeClass: 'badge-rose',
      desc: 'An adversary discovers an exposed SSH service and launches an automated dictionary attack with Hydra, attempting 20,000 common passwords per minute.'
    },
    phishing: {
      title: 'Scenario: Phishing Infiltration',
      severity: 'Severity: High',
      badgeClass: 'badge-rose',
      desc: 'An employee receives an urgent email claiming an unpaid invoice with a spoofed header, designed to harvest internal credentials.'
    },
    unauthorized_login: {
      title: 'Scenario: Stolen Credential Login',
      severity: 'Severity: Medium',
      badgeClass: 'badge-amber',
      desc: 'An attacker uses a compromised corporate password found in a dark web dump to log in to the administrative portal.'
    },
    port_scan: {
      title: 'Scenario: Network Port Reconnaissance',
      severity: 'Severity: Low',
      badgeClass: 'badge-cyan',
      desc: 'Adversary executes stealth TCP SYN scanning across all ports to map active services, firewall filters, and exposed databases.'
    }
  };

  // Scenario button toggles
  scenarioBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      scenarioBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentScenario = btn.dataset.scenario;
      
      const meta = scenarioMetadata[currentScenario];
      scenarioHeading.textContent = meta.title;
      scenarioDifficulty.textContent = meta.severity;
      scenarioDifficulty.className = 'badge ' + meta.badgeClass;
      scenarioDesc.textContent = meta.desc;

      resetSimulation();
    });
  });

  // Toggle defense cards active styling on click
  document.querySelectorAll('.defense-toggle-card').forEach(card => {
    const chk = card.querySelector('.switch-checkbox');
    card.addEventListener('click', (e) => {
      if (e.target !== chk) {
        chk.checked = !chk.checked;
      }
      if (chk.checked) {
        card.classList.add('active');
      } else {
        card.classList.remove('active');
      }
    });
  });

  function resetSimulation() {
    kcSteps.forEach((step, idx) => {
      step.className = 'killchain-step';
      step.textContent = idx + 1;
    });
    simStatusBadge.className = 'badge badge-cyan';
    simStatusBadge.textContent = 'AWAITING TRIGGER';
    outcomeBox.style.display = 'none';
    simConsole.innerHTML = `
      <div class="console-line system">
        <span class="ts">[00:00:00]</span>
        <span>[CYBERFORTRESS SIM ENGINE] Ready. Configured scenario: ${currentScenario}.</span>
      </div>
    `;
  }

  resetSimBtn.addEventListener('click', resetSimulation);

  runSimBtn.addEventListener('click', async () => {
    runSimBtn.disabled = true;
    runSimBtn.innerHTML = `<span>Simulating...</span>`;

    // Gather active defenses
    const defenses = [];
    if (defRateLimit.checked) defenses.push('rate_limit');
    if (defMfa.checked) defenses.push('mfa');
    if (defFirewall.checked) defenses.push('firewall');
    if (defEmailFilter.checked) defenses.push('email_filter');

    simStatusBadge.className = 'badge badge-amber';
    simStatusBadge.textContent = 'SIMULATION RUNNING';

    try {
      const scenarioMap = {
        brute_force: 'weak_password',
        phishing: 'phishing_incident',
        unauthorized_login: 'unauthorized_login',
        port_scan: 'network_intrusion'
      };
      const defenseMap = {
        weak_password: defenses.includes('rate_limit') ? 'account_lockout' : (defenses.includes('mfa') ? 'mfa' : 'none'),
        phishing_incident: defenses.includes('email_filter') ? 'email_filtering' : (defenses.includes('mfa') ? 'mfa' : 'none'),
        unauthorized_login: defenses.includes('firewall') ? 'ip_blocking' : (defenses.includes('mfa') ? 'adaptive_mfa' : 'none'),
        network_intrusion: defenses.includes('firewall') ? 'firewall_rules' : (defenses.includes('rate_limit') ? 'ips_ids' : 'none')
      };

      const scenarioId = scenarioMap[currentScenario] || 'weak_password';
      const defenseId = defenseMap[scenarioId] || 'none';

      const response = await fetch('/api/simulation/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenario_id: scenarioId,
          defense_id: defenseId
        })
      });

      if (!response.ok) {
        throw new Error(`Simulation API returned ${response.status}`);
      }

      const apiData = await response.json();
      const logs = [];
      (apiData.stages || []).forEach(stage => {
        if (stage.attacker_action) logs.push(`[ATTACKER] ${stage.attacker_action}`);
        if (stage.defender_status) logs.push(`[DEFENDER] ${stage.defender_status}`);
      });

      animateSimulation({
        logs,
        blocked: Boolean(apiData.is_mitigated),
        blocked_step: apiData.is_mitigated ? 3 : 4,
        explanation: apiData.explanation || 'Simulation completed.'
      });
    } catch (err) {
      console.error('Simulation error:', err);
      // Fallback client simulation if server offline
      fallbackClientSimulation(defenses);
    } finally {
      runSimBtn.disabled = false;
      runSimBtn.innerHTML = `
        <span>Run Simulation</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
      `;
    }
  });

  function animateSimulation(data) {
    simConsole.innerHTML = '';
    const logs = data.logs;

    let delay = 0;
    logs.forEach((logText, i) => {
      setTimeout(() => {
        const line = document.createElement('div');
        let type = 'system';
        if (logText.includes('[ATTACKER]')) type = 'attacker';
        else if (logText.includes('[DEFENDER]')) type = 'defender';
        
        line.className = `console-line ${type}`;
        line.innerHTML = `<span>${logText}</span>`;
        simConsole.appendChild(line);
        simConsole.scrollTop = simConsole.scrollHeight;

        // Progress killchain steps
        const stepNum = Math.min(i + 1, 4);
        if (stepNum <= 4) {
          kcSteps[stepNum - 1].classList.add('active');
        }
      }, delay);
      delay += 400;
    });

    setTimeout(() => {
      // Finalize Kill-Chain graphics
      kcSteps.forEach(s => s.classList.remove('active'));

      if (data.blocked) {
        simStatusBadge.className = 'badge badge-emerald';
        simStatusBadge.textContent = 'THREAT NEUTRALIZED';
        
        const stopIdx = data.blocked_step - 1;
        for (let i = 0; i < stopIdx; i++) {
          kcSteps[i].classList.add('active');
        }
        kcSteps[stopIdx].classList.add('blocked');
        kcSteps[stopIdx].innerHTML = '&#10003;';

        outcomeBox.style.display = 'block';
        outcomeBox.style.borderColor = 'rgba(16, 185, 129, 0.4)';
        outcomeTitle.textContent = 'Attack Mitigated by Defensive Control';
        outcomeTitle.style.color = 'var(--accent-emerald)';
        outcomeIcon.innerHTML = `<span style="font-size: 1.5rem; color: var(--accent-emerald);">&#10003;</span>`;
        outcomeMessage.textContent = data.explanation;
      } else {
        simStatusBadge.className = 'badge badge-rose';
        simStatusBadge.textContent = 'SYSTEM BREACHED';

        kcSteps.forEach(s => {
          s.classList.add('breached');
          s.innerHTML = '&#10007;';
        });

        outcomeBox.style.display = 'block';
        outcomeBox.style.borderColor = 'rgba(244, 63, 94, 0.4)';
        outcomeTitle.textContent = 'Security Breach: Defensive Gap Identified';
        outcomeTitle.style.color = 'var(--accent-rose)';
        outcomeIcon.innerHTML = `<span style="font-size: 1.5rem; color: var(--accent-rose);">&#10007;</span>`;
        outcomeMessage.textContent = data.explanation;
      }
    }, delay + 200);
  }

  function fallbackClientSimulation(defenses) {
    const isBlocked = defenses.length > 0;
    animateSimulation({
      logs: [
        `[ATTACKER] Launching ${currentScenario} payload.`,
        isBlocked ? `[DEFENDER] Security control intercepted packet.` : `[ATTACKER] Exploitation successful. Target system compromised.`
      ],
      blocked: isBlocked,
      blocked_step: isBlocked ? 2 : 4,
      explanation: isBlocked ? 'Defensive controls successfully mitigated threat.' : 'Missing controls resulted in intrusion.'
    });
  }
});
