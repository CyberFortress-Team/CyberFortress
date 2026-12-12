import { CtfStageData, CtfChallengeData } from '../types/ctf';

// Helper to build a Base64 string at runtime/module load so every crypto payload is 100% exact
const toB64 = (s: string): string => btoa(s);

const toHex = (s: string): string =>
  Array.from(s)
    .map((c) => c.charCodeAt(0).toString(16).padStart(2, '0'))
    .join('');

const toBin = (s: string): string =>
  Array.from(s)
    .map((c) => c.charCodeAt(0).toString(2).padStart(8, '0'))
    .join(' ');

const caesarShift = (s: string, shift: number): string =>
  s.replace(/[a-zA-Z]/g, (ch) => {
    const base = ch <= 'Z' ? 65 : 97;
    return String.fromCharCode(((ch.charCodeAt(0) - base + shift + 26) % 26) + base);
  });

const xorHex = (s: string, key: string): string =>
  Array.from(s)
    .map((c, i) => (c.charCodeAt(0) ^ key.charCodeAt(i % key.length)).toString(16).padStart(2, '0'))
    .join('');

// ============================================================================
// STAGE 1: RECONNAISSANCE & OSINT (10 Challenges)
// ============================================================================
const stage1Challenges: CtfChallengeData[] = [
  {
    id: 's1-c1',
    stageId: 1,
    indexInStage: 1,
    title: 'Robots.txt Recon',
    category: 'OSINT & Recon',
    difficulty: 'Beginner',
    points: 100,
    durationSeconds: 600,
    visualizer: 'server',
    briefing:
      'Every web recon begins with public metadata. Inspect the target portal at target-recon.cyberfortress.local and check /robots.txt for disallowed internal directories.',
    artifactName: 'target_scope.txt',
    artifactContent: 'Target Host: http://target-recon.cyberfortress.local\nScope: Public endpoints & crawler directives',
    hints: [
      'Search engines read /robots.txt to know which paths not to index.',
      'In the Target Browser, navigate to /robots.txt or inspect the endpoint list.',
      'Visit the disallowed /internal-audit-vault path listed in robots.txt.'
    ],
    correctFlag: 'CYBER{r0b0ts_txt_d1scl0sur3}',
    explanation: 'robots.txt often unintentionally advertises sensitive administrative or staging paths to attackers.',
    lab: {
      type: 'browser',
      initialUrl: 'http://target-recon.cyberfortress.local/',
      appTitle: 'CyberFortress Corporate Portal',
      interactionMode: 'inspector',
      htmlSource: '<html><body><h1>Welcome to CyberFortress Corp</h1><!-- Check /robots.txt --></body></html>',
      requestHeaders: { Host: 'target-recon.cyberfortress.local', 'User-Agent': 'Mozilla/5.0' },
      responseHeaders: { Server: 'nginx/1.24.0', 'X-Powered-By': 'Sentinel-Web' },
      cookies: [{ name: 'session_id', value: 'guest_9912' }],
      endpoints: [
        {
          path: '/robots.txt',
          method: 'GET',
          status: 200,
          title: 'robots.txt',
          bodyHtml: '<pre>User-agent: *\nDisallow: /admin-backup\nDisallow: /internal-audit-vault</pre>',
          responseHeaders: { 'Content-Type': 'text/plain' }
        },
        {
          path: '/internal-audit-vault',
          method: 'GET',
          status: 200,
          title: 'Internal Audit Vault',
          bodyHtml: '<div class="p-4 bg-emerald-950/50 border border-emerald-500/40 rounded"><h3>Internal Audit Vault</h3><p>Audit Token: <code>CYBER{r0b0ts_txt_d1scl0sur3}</code></p></div>',
          responseHeaders: { 'Content-Type': 'text/html' }
        }
      ]
    }
  },
  {
    id: 's1-c2',
    stageId: 1,
    indexInStage: 2,
    title: 'DNS TXT Record Leak',
    category: 'OSINT & Recon',
    difficulty: 'Beginner',
    points: 100,
    durationSeconds: 600,
    visualizer: 'server',
    briefing:
      'Threat intelligence flagged a misconfigured DNS TXT record on sentinel-ops.local. Query the DNS records using the terminal to uncover an accidentally published verification secret.',
    artifactName: 'dns_scope.txt',
    artifactContent: 'Domain: sentinel-ops.local\nRecord Types: A, MX, TXT',
    hints: [
      'Use DNS lookup utilities in the Linux terminal.',
      'Run `dig sentinel-ops.local TXT` or `dig TXT sentinel-ops.local`.',
      'Look closely at the cyberfortress-verify TXT record value.'
    ],
    correctFlag: 'CYBER{dns_txt_r3c0rd_l34k}',
    explanation: 'DNS TXT records are publicly queryable and frequently expose internal tokens or infrastructure details.',
    lab: {
      type: 'terminal',
      hostname: 'recon-box',
      username: 'analyst',
      workingDir: '/home/analyst',
      files: {
        'targets.txt': 'sentinel-ops.local\ninternal-gw.sentinel-ops.local'
      },
      commandOutputs: {
        dig: `; <<>> DiG 9.18.1 <<>> sentinel-ops.local TXT\n;; ANSWER SECTION:\nsentinel-ops.local. 300 IN TXT "v=spf1 include:_spf.sentinel-ops.local ~all"\nsentinel-ops.local. 300 IN TXT "cyberfortress-verify=CYBER{dns_txt_r3c0rd_l34k}"`
      }
    }
  },
  {
    id: 's1-c3',
    stageId: 1,
    indexInStage: 3,
    title: 'WHOIS Contact Pivot',
    category: 'OSINT & Recon',
    difficulty: 'Beginner',
    points: 100,
    durationSeconds: 600,
    visualizer: 'cube',
    briefing:
      'An adversary registered a lookalike domain `cyberfortress-login.io`. Run a WHOIS lookup in the terminal to extract the registrant note.',
    artifactName: 'suspect_domain.txt',
    artifactContent: 'Suspect Domain: cyberfortress-login.io',
    hints: [
      'Use the `whois` command in the terminal.',
      'Run `whois cyberfortress-login.io`.',
      'Check the Registrant Organization / Admin Note field.'
    ],
    correctFlag: 'CYBER{wh01s_0s1nt_p1v0t}',
    explanation: 'WHOIS records reveal registration timelines, registrars, and sometimes unredacted registrant metadata.',
    lab: {
      type: 'terminal',
      hostname: 'recon-box',
      username: 'analyst',
      workingDir: '/home/analyst',
      files: { 'domain.txt': 'cyberfortress-login.io' },
      commandOutputs: {
        whois: `Domain Name: CYBERFORTRESS-LOGIN.IO\nRegistrar: ShadowReg Ltd.\nCreation Date: 2026-10-12T04:11:00Z\nRegistrant Org: RedTeam Ops\nAdmin Note: CYBER{wh01s_0s1nt_p1v0t}`
      }
    }
  },
  {
    id: 's1-c4',
    stageId: 1,
    indexInStage: 4,
    title: 'Git Config Exposure',
    category: 'OSINT & Recon',
    difficulty: 'Beginner',
    points: 120,
    durationSeconds: 600,
    visualizer: 'server',
    briefing:
      'A developer deployed a static site without stripping the `.git` directory. Inspect the target web server endpoints to retrieve the leaked deployment token.',
    artifactName: 'web_target.txt',
    artifactContent: 'URL: http://dev-portal.cyberfortress.local',
    hints: [
      'Check if /.git/config is accessible on the web server.',
      'Switch to the /.git/config endpoint in the Target Browser.',
      'Read the remote origin URL or comment inside the git config.'
    ],
    correctFlag: 'CYBER{g1t_c0nf1g_3xp0s3d}',
    explanation: 'Exposing .git/ allows attackers to reconstruct source code and read embedded repository credentials.',
    lab: {
      type: 'browser',
      initialUrl: 'http://dev-portal.cyberfortress.local/',
      appTitle: 'Dev Portal v1.2',
      interactionMode: 'inspector',
      htmlSource: '<html><body><h1>Dev Portal</h1><p>Status: Staging</p></body></html>',
      requestHeaders: { Host: 'dev-portal.cyberfortress.local' },
      responseHeaders: { Server: 'Apache/2.4.57' },
      cookies: [],
      endpoints: [
        {
          path: '/.git/config',
          method: 'GET',
          status: 200,
          title: '.git/config',
          bodyHtml: '<pre>[core]\n\trepositoryformatversion = 0\n[remote "origin"]\n\turl = https://git.cyberfortress.local/ops/portal.git\n\t# deploy_key = CYBER{g1t_c0nf1g_3xp0s3d}</pre>',
          responseHeaders: { 'Content-Type': 'text/plain' }
        }
      ]
    }
  },
  {
    id: 's1-c5',
    stageId: 1,
    indexInStage: 5,
    title: 'Subdomain Enumeration Log',
    category: 'OSINT & Recon',
    difficulty: 'Beginner',
    points: 120,
    durationSeconds: 600,
    visualizer: 'cube',
    briefing:
      'Our passive recon scanner dumped discovered subdomains into `subdomains.log`. Search the file for any staging or secret API host containing a flag.',
    artifactName: 'subdomains.log',
    artifactContent: 'Passive DNS dump stored in /home/analyst/subdomains.log',
    hints: [
      'List files with `ls` in the terminal.',
      'Use `cat subdomains.log` or `grep CYBER subdomains.log`.',
      'Look for the staging-secret entry.'
    ],
    correctFlag: 'CYBER{subd0m41n_p4ss1v3_r3c0n}',
    explanation: 'Passive subdomain enumeration uncovers forgotten staging and internal services.',
    lab: {
      type: 'terminal',
      hostname: 'recon-box',
      username: 'analyst',
      workingDir: '/home/analyst',
      files: {
        'subdomains.log': `www.cyberfortress.local -> 10.10.1.10\nmail.cyberfortress.local -> 10.10.1.12\nvpn.cyberfortress.local -> 10.10.1.25\nstaging-secret.cyberfortress.local -> 10.10.99.5 # FLAG: CYBER{subd0m41n_p4ss1v3_r3c0n}\ncdn.cyberfortress.local -> 10.10.1.30`
      }
    }
  },
  {
    id: 's1-c6',
    stageId: 1,
    indexInStage: 6,
    title: 'HTML Source Comment',
    category: 'OSINT & Recon',
    difficulty: 'Beginner',
    points: 100,
    durationSeconds: 600,
    visualizer: 'server',
    briefing:
      'Developers sometimes leave sensitive TODO notes in client-side HTML. Inspect the HTML source code of the target landing page.',
    artifactName: 'page_url.txt',
    artifactContent: 'http://marketing.cyberfortress.local/',
    hints: [
      'Open the HTML Source tab in the Target Browser.',
      'Look for <!-- ... --> HTML comments.',
      'The debug token is inside a comment near the footer.'
    ],
    correctFlag: 'CYBER{html_c0mm3nt_l34k}',
    explanation: 'Client-side HTML comments are visible to anyone viewing page source.',
    lab: {
      type: 'browser',
      initialUrl: 'http://marketing.cyberfortress.local/',
      appTitle: 'CyberFortress Marketing',
      interactionMode: 'inspector',
      htmlSource: `<!DOCTYPE html>\n<html>\n<head><title>CyberFortress</title></head>\n<body>\n  <h1>Enterprise Zero-Trust</h1>\n  <p>Contact sales@cyberfortress.local</p>\n  <!-- TODO: Remove before prod! Admin preview key: CYBER{html_c0mm3nt_l34k} -->\n</body>\n</html>`,
      requestHeaders: { Host: 'marketing.cyberfortress.local' },
      responseHeaders: { Server: 'Cloudflare' },
      cookies: []
    }
  },
  {
    id: 's1-c7',
    stageId: 1,
    indexInStage: 7,
    title: 'HTTP Response Header Leak',
    category: 'OSINT & Recon',
    difficulty: 'Beginner',
    points: 120,
    durationSeconds: 600,
    visualizer: 'server',
    briefing:
      'A misconfigured load balancer is leaking internal build metadata in custom HTTP response headers. Inspect the response headers of the target site.',
    artifactName: 'header_target.txt',
    artifactContent: 'http://edge-lb.cyberfortress.local/',
    hints: [
      'Open the HTTP Headers tab in the Target Browser.',
      'Inspect the X-* custom response headers.',
      'Look at X-Debug-Build-Token.'
    ],
    correctFlag: 'CYBER{h34d3r_m3t4d4t4_l34k}',
    explanation: 'Custom X- headers in HTTP responses can leak internal architecture or debug tokens.',
    lab: {
      type: 'browser',
      initialUrl: 'http://edge-lb.cyberfortress.local/',
      appTitle: 'Edge Load Balancer',
      interactionMode: 'inspector',
      htmlSource: '<html><body><h2>200 OK - Edge Node</h2></body></html>',
      requestHeaders: { Host: 'edge-lb.cyberfortress.local' },
      responseHeaders: {
        Server: 'Envoy/1.28',
        'X-Node-Region': 'us-east-1',
        'X-Debug-Build-Token': 'CYBER{h34d3r_m3t4d4t4_l34k}'
      },
      cookies: []
    }
  },
  {
    id: 's1-c8',
    stageId: 1,
    indexInStage: 8,
    title: 'Leaked .env Backup',
    category: 'OSINT & Recon',
    difficulty: 'Beginner',
    points: 140,
    durationSeconds: 600,
    visualizer: 'cube',
    briefing:
      'An OSINT crawler archived a publicly accessible `.env.bak` file in your workspace. Inspect the local files to recover the API master flag.',
    artifactName: '.env.bak',
    artifactContent: 'Check /home/analyst/.env.bak in the terminal.',
    hints: [
      'Use `ls -la` or `ls` in the terminal to see files.',
      'Read `.env.bak` using `cat .env.bak`.',
      'Check the `SENTINEL_FLAG` variable.'
    ],
    correctFlag: 'CYBER{d0t_3nv_b4ckup_f0und}',
    explanation: 'Backup configuration files (.env.bak) left in webroots are a common source of credential leaks.',
    lab: {
      type: 'terminal',
      hostname: 'recon-box',
      username: 'analyst',
      workingDir: '/home/analyst',
      files: {
        '.env.bak': `APP_ENV=production\nDB_HOST=10.0.4.15\nDB_USER=sentinel_ro\nSENTINEL_FLAG=CYBER{d0t_3nv_b4ckup_f0und}\nLOG_LEVEL=warn`
      }
    }
  },
  {
    id: 's1-c9',
    stageId: 1,
    indexInStage: 9,
    title: 'Security.txt Recon',
    category: 'OSINT & Recon',
    difficulty: 'Beginner',
    points: 130,
    durationSeconds: 600,
    visualizer: 'server',
    briefing:
      'RFC 9116 defines `/.well-known/security.txt` for vulnerability disclosure. Check the target domain’s security.txt for an embedded bounty test flag.',
    artifactName: 'well_known.txt',
    artifactContent: 'Check /.well-known/security.txt on target-bounty.cyberfortress.local',
    hints: [
      'Navigate to /.well-known/security.txt in the Target Browser.',
      'Look at the Endpoints list in the browser.',
      'Copy the flag from the Acknowledgments or Policy note.'
    ],
    correctFlag: 'CYBER{w3ll_kn0wn_s3cur1ty_txt}',
    explanation: 'Standard /.well-known/ paths provide valuable OSINT on security contacts and policies.',
    lab: {
      type: 'browser',
      initialUrl: 'http://target-bounty.cyberfortress.local/',
      appTitle: 'Bug Bounty Portal',
      interactionMode: 'inspector',
      htmlSource: '<html><body><h1>CyberFortress Bug Bounty</h1></body></html>',
      requestHeaders: { Host: 'target-bounty.cyberfortress.local' },
      responseHeaders: { Server: 'nginx' },
      cookies: [],
      endpoints: [
        {
          path: '/.well-known/security.txt',
          method: 'GET',
          status: 200,
          title: 'security.txt',
          bodyHtml: '<pre>Contact: mailto:sec@cyberfortress.local\nEncryption: https://cyberfortress.local/pgp.txt\nPolicy: CYBER{w3ll_kn0wn_s3cur1ty_txt}</pre>',
          responseHeaders: { 'Content-Type': 'text/plain' }
        }
      ]
    }
  },
  {
    id: 's1-c10',
    stageId: 1,
    indexInStage: 10,
    title: 'OSINT Employee Badge',
    category: 'OSINT & Recon',
    difficulty: 'Intermediate',
    points: 150,
    durationSeconds: 600,
    visualizer: 'cube',
    briefing:
      'An employee posted a workstation photo metadata dump (`badge_meta.txt`). Extract the hidden internal Wi-Fi SSID/flag using `exiftool` or `grep` in the terminal.',
    artifactName: 'badge_meta.txt',
    artifactContent: 'Metadata file: badge_meta.txt in /home/analyst',
    hints: [
      'Use `cat badge_meta.txt` or `exiftool badge_meta.txt` in the terminal.',
      'Search for `CYBER{` using `grep`.',
      'Look at the `XMP-UserComment` field.'
    ],
    correctFlag: 'CYBER{0s1nt_m3t4d4t4_p1v0t}',
    explanation: 'Social media and image metadata often reveal internal hostnames, locations, and credentials.',
    lab: {
      type: 'terminal',
      hostname: 'recon-box',
      username: 'analyst',
      workingDir: '/home/analyst',
      files: {
        'badge_meta.txt': `File Name: corp_badge.jpg\nCamera: Pixel 9 Pro\nGPS Position: 37.7749 N, 122.4194 W\nXMP-UserComment: Lab-Wifi-Pass: CYBER{0s1nt_m3t4d4t4_p1v0t}`
      },
      commandOutputs: {
        exiftool: `ExifTool Version Number : 12.76\nFile Name               : corp_badge.jpg\nXMP-UserComment         : Lab-Wifi-Pass: CYBER{0s1nt_m3t4d4t4_p1v0t}`
      }
    }
  }
];

