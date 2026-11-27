/**
 * CyberFortress — CTF Challenges Engine & Caesar Cipher Workbench
 * Role: Member 3 (CTF & Validation Developer)
 */

document.addEventListener('DOMContentLoaded', () => {
  const challengesContainer = document.getElementById('challengesContainer');
  const userScoreEl = document.getElementById('userScore');
  const solvedCountEl = document.getElementById('solvedCount');

  // Interactive Caesar Tool Elements
  const cipherInput = document.getElementById('cipherInput');
  const shiftRange = document.getElementById('shiftRange');
  const shiftValue = document.getElementById('shiftValue');
  const cipherOutput = document.getElementById('cipherOutput');
  const btnCaesarDecode = document.getElementById('btnCaesarDecode');

  async function loadChallenges() {
    try {
      const res = await fetch('/api/ctf/challenges');
      const data = await res.json();
      renderChallenges(data.challenges || []);
      updateScoreboard(data.total_score || 0, data.solved_count || 0, data.challenges ? data.challenges.length : 4);
    } catch (err) {
      console.error('Failed to load challenges:', err);
    }
  }

  function updateScoreboard(score, solved, total) {
    userScoreEl.textContent = `${score} / 700`;
    solvedCountEl.textContent = `${solved} of ${total} Solved`;
  }

  function renderChallenges(challenges) {
    challengesContainer.innerHTML = challenges.map(ch => {
      let diffBadge = 'badge-cyan';
      if (ch.difficulty === 'Medium') diffBadge = 'badge-amber';
      if (ch.difficulty === 'Hard') diffBadge = 'badge-rose';

      const isSolved = ch.is_solved;

      return `
        <div class="challenge-card hud-frame ${isSolved ? 'solved' : ''}" id="challenge-${ch.challenge_id}">
          <span class="solved-badge-corner">&#10003; SOLVED (+${ch.points})</span>
          
          <div>
            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 0.75rem;">
              <span class="badge ${diffBadge}">${ch.difficulty} // ${ch.points} PTS</span>
              <span style="font-size: 0.75rem; color: var(--text-muted); font-family: var(--font-mono);">${ch.category}</span>
            </div>

            <h3 style="font-size: 1.15rem; margin-bottom: 0.75rem; color: var(--text-primary);">
              #${ch.challenge_id} — ${escapeHtml(ch.challenge_title)}
            </h3>

            <p style="font-size: 0.85rem; color: var(--text-secondary); line-height: 1.6; margin-bottom: 1rem; white-space: pre-wrap;">
              ${escapeHtml(ch.description)}
            </p>

            <!-- Hint Accordion -->
            <div style="margin-bottom: 1.25rem;">
              <button class="btn btn-secondary btn-sm hint-toggle-btn" data-hint-id="hint-${ch.challenge_id}" style="font-size: 0.75rem;">
                &#128161; Request Hint
              </button>
              <div id="hint-${ch.challenge_id}" style="display: none; margin-top: 0.5rem; padding: 0.75rem; background: rgba(245, 158, 11, 0.08); border-left: 3px solid var(--accent-amber); font-size: 0.8rem; color: #fde68a;">
                ${escapeHtml(ch.hint)}
              </div>
            </div>
          </div>

          <!-- Flag Submission Form -->
          <div style="border-top: 1px solid var(--border-subtle); padding-top: 1rem;">
            ${isSolved ? `
              <div style="padding: 0.75rem; background: rgba(16, 185, 129, 0.1); border-radius: var(--radius-sm); border: 1px solid var(--accent-emerald); color: var(--accent-neon-green); font-size: 0.85rem;">
                &#10003; Challenge Completed! Points added to SQLite profile.
              </div>
            ` : `
              <form class="flag-form" data-id="${ch.challenge_id}">
                <div style="display: flex; gap: 0.5rem;">
                  <input type="text" class="form-input flag-input" placeholder="CYBER{...}" required style="flex: 1; font-family: var(--font-mono); font-size: 0.85rem;">
                  <button type="submit" class="btn btn-primary btn-sm">Submit</button>
                </div>
                <div class="feedback-msg" style="margin-top: 0.5rem; font-size: 0.8rem; display: none;"></div>
              </form>
            `}
          </div>

        </div>
      `;
    }).join('');

    // Attach Hint toggle listeners
    document.querySelectorAll('.hint-toggle-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const hintEl = document.getElementById(btn.dataset.hintId);
        if (hintEl.style.display === 'none') {
          hintEl.style.display = 'block';
          btn.textContent = 'Hide Hint';
        } else {
          hintEl.style.display = 'none';
          btn.innerHTML = '&#128161; Request Hint';
        }
      });
    });

    // Attach Flag Submission listeners
    document.querySelectorAll('.flag-form').forEach(form => {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const chId = form.dataset.id;
        const input = form.querySelector('.flag-input');
        const feedback = form.querySelector('.feedback-msg');
        const flagVal = input.value.trim();

        feedback.style.display = 'block';
        feedback.innerHTML = '<span style="color: var(--accent-cyan);">Validating flag with server...</span>';

        try {
          const res = await fetch('/api/ctf/submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              challenge_id: parseInt(chId, 10),
              flag: flagVal,
              user_name: 'Student'
            })
          });

          const result = await res.json();
          if (result.success) {
            feedback.innerHTML = `<span style="color: var(--accent-neon-green);">&#10003; ${result.message}</span>`;
            setTimeout(() => {
              loadChallenges();
            }, 1000);
          } else {
            feedback.innerHTML = `<span style="color: var(--accent-rose);">&#10007; ${result.message}</span>`;
          }
        } catch (err) {
          console.error('Submission error:', err);
          feedback.innerHTML = '<span style="color: var(--accent-rose);">&#10007; Server connection error.</span>';
        }
      });
    });
  }

  // Caesar Cipher Decoder Logic
  function decodeCaesar(str, shift) {
    return str.split('').map(char => {
      const code = char.charCodeAt(0);
      // Uppercase letters
      if (code >= 65 && code <= 90) {
        return String.fromCharCode(((code - 65 - shift + 26) % 26) + 65);
      }
      // Lowercase letters
      if (code >= 97 && code <= 122) {
        return String.fromCharCode(((code - 97 - shift + 26) % 26) + 97);
      }
      return char;
    }).join('');
  }

  function updateCaesarOutput() {
    const text = cipherInput.value;
    const shift = parseInt(shiftRange.value, 10);
    shiftValue.textContent = shift;
    cipherOutput.textContent = decodeCaesar(text, shift);
  }

  if (shiftRange && cipherInput) {
    shiftRange.addEventListener('input', updateCaesarOutput);
    cipherInput.addEventListener('input', updateCaesarOutput);
    btnCaesarDecode.addEventListener('click', updateCaesarOutput);
    updateCaesarOutput();
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // Initial load
  loadChallenges();
});