// ============================================================================
// STAGE 2: WEB EXPLOITATION BASICS (10 Challenges)
// ============================================================================
const stage2Challenges: CtfChallengeData[] = [
  {
    id: 's2-c1',
    stageId: 2,
    indexInStage: 1,
    title: 'SQLi Auth Bypass 101',
    category: 'Web Exploitation',
    difficulty: 'Beginner',
    points: 120,
    durationSeconds: 600,
    visualizer: 'server',
    briefing:
      'The legacy admin login form at `target-vault.cyberfortress.local/login` concatenates user input directly into a SQL query. Use a classic boolean SQL injection payload in the username field to bypass authentication.',
    artifactName: 'vuln_query.sql',
    artifactContent: "SELECT * FROM users WHERE username = '$USER' AND password = '$PASS';",
    hints: [
      'Think about how single quotes break out of a SQL string literal.',
      "Try entering `' OR '1'='1` or `admin' --` in the username field.",
      "Submit `' OR 1=1 --` as the username with any password."
    ],
    correctFlag: 'CYBER{sql1_byp4ss_4uth_0k}',
    explanation: 'Unsanitized SQL string concatenation allows attackers to alter query logic and bypass login checks.',
    lab: {
      type: 'browser',
      initialUrl: 'http://target-vault.cyberfortress.local/login',
      appTitle: 'Target Vault Login',
      interactionMode: 'login',
      htmlSource: `<form method="POST" action="/login">\n  <input name="username" placeholder="Username" />\n  <input name="password" type="password" />\n  <button>Sign In</button>\n</form>`,
      requestHeaders: { Host: 'target-vault.cyberfortress.local', 'Content-Type': 'application/x-www-form-urlencoded' },
      responseHeaders: { Server: 'Apache/2.4', 'X-Frame-Options': 'DENY' },
      cookies: [{ name: 'PHPSESSID', value: 'unauth_9182' }],
      trigger: {
        matchType: 'login_sqli',
        matchPattern: "' or ",
        successBanner: 'SQL Query Evaluated TRUE — Logged in as admin!',
        successBody: 'Welcome Administrator! Vault Flag: CYBER{sql1_byp4ss_4uth_0k}',
        failureBody: 'Invalid credentials. Query returned 0 rows.'
      }
    }
  },
  {
    id: 's2-c2',
    stageId: 2,
    indexInStage: 2,
    title: 'Reflected XSS Probe',
    category: 'Web Exploitation',
    difficulty: 'Beginner',
    points: 120,
    durationSeconds: 600,
    visualizer: 'server',
    briefing:
      'The search bar on `search.cyberfortress.local` echoes the query parameter directly into the DOM without HTML encoding. Trigger a reflected XSS payload (`<script>...` or `onerror=`) to reveal the sandbox alert flag.',
    artifactName: 'xss_sink.js',
    artifactContent: 'document.getElementById("results").innerHTML = "Results for: " + query;',
    hints: [
      'Test if HTML tags are rendered unescaped in the search box.',
      'Try `<script>alert(1)</script>` or `<img src=x onerror=alert(1)>`.',
      'Submit `<script>alert(1)</script>` in the Search input.'
    ],
    correctFlag: 'CYBER{r3fl3ct3d_xss_tr1gg3r}',
    explanation: 'Reflected XSS occurs when user-supplied input is immediately returned in the response without output encoding.',
    lab: {
      type: 'browser',
      initialUrl: 'http://search.cyberfortress.local/search',
      appTitle: 'CyberSearch Engine',
      interactionMode: 'search',
      htmlSource: `<div>\n  <input id="q" name="q" />\n  <div id="results"><!-- unsanitized innerHTML --></div>\n</div>`,
      requestHeaders: { Host: 'search.cyberfortress.local' },
      responseHeaders: { Server: 'nginx', 'Content-Security-Policy': 'none' },
      cookies: [],
      trigger: {
        matchType: 'search_xss',
        matchPattern: '<script>',
        successBanner: 'XSS Executed in Browser Sandbox!',
        successBody: 'alert(1) fired! Proof Flag: CYBER{r3fl3ct3d_xss_tr1gg3r}',
        failureBody: 'No matching documents found for your search query.'
      }
    }
  },
  {
    id: 's2-c3',
    stageId: 2,
    indexInStage: 3,
    title: 'IDOR Profile Enumeration',
    category: 'Web Exploitation',
    difficulty: 'Beginner',
    points: 130,
    durationSeconds: 600,
    visualizer: 'server',
    briefing:
      'You are logged in as user `id=1042` at `portal.cyberfortress.local/profile?id=1042`. The backend does not verify ownership! Change the URL parameter to `id=1` (the superadmin) to read their private note.',
    artifactName: 'idor_note.txt',
    artifactContent: 'Current URL: http://portal.cyberfortress.local/profile?id=1042\nTarget Admin ID: 1',
    hints: [
      'Insecure Direct Object Reference (IDOR) lets you access other users by changing an ID.',
      'Edit the URL bar in the Target Browser.',
      'Change `?id=1042` to `?id=1` and press Go.'
    ],
    correctFlag: 'CYBER{1d0r_4dm1n_pr0f1l3}',
    explanation: 'Always enforce server-side authorization checks on object IDs, not just authentication.',
    lab: {
      type: 'browser',
      initialUrl: 'http://portal.cyberfortress.local/profile?id=1042',
      appTitle: 'User Profile Viewer',
      interactionMode: 'profile',
      htmlSource: '<!-- GET /profile?id=1042 -->\n<div class="profile">User: guest_1042</div>',
      requestHeaders: { Host: 'portal.cyberfortress.local' },
      responseHeaders: { Server: 'Node/Express' },
      cookies: [{ name: 'uid', value: '1042' }],
      endpoints: [
        {
          path: '/profile?id=1',
          method: 'GET',
          status: 200,
          title: 'Admin Profile (id=1)',
          bodyHtml: '<div class="p-3 bg-emerald-950/60 border border-emerald-500/40 rounded"><b>User:</b> superadmin<br/><b>Private Note:</b> <code>CYBER{1d0r_4dm1n_pr0f1l3}</code></div>',
          responseHeaders: { 'Content-Type': 'text/html' }
        }
      ],
      trigger: {
        matchType: 'url_idor',
        matchPattern: 'id=1',
        successBanner: 'IDOR Accessed Admin Profile (id=1)',
        successBody: 'User: superadmin | Private Note: CYBER{1d0r_4dm1n_pr0f1l3}',
        failureBody: 'Profile loaded for standard user.'
      }
    }
  },
  {
    id: 's2-c4',
    stageId: 2,
    indexInStage: 4,
    title: 'Client-Side JS Secret',
    category: 'Web Exploitation',
    difficulty: 'Beginner',
    points: 110,
    durationSeconds: 600,
    visualizer: 'server',
    briefing:
      'A developer embedded a client-side password check inside an inline `<script>` tag. Inspect the HTML source code to recover the hardcoded secret.',
    artifactName: 'client_check.txt',
    artifactContent: 'Target: http://auth-js.cyberfortress.local/',
    hints: [
      'Open the HTML Source tab in the Target Browser.',
      'Read the JavaScript `checkAccess()` function.',
      'The flag is compared directly against the input.'
    ],
    correctFlag: 'CYBER{n3v3r_trust_cl13nt_js}',
    explanation: 'Client-side validation can always be read or bypassed by inspecting browser source.',
    lab: {
      type: 'browser',
      initialUrl: 'http://auth-js.cyberfortress.local/',
      appTitle: 'Client Gatekeeper',
      interactionMode: 'inspector',
      htmlSource: `<script>\nfunction checkAccess(pw) {\n  if (pw === "CYBER{n3v3r_trust_cl13nt_js}") {\n    alert("Granted!");\n  }\n}\n</script>`,
      requestHeaders: { Host: 'auth-js.cyberfortress.local' },
      responseHeaders: { Server: 'nginx' },
      cookies: []
    }
  },
  {
    id: 's2-c5',
    stageId: 2,
    indexInStage: 5,
    title: 'Cookie Role Tampering',
    category: 'Web Exploitation',
    difficulty: 'Beginner',
    points: 140,
    durationSeconds: 600,
    visualizer: 'server',
    briefing:
      'The web app trusts a plain-text cookie `role=guest` to decide admin privileges. Open the Cookies/JWT tab in the Target Browser and change `role` to `admin`.',
    artifactName: 'cookie_policy.txt',
    artifactContent: 'Cookie: role=guest\nRequired: role=admin',
    hints: [
      'Open the Cookies / JWT tab in the Target Browser.',
      'Modify the `role` cookie value from `guest` to `admin` and apply.',
      'The server will immediately grant admin panel access with the flag.'
    ],
    correctFlag: 'CYBER{c00k13_r0l3_t4mp3r}',
    explanation: 'Never store authorization roles in unsigned client-editable cookies.',
    lab: {
      type: 'browser',
      initialUrl: 'http://shop.cyberfortress.local/dashboard',
      appTitle: 'CyberShop Admin Gate',
      interactionMode: 'inspector',
      htmlSource: '<div>Access Denied: role=guest</div>',
      requestHeaders: { Host: 'shop.cyberfortress.local' },
      responseHeaders: { Server: 'Flask/3.0' },
      cookies: [{ name: 'role', value: 'guest', note: 'Edit to admin to test privilege check' }],
      trigger: {
        matchType: 'cookie_tamper',
        matchPattern: 'role=admin',
        successBanner: 'Cookie Tampered: role=admin Accepted!',
        successBody: 'Admin Dashboard Unlocked: CYBER{c00k13_r0l3_t4mp3r}',
        failureBody: 'Access Denied: Current role is not admin.'
      }
    }
  },
  {
    id: 's2-c6',
    stageId: 2,
    indexInStage: 6,
    title: 'Directory Traversal Read',
    category: 'Web Exploitation',
    difficulty: 'Intermediate',
    points: 150,
    durationSeconds: 600,
    visualizer: 'server',
    briefing:
      'A file-viewer endpoint `/view?file=welcome.txt` fails to sanitize `../` sequences. Request `/view?file=../../etc/flag.txt` in the Target Browser.',
    artifactName: 'lfi_endpoint.txt',
    artifactContent: 'Endpoint: /view?file=welcome.txt\nTarget file: ../../etc/flag.txt',
    hints: [
      'Path traversal uses `../` to escape the webroot directory.',
      'Update the URL bar to `/view?file=../../etc/flag.txt`.',
      'Alternatively, select the `/view?file=../../etc/flag.txt` quick endpoint.'
    ],
    correctFlag: 'CYBER{p4th_tr4v3rs4l_lfi}',
    explanation: 'Path traversal occurs when user input is joined to filesystem paths without canonicalization.',
    lab: {
      type: 'browser',
      initialUrl: 'http://docs.cyberfortress.local/view?file=welcome.txt',
      appTitle: 'Document Viewer',
      interactionMode: 'inspector',
      htmlSource: '<pre>Welcome to CyberFortress Docs!</pre>',
      requestHeaders: { Host: 'docs.cyberfortress.local' },
      responseHeaders: { Server: 'Python/http.server' },
      cookies: [],
      endpoints: [
        {
          path: '/view?file=../../etc/flag.txt',
          method: 'GET',
          status: 200,
          title: 'Traversed /etc/flag.txt',
          bodyHtml: '<pre class="text-emerald-300">CYBER{p4th_tr4v3rs4l_lfi}</pre>',
          responseHeaders: { 'Content-Type': 'text/plain' }
        }
      ]
    }
  },
  {
    id: 's2-c7',
    stageId: 2,
    indexInStage: 7,
    title: 'HTTP Header Spoofing',
    category: 'Web Exploitation',
    difficulty: 'Intermediate',
    points: 150,
    durationSeconds: 600,
    visualizer: 'server',
    briefing:
      'An internal admin console only allows requests from localhost by checking the `X-Forwarded-For` header. Spoof `X-Forwarded-For: 127.0.0.1` in the HTTP Headers tab.',
    artifactName: 'proxy_rule.txt',
    artifactContent: 'Required Header: X-Forwarded-For: 127.0.0.1',
    hints: [
      'Open the HTTP Headers tab in the Target Browser.',
      'Edit `X-Forwarded-For` to `127.0.0.1` and send the request.',
      'The IP allowlist will trust the spoofed header.'
    ],
    correctFlag: 'CYBER{xff_1p_sp00f_byp4ss}',
    explanation: 'Trusting client-supplied X-Forwarded-For headers allows trivial IP-allowlist bypasses.',
    lab: {
      type: 'browser',
      initialUrl: 'http://intranet.cyberfortress.local/admin',
      appTitle: 'Intranet Admin',
      interactionMode: 'inspector',
      htmlSource: '<h3>403 Forbidden: Only 127.0.0.1 allowed</h3>',
      requestHeaders: { Host: 'intranet.cyberfortress.local', 'X-Forwarded-For': '203.0.113.44' },
      responseHeaders: { Server: 'nginx' },
      cookies: [],
      trigger: {
        matchType: 'header_tamper',
        matchPattern: 'x-forwarded-for=127.0.0.1',
        successBanner: 'Localhost IP Spoofed!',
        successBody: 'Welcome Local Admin! Flag: CYBER{xff_1p_sp00f_byp4ss}',
        failureBody: '403 Forbidden: External IP detected.'
      }
    }
  },
  {
    id: 's2-c8',
    stageId: 2,
    indexInStage: 8,
    title: 'Hidden Form Field Price Hack',
    category: 'Web Exploitation',
    difficulty: 'Beginner',
    points: 120,
    durationSeconds: 600,
    visualizer: 'server',
    briefing:
      'An e-commerce checkout page stores the item price in a hidden HTML input. Inspect the HTML source to find the promo bypass flag.',
    artifactName: 'checkout_hint.txt',
    artifactContent: 'URL: http://store.cyberfortress.local/checkout',
    hints: [
      'Open the HTML Source tab in the Target Browser.',
      'Look for `<input type="hidden" ...>` elements.',
      'Check the `debug_promo` hidden field.'
    ],
    correctFlag: 'CYBER{h1dd3n_f13ld_t4mp3r}',
    explanation: 'Hidden HTML form fields can be modified by users; prices must always be validated server-side.',
    lab: {
      type: 'browser',
      initialUrl: 'http://store.cyberfortress.local/checkout',
      appTitle: 'CyberStore Checkout',
      interactionMode: 'inspector',
      htmlSource: `<form method="POST">\n  <input type="hidden" name="price" value="999.00" />\n  <input type="hidden" name="debug_promo" value="CYBER{h1dd3n_f13ld_t4mp3r}" />\n  <button>Pay Now</button>\n</form>`,
      requestHeaders: { Host: 'store.cyberfortress.local' },
      responseHeaders: { Server: 'nginx' },
      cookies: []
    }
  },
  {
    id: 's2-c9',
    stageId: 2,
    indexInStage: 9,
    title: 'Open Redirect Parameter',
    category: 'Web Exploitation',
    difficulty: 'Intermediate',
    points: 140,
    durationSeconds: 600,
    visualizer: 'server',
    briefing:
      'The SSO callback `/redirect?next=/home` forwards users to any URL in `next`. Inspect the `/redirect?next=https://evil.test` endpoint response.',
    artifactName: 'sso_redirect.txt',
    artifactContent: 'Check /redirect?next=https://evil.test',
    hints: [
      'Check the Endpoints list in the Target Browser.',
      'Visit `/redirect?next=https://evil.test`.',
      'Inspect the response body or Location header.'
    ],
    correctFlag: 'CYBER{0p3n_r3d1r3ct_v3r1f13d}',
    explanation: 'Unvalidated redirect targets enable phishing attacks using trusted domains.',
    lab: {
      type: 'browser',
      initialUrl: 'http://sso.cyberfortress.local/login',
      appTitle: 'SSO Gateway',
      interactionMode: 'inspector',
      htmlSource: '<div>SSO Gateway Ready</div>',
      requestHeaders: { Host: 'sso.cyberfortress.local' },
      responseHeaders: { Server: 'envoy' },
      cookies: [],
      endpoints: [
        {
          path: '/redirect?next=https://evil.test',
          method: 'GET',
          status: 302,
          title: '302 Found -> evil.test',
          bodyHtml: '<div class="p-3 bg-amber-950/50 border border-amber-500/40 rounded">Redirecting to external untrusted host! Proof: <code>CYBER{0p3n_r3d1r3ct_v3r1f13d}</code></div>',
          responseHeaders: { Location: 'https://evil.test' }
        }
      ]
    }
  },
  {
    id: 's2-c10',
    stageId: 2,
    indexInStage: 10,
    title: 'Default Admin Credentials',
    category: 'Web Exploitation',
    difficulty: 'Beginner',
    points: 130,
    durationSeconds: 600,
    visualizer: 'server',
    briefing:
      'A newly deployed router admin panel at `router.cyberfortress.local` still uses factory default credentials (`admin` / `admin`). Log in to retrieve the device flag.',
    artifactName: 'router_manual.txt',
    artifactContent: 'Model: Sentinel-GW-400\nDefault Login: admin / admin',
    hints: [
      'Use the login form in the Target Browser.',
      'Enter `admin` as username and `admin` as password.',
      'Submit the form to unlock the router dashboard.'
    ],
    correctFlag: 'CYBER{d3f4ult_cr3ds_pwn3d}',
    explanation: 'Default vendor credentials are one of the most common initial access vectors.',
    lab: {
      type: 'browser',
      initialUrl: 'http://router.cyberfortress.local/',
      appTitle: 'Sentinel-GW-400 Admin',
      interactionMode: 'login',
      htmlSource: '<form><input name="username"/><input name="password" type="password"/></form>',
      requestHeaders: { Host: 'router.cyberfortress.local' },
      responseHeaders: { Server: 'lighttpd' },
      cookies: [],
      trigger: {
        matchType: 'login_creds',
        matchPattern: 'admin:admin',
        successBanner: 'Default Credentials Accepted!',
        successBody: 'Router Flag: CYBER{d3f4ult_cr3ds_pwn3d}',
        failureBody: 'Authentication failed.'
      }
    }
  }
];

// ============================================================================
// STAGE 3: CRYPTOGRAPHY & CIPHERS (10 Challenges)
// ============================================================================
const stage3Challenges: CtfChallengeData[] = [
  {
    id: 's3-c1',
    stageId: 3,
    indexInStage: 1,
    title: 'Base64 Intercept',
    category: 'Cryptography',
    difficulty: 'Beginner',
    points: 100,
    durationSeconds: 600,
    visualizer: 'lock',
    briefing: 'An intercepted telemetry beacon transmitted a Base64-encoded flag. Decode it using the Crypto Workbench.',
    artifactName: 'beacon.b64',
    artifactContent: toB64('CYBER{b4s364_d3c0d3d_cl34n}'),
    hints: ['Notice the trailing `=` padding.', 'Select Base64 Decode in the Crypto Workbench.', 'Paste the ciphertext and click Decode.'],
    correctFlag: 'CYBER{b4s364_d3c0d3d_cl34n}',
    explanation: 'Base64 is an encoding scheme (not encryption) that represents binary data in ASCII.',
    lab: {
      type: 'crypto',
      cipherType: 'base64',
      ciphertext: toB64('CYBER{b4s364_d3c0d3d_cl34n}'),
      defaultTool: 'base64'
    }
  },
  {
    id: 's3-c2',
    stageId: 3,
    indexInStage: 2,
    title: 'Hexadecimal Dump',
    category: 'Cryptography',
    difficulty: 'Beginner',
    points: 100,
    durationSeconds: 600,
    visualizer: 'lock',
    briefing: 'A memory register dumped raw hexadecimal bytes. Convert the hex stream back to ASCII text.',
    artifactName: 'reg_dump.hex',
    artifactContent: toHex('CYBER{h3x_t0_4sc11_m4st3r}'),
    hints: ['Each pair of hex characters represents 1 ASCII byte.', 'Use the Hex -> ASCII tool in the Crypto Workbench.', '43 59 42 45 52 corresponds to CYBER.'],
    correctFlag: 'CYBER{h3x_t0_4sc11_m4st3r}',
    explanation: 'Hexadecimal encoding is widely used in packet captures, memory dumps, and hashes.',
    lab: {
      type: 'crypto',
      cipherType: 'hex',
      ciphertext: toHex('CYBER{h3x_t0_4sc11_m4st3r}'),
      defaultTool: 'hex'
    }
  },
  {
    id: 's3-c3',
    stageId: 3,
    indexInStage: 3,
    title: 'Binary Bitstream',
    category: 'Cryptography',
    difficulty: 'Beginner',
    points: 110,
    durationSeconds: 600,
    visualizer: 'lock',
    briefing: 'Convert this 8-bit binary bitstream back into its ASCII flag.',
    artifactName: 'stream.bin',
    artifactContent: toBin('CYBER{b1n4ry_8b1t_d3c0d3}'),
    hints: ['Each 8-bit group is one ASCII character.', 'Select Binary -> ASCII in the Crypto Workbench.', 'Paste the binary string to decode.'],
    correctFlag: 'CYBER{b1n4ry_8b1t_d3c0d3}',
    explanation: '8-bit binary groups map directly to standard ASCII character codes.',
    lab: {
      type: 'crypto',
      cipherType: 'binary',
      ciphertext: toBin('CYBER{b1n4ry_8b1t_d3c0d3}'),
      defaultTool: 'binary'
    }
  },
  {
    id: 's3-c4',
    stageId: 3,
    indexInStage: 4,
    title: 'Caesar Shift +7',
    category: 'Cryptography',
    difficulty: 'Beginner',
    points: 120,
    durationSeconds: 600,
    visualizer: 'lock',
    briefing: 'A Caesar substitution cipher shifted all letters forward. Use the ROT-N slider in the Crypto Workbench to find the readable flag.',
    artifactName: 'caesar.txt',
    artifactContent: caesarShift('CYBER{c43s4r_sh1ft_br0k3n}', 7),
    hints: ['Use the Caesar / ROT-N tool in the Crypto Workbench.', 'Slide the shift until the prefix becomes `CYBER{`.', 'A backward shift of 7 (or forward 19) reveals the plaintext.'],
    correctFlag: 'CYBER{c43s4r_sh1ft_br0k3n}',
    explanation: 'Caesar ciphers have only 25 possible keys and can be broken instantly by brute force.',
    lab: {
      type: 'crypto',
      cipherType: 'caesar',
      ciphertext: caesarShift('CYBER{c43s4r_sh1ft_br0k3n}', 7),
      defaultTool: 'caesar'
    }
  },
  {
    id: 's3-c5',
    stageId: 3,
    indexInStage: 5,
    title: 'ROT13 Classic',
    category: 'Cryptography',
    difficulty: 'Beginner',
    points: 110,
    durationSeconds: 600,
    visualizer: 'lock',
    briefing: 'An old forum post hid a flag using ROT13. Reverse it in the Crypto Workbench.',
    artifactName: 'rot13.txt',
    artifactContent: caesarShift('CYBER{r0t13_1s_symm3tr1c}', 13),
    hints: ['ROT13 is its own inverse.', 'Set the Caesar shift slider to 13.', 'Decode the ciphertext to read the flag.'],
    correctFlag: 'CYBER{r0t13_1s_symm3tr1c}',
    explanation: 'ROT13 shifts letters by half the 26-letter alphabet, making encryption and decryption identical.',
    lab: {
      type: 'crypto',
      cipherType: 'caesar',
      ciphertext: caesarShift('CYBER{r0t13_1s_symm3tr1c}', 13),
      defaultTool: 'caesar'
    }
  },
  {
    id: 's3-c6',
    stageId: 3,
    indexInStage: 6,
    title: 'Single-Byte XOR Key',
    category: 'Cryptography',
    difficulty: 'Intermediate',
    points: 150,
    durationSeconds: 900,
    visualizer: 'lock',
    briefing: 'A malware config was XORed with a single character key `K`. Use the XOR Hex tool in the Crypto Workbench with key `K` to recover the flag.',
    artifactName: 'xor_blob.hex',
    artifactContent: xorHex('CYBER{x0r_s1ngl3_k3y_pwn}', 'K'),
    hints: ['Select the XOR tool in the Crypto Workbench.', 'Enter `K` as the XOR key.', 'The hex bytes XORed with K will reveal CYBER{...}.'],
    correctFlag: 'CYBER{x0r_s1ngl3_k3y_pwn}',
    explanation: 'XOR encryption is reversible by applying the exact same key again.',
    lab: {
      type: 'crypto',
      cipherType: 'xor',
      ciphertext: xorHex('CYBER{x0r_s1ngl3_k3y_pwn}', 'K'),
      parameters: { KeyHint: 'Single uppercase letter: K' },
      defaultTool: 'xor'
    }
  },
  {
    id: 's3-c7',
    stageId: 3,
    indexInStage: 7,
    title: 'Repeating-Key XOR',
    category: 'Cryptography',
    difficulty: 'Intermediate',
    points: 170,
    durationSeconds: 900,
    visualizer: 'lock',
    briefing: 'An internal script encrypted a secret with repeating-key XOR using the key `SEC`. Decrypt the hex payload.',
    artifactName: 'repeating_xor.hex',
    artifactContent: xorHex('CYBER{r3p34t1ng_x0r_k3y}', 'SEC'),
    hints: ['Use the XOR tool in the Crypto Workbench.', 'Key is `SEC`.', 'Apply repeating-key XOR against the hex ciphertext.'],
    correctFlag: 'CYBER{r3p34t1ng_x0r_k3y}',
    explanation: 'Repeating-key XOR is vulnerable when the key is short or known.',
    lab: {
      type: 'crypto',
      cipherType: 'xor',
      ciphertext: xorHex('CYBER{r3p34t1ng_x0r_k3y}', 'SEC'),
      parameters: { Key: 'SEC' },
      defaultTool: 'xor'
    }
  },
  {
    id: 's3-c8',
    stageId: 3,
    indexInStage: 8,
    title: 'Multi-Layer Encoding',
    category: 'Cryptography',
    difficulty: 'Intermediate',
    points: 160,
    durationSeconds: 900,
    visualizer: 'lock',
    briefing: 'The adversary wrapped the flag in Hex, and then Base64-encoded the Hex string! Peel both layers in the Crypto Workbench.',
    artifactName: 'onion.txt',
    artifactContent: toB64(toHex('CYBER{l4y3r3d_3nc0d1ng}')),
    hints: ['First decode the outer Base64 layer.', 'Take the resulting hex string and decode it with Hex -> ASCII.', 'Two steps: Base64 -> Hex -> Plaintext.'],
    correctFlag: 'CYBER{l4y3r3d_3nc0d1ng}',
    explanation: 'Stacked encodings are common in obfuscated scripts and phishing payloads.',
    lab: {
      type: 'crypto',
      cipherType: 'multi',
      ciphertext: toB64(toHex('CYBER{l4y3r3d_3nc0d1ng}')),
      defaultTool: 'base64'
    }
  },
  {
    id: 's3-c9',
    stageId: 3,
    indexInStage: 9,
    title: 'Small-Prime RSA',
    category: 'Cryptography',
    difficulty: 'Intermediate',
    points: 200,
    durationSeconds: 900,
    visualizer: 'lock',
    briefing: 'A weak RSA implementation used tiny primes `p=61`, `q=53`, `e=17`, producing `n=3233`. Decrypt the space-separated ciphertext blocks using the RSA Solver tab.',
    artifactName: 'rsa_params.txt',
    artifactContent: 'p = 61\nq = 53\ne = 17\nc = 2594 1480 2818 1970 1121 1632 1889 2726 300 1889 224 2749 1647 2170 2500 2271 2170 2726 2749 1647 2445',
    hints: [
      'Open the RSA Solver tab in the Crypto Workbench.',
      'Enter p=61, q=53, e=17 and paste the ciphertext numbers.',
      'The solver computes phi(n), private key d, and decrypts m = c^d mod n.'
    ],
    correctFlag: 'CYBER{rs4_sm4ll_pr1m3s}',
    explanation: 'RSA security relies on large primes that cannot be factored; small primes allow instant private key recovery.',
    lab: {
      type: 'crypto',
      cipherType: 'rsa',
      ciphertext: '2594 1480 2818 1970 1121 1632 1889 2726 300 1889 224 2749 1647 2170 2500 2271 2170 2726 2749 1647 2445',
      parameters: { p: '61', q: '53', e: '17', n: '3233' },
      defaultTool: 'rsa'
    }
  },
  {
    id: 's3-c10',
    stageId: 3,
    indexInStage: 10,
    title: 'Base64 + Caesar Combo',
    category: 'Cryptography',
    difficulty: 'Intermediate',
    points: 180,
    durationSeconds: 900,
    visualizer: 'lock',
    briefing: 'Decode the Base64 payload first, then break the Caesar shift (+5) to reveal the final Stage 3 flag.',
    artifactName: 'combo_cipher.txt',
    artifactContent: toB64(caesarShift('CYBER{cr7pt0_c0mb0_cl34r}', 5)),
    hints: ['Step 1: Base64 decode the string.', 'Step 2: Paste the output into the Caesar slider.', 'Shift by -5 (or +21) to read CYBER{...}.'],
    correctFlag: 'CYBER{cr7pt0_c0mb0_cl34r}',
    explanation: 'Combining classical ciphers with encoding adds obfuscation but not cryptographic strength.',
    lab: {
      type: 'crypto',
      cipherType: 'multi',
      ciphertext: toB64(caesarShift('CYBER{cr7pt0_c0mb0_cl34r}', 5)),
      defaultTool: 'base64'
    }
  }
];

// ============================================================================
// STAGE 4: NETWORK & PACKET FORENSICS (10 Challenges)
// ============================================================================
const stage4Challenges: CtfChallengeData[] = [
  {
    id: 's4-c1',
    stageId: 4,
    indexInStage: 1,
    title: 'Cleartext HTTP Basic Auth',
    category: 'Network Forensics',
    difficulty: 'Intermediate',
    points: 150,
    durationSeconds: 900,
    visualizer: 'server',
    briefing:
      'A packet capture recorded unencrypted HTTP traffic on port 80. Inspect the captured packet stream or run `tcpdump` to find the Authorization header.',
    artifactName: 'http_capture.log',
    artifactContent: 'Captured HTTP stream available in Packet/Log Inspector & /home/soc/http_capture.log',
    hints: [
      'Check the Packet / Log Inspector tab or run `cat http_capture.log`.',
      'Look for `Authorization: Basic ...`.',
      'Decode the Base64 token `YWRtaW46Q1lCRVJ7aHR0cF9jbDN4dF9hdXRoX2I0c2ljfQ==`.'
    ],
    correctFlag: 'CYBER{http_cl3xt_auth_b4sic}',
    explanation: 'HTTP Basic Auth transmits credentials in Base64, which is trivially reversible without TLS.',
    lab: {
      type: 'terminal',
      hostname: 'net-sensor',
      username: 'soc',
      workingDir: '/home/soc',
      files: {
        'http_capture.log': `GET /admin HTTP/1.1\nHost: legacy.internal\nAuthorization: Basic YWRtaW46Q1lCRVJ7aHR0cF9jbDN4dF9hdXRoX2I0c2ljfQ==\n`
      },
      commandOutputs: {
        tcpdump: `12:01:04.112 IP 10.0.2.15.51234 > 10.0.2.100.80: Flags [P.], seq 1:98, length 97: HTTP: GET /admin\n  Authorization: Basic YWRtaW46Q1lCRVJ7aHR0cF9jbDN4dF9hdXRoX2I0c2ljfQ==`
      },
      packetsOrLogs: [
        {
          id: 'pkt-1',
          timestamp: '12:01:04.112',
          source: '10.0.2.15:51234',
          dest: '10.0.2.100:80',
          protocol: 'HTTP',
          info: 'GET /admin (Basic Auth)',
          payload: 'Authorization: Basic YWRtaW46Q1lCRVJ7aHR0cF9jbDN4dF9hdXRoX2I0c2ljfQ=='
        }
      ]
    }
  },
  {
    id: 's4-c2',
    stageId: 4,
    indexInStage: 2,
    title: 'DNS Exfiltration Beacon',
    category: 'Network Forensics',
    difficulty: 'Intermediate',
    points: 160,
    durationSeconds: 900,
    visualizer: 'server',
    briefing:
      'Compromised hosts often exfiltrate data via encoded DNS subdomains. Inspect `dns_queries.log` or the Packet Inspector to decode the exfiltrated label.',
    artifactName: 'dns_queries.log',
    artifactContent: 'DNS query logs in /home/soc/dns_queries.log',
    hints: [
      'Run `cat dns_queries.log` or check Packet Inspector.',
      'Find the unusual hex-like subdomain queried to `exfil.bad.io`.',
      'Run `base64 -d` on the suspicious subdomain `Q1lCRVJ7ZG5zXzN4ZjFsX2M0dWdodH0=`.'
    ],
    correctFlag: 'CYBER{dns_3xf1l_c4ught}',
    explanation: 'DNS tunneling encodes stolen data into subdomain labels to bypass perimeter firewalls.',
    lab: {
      type: 'terminal',
      hostname: 'net-sensor',
      username: 'soc',
      workingDir: '/home/soc',
      files: {
        'dns_queries.log': `10.0.5.22 -> A api.github.com\n10.0.5.22 -> A Q1lCRVJ7ZG5zXzN4ZjFsX2M0dWdodH0=.exfil.bad.io\n10.0.5.22 -> AAAA cloudflare.com`
      },
      packetsOrLogs: [
        {
          id: 'dns-1',
          timestamp: '14:22:09.004',
          source: '10.0.5.22',
          dest: '8.8.8.8',
          protocol: 'DNS',
          info: 'Standard query A Q1lCRVJ7ZG5zXzN4ZjFsX2M0dWdodH0=.exfil.bad.io',
          payload: 'Q1lCRVJ7ZG5zXzN4ZjFsX2M0dWdodH0='
        }
      ]
    }
  },
  {
    id: 's4-c3',
    stageId: 4,
    indexInStage: 3,
    title: 'Rogue Listening Port',
    category: 'Network Forensics',
    difficulty: 'Intermediate',
    points: 150,
    durationSeconds: 900,
    visualizer: 'server',
    briefing:
      'A server is behaving strangely. Run `netstat` in the terminal to identify the suspicious non-standard listening service and inspect its banner file.',
    artifactName: 'host_check.txt',
    artifactContent: 'Run `netstat` to list active listening sockets.',
    hints: [
      'Execute `netstat` in the terminal.',
      'Look for a process listening on port 31337.',
      'Check `/var/log/service_31337.log` or `cat service_31337.log`.'
    ],
    correctFlag: 'CYBER{r0gu3_p0rt_31337_f0und}',
    explanation: 'Auditing open sockets with netstat/ss quickly reveals unauthorized listeners.',
    lab: {
      type: 'terminal',
      hostname: 'prod-web-02',
      username: 'soc',
      workingDir: '/home/soc',
      files: {
        'service_31337.log': `[bind-shell] listening on 0.0.0.0:31337\n[banner] CYBER{r0gu3_p0rt_31337_f0und}`
      },
      commandOutputs: {
        netstat: `Proto Local Address           Foreign Address         State       PID/Program\ntcp   0.0.0.0:22              0.0.0.0:*               LISTEN      412/sshd\ntcp   0.0.0.0:443             0.0.0.0:*               LISTEN      889/nginx\ntcp   0.0.0.0:31337           0.0.0.0:*               LISTEN      4410/nc_backdoor (see service_31337.log)`
      }
    }
  },
  {
    id: 's4-c4',
    stageId: 4,
    indexInStage: 4,
    title: 'ICMP Ping Tunnel Payload',
    category: 'Network Forensics',
    difficulty: 'Intermediate',
    points: 160,
    durationSeconds: 900,
    visualizer: 'server',
    briefing:
      'ICMP Echo Requests normally carry padding bytes, but an attacker stuffed a secret string into the ICMP data payload. Inspect the packets to recover it.',
    artifactName: 'icmp_dump.txt',
    artifactContent: 'Check Packet/Log Inspector or `icmp_dump.txt`.',
    hints: [
      'Open the Packet/Log Inspector tab or run `cat icmp_dump.txt`.',
      'Look at the ICMP Echo Request payload.',
      'The flag is stored in plaintext inside the ICMP data section.'
    ],
    correctFlag: 'CYBER{1cmp_tunn3l_p4yl04d}',
    explanation: 'ICMP payloads can carry arbitrary covert data if deep packet inspection is disabled.',
    lab: {
      type: 'terminal',
      hostname: 'net-sensor',
      username: 'soc',
      workingDir: '/home/soc',
      files: {
        'icmp_dump.txt': `ICMP Echo Request 10.1.1.5 -> 198.51.100.9 seq=1 data="CYBER{1cmp_tunn3l_p4yl04d}"`
      },
      packetsOrLogs: [
        {
          id: 'icmp-1',
          timestamp: '09:11:44.501',
          source: '10.1.1.5',
          dest: '198.51.100.9',
          protocol: 'ICMP',
          info: 'Echo (ping) request id=0x0400, seq=1/256',
          payload: 'CYBER{1cmp_tunn3l_p4yl04d}'
        }
      ]
    }
  },
  {
    id: 's4-c5',
    stageId: 4,
    indexInStage: 5,
    title: 'FTP Cleartext Credentials',
    category: 'Network Forensics',
    difficulty: 'Beginner',
    points: 130,
    durationSeconds: 900,
    visualizer: 'server',
    briefing:
      'An administrator logged into an unencrypted FTP server. Inspect the FTP session transcript to extract the password.',
    artifactName: 'ftp_session.log',
    artifactContent: 'File: ftp_session.log',
    hints: ['Run `cat ftp_session.log` in the terminal.', 'Look for the `PASS` command.', 'Copy the flag from the PASS line.'],
    correctFlag: 'CYBER{ftp_cl34rt3xt_p4ss}',
    explanation: 'Legacy protocols like FTP and Telnet transmit credentials in plaintext.',
    lab: {
      type: 'terminal',
      hostname: 'net-sensor',
      username: 'soc',
      workingDir: '/home/soc',
      files: {
        'ftp_session.log': `220 ProFTPD Server Ready\nUSER deploy_bot\n331 Password required\nPASS CYBER{ftp_cl34rt3xt_p4ss}\n230 User logged in`
      }
    }
  },
  {
    id: 's4-c6',
    stageId: 4,
    indexInStage: 6,
    title: 'ARP Spoofing Alert',
    category: 'Network Forensics',
    difficulty: 'Intermediate',
    points: 160,
    durationSeconds: 900,
    visualizer: 'server',
    briefing:
      'Two MAC addresses claimed the default gateway IP `192.168.1.1`. Inspect `arp_watch.log` to find the rogue MAC vendor note containing the flag.',
    artifactName: 'arp_watch.log',
    artifactContent: 'File: arp_watch.log',
    hints: ['Use `cat arp_watch.log` or `grep 192.168.1.1 arp_watch.log`.', 'Spot the duplicate IP warning.', 'Read the alert annotation.'],
    correctFlag: 'CYBER{4rp_sp00f_d3t3ct3d}',
    explanation: 'ARP spoofing enables Man-in-the-Middle attacks on local Ethernet segments.',
    lab: {
      type: 'terminal',
      hostname: 'net-sensor',
      username: 'soc',
      workingDir: '/home/soc',
      files: {
        'arp_watch.log': `[OK] 192.168.1.1 is at 00:11:22:33:44:55 (Cisco Gateway)\n[ALERT] Duplicate IP 192.168.1.1 claimed by de:ad:be:ef:00:01 -> CYBER{4rp_sp00f_d3t3ct3d}`
      }
    }
  },
  {
    id: 's4-c7',
    stageId: 4,
    indexInStage: 7,
    title: 'User-Agent C2 Beacon',
    category: 'Network Forensics',
    difficulty: 'Intermediate',
    points: 160,
    durationSeconds: 900,
    visualizer: 'server',
    briefing:
      'A compromised workstation is beaconing out over HTTP with a suspicious `User-Agent` string. Grep `proxy_access.log` for anomalous User-Agents.',
    artifactName: 'proxy_access.log',
    artifactContent: 'File: proxy_access.log',
    hints: ['Run `grep CYBER proxy_access.log` or `cat proxy_access.log`.', 'Check the User-Agent field of the outlier request.', 'Extract the flag.'],
    correctFlag: 'CYBER{us3r_4g3nt_b34c0n}',
    explanation: 'Unusual User-Agent strings in proxy logs are a classic indicator of automated beacons.',
    lab: {
      type: 'terminal',
      hostname: 'net-sensor',
      username: 'soc',
      workingDir: '/home/soc',
      files: {
        'proxy_access.log': `10.0.1.8 - GET /index.html 200 "Mozilla/5.0"\n10.0.1.9 - GET /api/v1/health 200 "curl/8.4.0"\n10.0.1.44 - POST /sync 200 "Beacon/1.0 (CYBER{us3r_4g3nt_b34c0n})"`
      }
    }
  },
  {
    id: 's4-c8',
    stageId: 4,
    indexInStage: 8,
    title: 'TLS SNI Anomaly',
    category: 'Network Forensics',
    difficulty: 'Intermediate',
    points: 170,
    durationSeconds: 900,
    visualizer: 'server',
    briefing:
      'Even when HTTPS traffic is encrypted, the TLS ClientHello SNI (Server Name Indication) is visible. Inspect the TLS metadata capture.',
    artifactName: 'tls_sni.log',
    artifactContent: 'File: tls_sni.log',
    hints: ['Check `tls_sni.log` or Packet Inspector.', 'Look at the SNI hostname in the suspicious ClientHello.', 'Extract the flag from the SNI extension.'],
    correctFlag: 'CYBER{tls_sn1_v1s1bl3}',
    explanation: 'Standard TLS 1.2/1.3 handshakes expose the destination hostname in the plaintext SNI field.',
    lab: {
      type: 'terminal',
      hostname: 'net-sensor',
      username: 'soc',
      workingDir: '/home/soc',
      files: {
        'tls_sni.log': `ClientHello 10.2.0.19 -> 185.199.108.153 SNI=github.com\nClientHello 10.2.0.77 -> 45.33.32.156 SNI=CYBER{tls_sn1_v1s1bl3}.c2.local`
      },
      packetsOrLogs: [
        {
          id: 'tls-1',
          timestamp: '16:04:11.902',
          source: '10.2.0.77:49102',
          dest: '45.33.32.156:443',
          protocol: 'TLSv1.3',
          info: 'Client Hello (SNI: CYBER{tls_sn1_v1s1bl3}.c2.local)'
        }
      ]
    }
  },
  {
    id: 's4-c9',
    stageId: 4,
    indexInStage: 9,
    title: 'SSH Brute Force Source',
    category: 'Network Forensics',
    difficulty: 'Intermediate',
    points: 170,
    durationSeconds: 900,
    visualizer: 'server',
    briefing:
      'Inspect `auth.log` to identify the attacker IP that successfully logged in after multiple failed attempts.',
    artifactName: 'auth.log',
    artifactContent: 'File: auth.log',
    hints: ['Run `grep Accepted auth.log` in the terminal.', 'Inspect the accepted session line.', 'The session tag contains the flag.'],
    correctFlag: 'CYBER{ssh_brut3_succ3ss_l0g}',
    explanation: 'Correlating Failed password bursts followed by Accepted password events detects credential compromise.',
    lab: {
      type: 'terminal',
      hostname: 'net-sensor',
      username: 'soc',
      workingDir: '/home/soc',
      files: {
        'auth.log': `Failed password for root from 198.51.100.77 port 44120\nFailed password for root from 198.51.100.77 port 44121\nAccepted password for ops from 198.51.100.77 port 44125 [tag: CYBER{ssh_brut3_succ3ss_l0g}]`
      }
    }
  },
  {
    id: 's4-c10',
    stageId: 4,
    indexInStage: 10,
    title: 'SYN Scan Fingerprinting',
    category: 'Network Forensics',
    difficulty: 'Intermediate',
    points: 180,
    durationSeconds: 900,
    visualizer: 'server',
    briefing:
      'An Nmap SYN scan swept ports 20–445. Analyze `ids_alerts.log` to find the signature alert containing the flag.',
    artifactName: 'ids_alerts.log',
    artifactContent: 'File: ids_alerts.log',
    hints: ['Run `cat ids_alerts.log` in the terminal.', 'Find the Suricata/Snort alert for the SYN sweep.', 'Copy the flag from the alert metadata.'],
    correctFlag: 'CYBER{syn_sc4n_d3t3ct3d}',
    explanation: 'High-rate half-open TCP SYN packets across sequential ports indicate port scanning.',
    lab: {
      type: 'terminal',
      hostname: 'net-sensor',
      username: 'soc',
      workingDir: '/home/soc',
      files: {
        'ids_alerts.log': `[**] [1:2009582:4] ET SCAN Nmap SYN Scan [**] Src: 172.16.0.99 -> Dst: 10.0.0.10 | Note: CYBER{syn_sc4n_d3t3ct3d}`
      }
    }
  }
];

// ============================================================================
// STAGE 5: AUTHENTICATION & SESSION ATTACKS (10 Challenges)
// ============================================================================
const stage5Challenges: CtfChallengeData[] = [
  {
    id: 's5-c1',
    stageId: 5,
    indexInStage: 1,
    title: 'JWT Role Elevation',
    category: 'Auth & Sessions',
    difficulty: 'Intermediate',
    points: 160,
    durationSeconds: 900,
    visualizer: 'lock',
    briefing:
      'The backend decodes the JWT payload without verifying its HMAC signature (`alg: none` vulnerability). Open the Cookies/JWT Inspector tab and change `role` to `admin`.',
    artifactName: 'jwt_notes.txt',
    artifactContent: 'Target: http://jwt-auth.cyberfortress.local/panel\nModify JWT payload: role -> admin',
    hints: [
      'Open the Cookies / JWT Inspector tab in the Target Browser.',
      'Edit the decoded JWT JSON payload so `"role": "admin"`.',
      'Click Apply JWT Changes to re-send the request.'
    ],
    correctFlag: 'CYBER{jwt_n0_s1gn4tur3_ch3ck}',
    explanation: 'Servers must strictly verify JWT signatures and reject alg=none tokens.',
    lab: {
      type: 'browser',
      initialUrl: 'http://jwt-auth.cyberfortress.local/panel',
      appTitle: 'JWT Auth Panel',
      interactionMode: 'inspector',
      htmlSource: '<div>Current JWT Role: user</div>',
      requestHeaders: { Host: 'jwt-auth.cyberfortress.local' },
      responseHeaders: { Server: 'Node/JWT' },
      cookies: [{ name: 'auth_token', value: 'eyJhbGciOiJub25lIn0.eyJ1c2VyIjoiYWxleCIsInJvbGUiOiJ1c2VyIn0.' }],
      jwtPayload: { user: 'alex', role: 'user', tier: 'free' },
      trigger: {
        matchType: 'jwt_tamper',
        matchPattern: 'role=admin',
        successBanner: 'Unsigned JWT Accepted with role=admin!',
        successBody: 'Admin Flag: CYBER{jwt_n0_s1gn4tur3_ch3ck}',
        failureBody: 'Access Denied: JWT role is still user.'
      }
    }
  },
  {
    id: 's5-c2',
    stageId: 5,
    indexInStage: 2,
    title: 'Session Cookie Prediction',
    category: 'Auth & Sessions',
    difficulty: 'Intermediate',
    points: 160,
    durationSeconds: 900,
    visualizer: 'lock',
    briefing:
      'Session IDs are sequential integers (`sess_1001`, `sess_1002`). You noticed `sess_1000` belongs to the system admin. Set your `session_id` cookie to `sess_1000`.',
    artifactName: 'sess_pattern.txt',
    artifactContent: 'Your cookie: session_id=sess_1005\nAdmin cookie: session_id=sess_1000',
    hints: [
      'Open the Cookies / JWT tab in the Target Browser.',
      'Change `session_id` to `sess_1000` and apply.',
      'Session hijacking succeeds when IDs lack cryptographic randomness.'
    ],
    correctFlag: 'CYBER{pr3d1ct4bl3_s3ss10n_1d}',
    explanation: 'Session identifiers must be generated with a CSPRNG and have at least 128 bits of entropy.',
    lab: {
      type: 'browser',
      initialUrl: 'http://bank.cyberfortress.local/account',
      appTitle: 'CyberBank Portal',
      interactionMode: 'inspector',
      htmlSource: '<div>Logged in as user #1005</div>',
      requestHeaders: { Host: 'bank.cyberfortress.local' },
      responseHeaders: { Server: 'nginx' },
      cookies: [{ name: 'session_id', value: 'sess_1005' }],
      trigger: {
        matchType: 'cookie_tamper',
        matchPattern: 'session_id=sess_1000',
        successBanner: 'Session Hijacked: sess_1000 (Admin)',
        successBody: 'Vault Balance: $99M | Flag: CYBER{pr3d1ct4bl3_s3ss10n_1d}',
        failureBody: 'Standard account view.'
      }
    }
  },
  {
    id: 's5-c3',
    stageId: 5,
    indexInStage: 3,
    title: 'JWT Base64 Secret Leak',
    category: 'Auth & Sessions',
    difficulty: 'Intermediate',
    points: 150,
    durationSeconds: 900,
    visualizer: 'lock',
    briefing:
      'A developer stored an internal flag inside the JWT claims thinking JWTs are encrypted. Inspect the JWT Payload in the Cookies/JWT tab.',
    artifactName: 'jwt_claims.txt',
    artifactContent: 'Inspect the JWT Payload in the Target Browser.',
    hints: [
      'JWT payloads are Base64Url encoded, NOT encrypted.',
      'Open the Cookies / JWT tab in the Target Browser.',
      'Read the `internal_flag` claim.'
    ],
    correctFlag: 'CYBER{jwt_1s_n0t_3ncrypt3d}',
    explanation: 'Standard JWS tokens only sign payloads; anyone can decode and read the claims.',
    lab: {
      type: 'browser',
      initialUrl: 'http://sso.cyberfortress.local/session',
      appTitle: 'SSO Session Viewer',
      interactionMode: 'inspector',
      htmlSource: '<div>Session Active</div>',
      requestHeaders: { Host: 'sso.cyberfortress.local' },
      responseHeaders: { Server: 'Auth0-Sim' },
      cookies: [{ name: 'id_token', value: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1c2VyMSIsImludGVybmFsX2ZsYWciOiJDWUJFUntqd3RfMXNfbl0wX3QzbmNyeXB0M2R9In0.sig' }],
      jwtPayload: { sub: 'user1', internal_flag: 'CYBER{jwt_1s_n0t_3ncrypt3d}' }
    }
  },
  {
    id: 's5-c4',
    stageId: 5,
    indexInStage: 4,
    title: 'Password Reset Token Leak',
    category: 'Auth & Sessions',
    difficulty: 'Intermediate',
    points: 160,
    durationSeconds: 900,
    visualizer: 'lock',
    briefing:
      'The `/forgot-password` endpoint accidentally returns the reset token in an HTTP response header! Inspect the Response Headers tab.',
    artifactName: 'reset_leak.txt',
    artifactContent: 'Check HTTP Response Headers on http://auth.cyberfortress.local/forgot-password',
    hints: [
      'Open the HTTP Headers tab in the Target Browser.',
      'Look at `X-Reset-Token` in the Response Headers.',
      'Copy the flag from the header.'
    ],
    correctFlag: 'CYBER{r3s3t_t0k3n_1n_h34d3r}',
    explanation: 'Password reset tokens must only be sent out-of-band (email/SMS), never in HTTP responses.',
    lab: {
      type: 'browser',
      initialUrl: 'http://auth.cyberfortress.local/forgot-password',
      appTitle: 'Password Recovery',
      interactionMode: 'inspector',
      htmlSource: '<p>If your email exists, a reset link was sent.</p>',
      requestHeaders: { Host: 'auth.cyberfortress.local' },
      responseHeaders: { Server: 'nginx', 'X-Reset-Token': 'CYBER{r3s3t_t0k3n_1n_h34d3r}' },
      cookies: []
    }
  },
  {
    id: 's5-c5',
    stageId: 5,
    indexInStage: 5,
    title: '2FA Backup Code Exposure',
    category: 'Auth & Sessions',
    difficulty: 'Intermediate',
    points: 160,
    durationSeconds: 900,
    visualizer: 'lock',
    briefing:
      'An unprotected `/api/mfa/backup-codes` endpoint lacks session validation. Visit it in the Target Browser.',
    artifactName: 'mfa_endpoint.txt',
    artifactContent: 'Endpoint: /api/mfa/backup-codes',
    hints: ['Check the Endpoints list in the Target Browser.', 'Click `/api/mfa/backup-codes`.', 'Retrieve the emergency flag.'],
    correctFlag: 'CYBER{mf4_b4ckup_unpr0t3ct3d}',
    explanation: 'MFA recovery endpoints require strict re-authentication and rate limiting.',
    lab: {
      type: 'browser',
      initialUrl: 'http://mfa.cyberfortress.local/',
      appTitle: 'MFA Vault',
      interactionMode: 'inspector',
      htmlSource: '<div>MFA Status: Enabled</div>',
      requestHeaders: { Host: 'mfa.cyberfortress.local' },
      responseHeaders: { Server: 'Express' },
      cookies: [],
      endpoints: [
        {
          path: '/api/mfa/backup-codes',
          method: 'GET',
          status: 200,
          title: 'MFA Backup Codes JSON',
          bodyHtml: '<pre>{"user":"admin","backup_code":"CYBER{mf4_b4ckup_unpr0t3ct3d}"}</pre>',
          responseHeaders: { 'Content-Type': 'application/json' }
        }
      ]
    }
  },
  {
    id: 's5-c6',
    stageId: 5,
    indexInStage: 6,
    title: 'Weak Admin PIN Bypass',
    category: 'Auth & Sessions',
    difficulty: 'Beginner',
    points: 140,
    durationSeconds: 900,
    visualizer: 'lock',
    briefing:
      'The vault PIN pad accepts `operator` / `0000` because no lockout policy was configured. Log in using those credentials.',
    artifactName: 'pin_policy.txt',
    artifactContent: 'Username: operator\nPIN: 0000',
    hints: ['Open the Login form in the Target Browser.', 'Enter `operator` and `0000`.', 'Submit to unlock the vault.'],
    correctFlag: 'CYBER{w34k_p1n_n0_l0ck0ut}',
    explanation: 'Enforce account lockouts and disallow trivial PINs like 0000 or 1234.',
    lab: {
      type: 'browser',
      initialUrl: 'http://pinvault.cyberfortress.local/login',
      appTitle: 'Operator PIN Gate',
      interactionMode: 'login',
      htmlSource: '<form><input name="username"/><input name="password"/></form>',
      requestHeaders: { Host: 'pinvault.cyberfortress.local' },
      responseHeaders: { Server: 'nginx' },
      cookies: [],
      trigger: {
        matchType: 'login_creds',
        matchPattern: 'operator:0000',
        successBanner: 'PIN Accepted!',
        successBody: 'Vault Unlocked: CYBER{w34k_p1n_n0_l0ck0ut}',
        failureBody: 'Incorrect PIN.'
      }
    }
  },
  {
    id: 's5-c7',
    stageId: 5,
    indexInStage: 7,
    title: 'Admin Header Impersonation',
    category: 'Auth & Sessions',
    difficulty: 'Intermediate',
    points: 170,
    durationSeconds: 900,
    visualizer: 'lock',
    briefing:
      'An API gateway passes `X-Authenticated-User` downstream, but the backend accepts it directly from external clients! Set `X-Authenticated-User: superadmin` in HTTP Headers.',
    artifactName: 'gateway_trust.txt',
    artifactContent: 'Header: X-Authenticated-User: superadmin',
    hints: ['Open HTTP Headers in the Target Browser.', 'Change `X-Authenticated-User` from `guest` to `superadmin`.', 'Send the request.'],
    correctFlag: 'CYBER{trust3d_h34d3r_1mp3rs0n4t10n}',
    explanation: 'Strip or cryptographically sign internal identity headers at the edge proxy.',
    lab: {
      type: 'browser',
      initialUrl: 'http://micro.cyberfortress.local/me',
      appTitle: 'Microservice Identity',
      interactionMode: 'inspector',
      htmlSource: '<div>Hello guest</div>',
      requestHeaders: { Host: 'micro.cyberfortress.local', 'X-Authenticated-User': 'guest' },
      responseHeaders: { Server: 'Envoy' },
      cookies: [],
      trigger: {
        matchType: 'header_tamper',
        matchPattern: 'x-authenticated-user=superadmin',
        successBanner: 'Identity Spoofed as superadmin!',
        successBody: 'Internal Secret: CYBER{trust3d_h34d3r_1mp3rs0n4t10n}',
        failureBody: 'Guest profile only.'
      }
    }
  },
  {
    id: 's5-c8',
    stageId: 5,
    indexInStage: 8,
    title: 'JWT Admin Flag Claim',
    category: 'Auth & Sessions',
    difficulty: 'Intermediate',
    points: 170,
    durationSeconds: 900,
    visualizer: 'lock',
    briefing:
      'Another microservice checks `"isAdmin": true` in an unverified JWT. Flip `isAdmin` to `true` in the Cookies/JWT Inspector.',
    artifactName: 'jwt_admin.txt',
    artifactContent: 'Set isAdmin: true in JWT payload.',
    hints: ['Open the Cookies / JWT tab.', 'Change `"isAdmin": false` to `"isAdmin": true`.', 'Apply the modified JWT.'],
    correctFlag: 'CYBER{jwt_1s4dm1n_fl1pp3d}',
    explanation: 'Boolean privilege claims in unverified tokens are trivially forged.',
    lab: {
      type: 'browser',
      initialUrl: 'http://console.cyberfortress.local/admin',
      appTitle: 'Console Auth',
      interactionMode: 'inspector',
      htmlSource: '<div>isAdmin: false</div>',
      requestHeaders: { Host: 'console.cyberfortress.local' },
      responseHeaders: { Server: 'FastAPI' },
      cookies: [{ name: 'jwt', value: 'eyJhbGciOiJub25lIn0.eyJ1c2VyIjoiZGV2IiwiaXNBZG1pbiI6ZmFsc2V9.' }],
      jwtPayload: { user: 'dev', isAdmin: false },
      trigger: {
        matchType: 'jwt_tamper',
        matchPattern: 'isAdmin=true',
        successBanner: 'isAdmin=true Accepted!',
        successBody: 'Root Console Flag: CYBER{jwt_1s4dm1n_fl1pp3d}',
        failureBody: 'Access Denied.'
      }
    }
  },
  {
    id: 's5-c9',
    stageId: 5,
    indexInStage: 9,
    title: 'Debug Cookie Override',
    category: 'Auth & Sessions',
    difficulty: 'Intermediate',
    points: 160,
    durationSeconds: 900,
    visualizer: 'lock',
    briefing:
      'Setting `debug_mode=1` in the cookies activates verbose diagnostics containing the service flag.',
    artifactName: 'debug_cookie.txt',
    artifactContent: 'Set cookie debug_mode=1',
    hints: ['Open Cookies / JWT tab.', 'Change `debug_mode` from `0` to `1`.', 'Apply cookie changes.'],
    correctFlag: 'CYBER{d3bug_c00k13_3n4bl3d}',
    explanation: 'Never expose debug modes via client-controllable cookies in production.',
    lab: {
      type: 'browser',
      initialUrl: 'http://app.cyberfortress.local/status',
      appTitle: 'App Diagnostics',
      interactionMode: 'inspector',
      htmlSource: '<div>Status: Healthy</div>',
      requestHeaders: { Host: 'app.cyberfortress.local' },
      responseHeaders: { Server: 'nginx' },
      cookies: [{ name: 'debug_mode', value: '0' }],
      trigger: {
        matchType: 'cookie_tamper',
        matchPattern: 'debug_mode=1',
        successBanner: 'Debug Mode Activated!',
        successBody: 'Diagnostic Dump: CYBER{d3bug_c00k13_3n4bl3d}',
        failureBody: 'Debug mode disabled.'
      }
    }
  },
  {
    id: 's5-c10',
    stageId: 5,
    indexInStage: 10,
    title: 'OAuth Callback Token',
    category: 'Auth & Sessions',
    difficulty: 'Advanced',
    points: 200,
    durationSeconds: 900,
    visualizer: 'lock',
    briefing:
      'An OAuth implicit flow leaked an access token in the `/callback` endpoint log. Inspect `/callback` in the Target Browser.',
    artifactName: 'oauth_flow.txt',
    artifactContent: 'Inspect /callback endpoint',
    hints: ['Open the Endpoints list in the Target Browser.', 'Visit `/callback`.', 'Read the leaked token flag.'],
    correctFlag: 'CYBER{04uth_1mpl1c1t_l34k}',
    explanation: 'Use Authorization Code flow with PKCE instead of Implicit flow to prevent token leakage.',
    lab: {
      type: 'browser',
      initialUrl: 'http://oauth.cyberfortress.local/',
      appTitle: 'OAuth2 Provider',
      interactionMode: 'inspector',
      htmlSource: '<div>OAuth2 Ready</div>',
      requestHeaders: { Host: 'oauth.cyberfortress.local' },
      responseHeaders: { Server: 'nginx' },
      cookies: [],
      endpoints: [
        {
          path: '/callback',
          method: 'GET',
          status: 200,
          title: 'OAuth Callback',
          bodyHtml: '<pre>access_token=CYBER{04uth_1mpl1c1t_l34k}&token_type=Bearer</pre>',
          responseHeaders: { 'Content-Type': 'text/plain' }
        }
      ]
    }
  }
];

export const ctfStagesPart1: CtfStageData[] = [
  {
    id: 1,
    title: 'Stage 1: Reconnaissance & OSINT',
    shortTitle: 'Reconnaissance & OSINT',
    category: 'OSINT & Recon',
    difficulty: 'Beginner',
    description: 'Master passive & active intelligence gathering: robots.txt, DNS TXT records, WHOIS, exposed .git/.env files, and metadata OSINT.',
    teamAlignment: 'blue',
    challenges: stage1Challenges
  },
  {
    id: 2,
    title: 'Stage 2: Web Exploitation Basics',
    shortTitle: 'Web Exploitation Basics',
    category: 'Web Exploitation',
    difficulty: 'Beginner',
    description: 'Exploit classic web vulnerabilities including SQL Injection, Reflected XSS, IDOR, Path Traversal, and Cookie/Header tampering.',
    teamAlignment: 'red',
    challenges: stage2Challenges
  },
  {
    id: 3,
    title: 'Stage 3: Cryptography & Ciphers',
    shortTitle: 'Cryptography & Ciphers',
    category: 'Cryptography',
    difficulty: 'Beginner',
    description: 'Crack encodings and classical/modern ciphers: Base64, Hex, Binary, Caesar, XOR keys, and weak-prime RSA.',
    teamAlignment: 'hybrid',
    challenges: stage3Challenges
  },
  {
    id: 4,
    title: 'Stage 4: Network & Packet Forensics',
    shortTitle: 'Network & Packet Forensics',
    category: 'Network Forensics',
    difficulty: 'Intermediate',
    description: 'Analyze packet captures, DNS exfiltration, rogue sockets, ICMP covert channels, ARP spoofing, and IDS logs.',
    teamAlignment: 'blue',
    challenges: stage4Challenges
  },
  {
    id: 5,
    title: 'Stage 5: Authentication & Session Attacks',
    shortTitle: 'Authentication & Session Attacks',
    category: 'Auth & Sessions',
    difficulty: 'Intermediate',
    description: 'Bypass flawed authentication: unsigned JWTs, predictable session IDs, leaked reset tokens, and trusted proxy headers.',
    teamAlignment: 'red',
    challenges: stage5Challenges
  }
];
