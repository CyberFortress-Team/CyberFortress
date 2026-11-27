import { CtfStageData, CtfChallengeData } from '../types/ctf';

const modPow = (base: number, exp: number, mod: number): number => {
  let res = 1;
  let b = base % mod;
  let e = exp;
  while (e > 0) {
    if (e & 1) res = (res * b) % mod;
    b = (b * b) % mod;
    e >>= 1;
  }
  return res;
};

const rsaEncrypt = (text: string, e = 17, n = 3233): string =>
  Array.from(text)
    .map((ch) => modPow(ch.charCodeAt(0), e, n))
    .join(' ');

// ============================================================================
// STAGE 6: LINUX & PRIVILEGE ESCALATION (10 Challenges)
// ============================================================================
const stage6Challenges: CtfChallengeData[] = [
  {
    id: 's6-c1',
    stageId: 6,
    indexInStage: 1,
    title: 'Sudoers NOPASSWD Audit',
    category: 'Linux & PrivEsc',
    difficulty: 'Intermediate',
    points: 170,
    durationSeconds: 900,
    visualizer: 'cube',
    briefing:
      'You have a low-privilege shell on `app-srv-01`. Check what commands your user can run via `sudo -l` and inspect the referenced root script.',
    artifactName: 'privesc_notes.txt',
    artifactContent: 'Run `sudo -l` in the terminal to audit sudo privileges.',
    hints: ['Run `sudo -l` in the terminal.', 'Note the NOPASSWD entry pointing to `/opt/backup.sh`.', 'Read `backup.sh` with `cat backup.sh`.'],
    correctFlag: 'CYBER{sud0_n0p4sswd_4ud1t}',
    explanation: 'Overly permissive NOPASSWD sudo rules allow trivial horizontal or vertical privilege escalation.',
    lab: {
      type: 'terminal',
      hostname: 'app-srv-01',
      username: 'www-data',
      workingDir: '/opt',
      files: {
        'backup.sh': `#!/bin/bash\n# Root backup script\nROOT_KEY="CYBER{sud0_n0p4sswd_4ud1t}"\ntar -czf /tmp/backup.tar.gz /var/www`
      },
      commandOutputs: {
        'sudo -l': `User www-data may run the following commands on app-srv-01:\n    (ALL) NOPASSWD: /opt/backup.sh`,
        sudo: `User www-data may run the following commands on app-srv-01:\n    (ALL) NOPASSWD: /opt/backup.sh`,
        id: 'uid=33(www-data) gid=33(www-data) groups=33(www-data)'
      }
    }
  },
  {
    id: 's6-c2',
    stageId: 6,
    indexInStage: 2,
    title: 'SUID Binary Discovery',
    category: 'Linux & PrivEsc',
    difficulty: 'Intermediate',
    points: 180,
    durationSeconds: 900,
    visualizer: 'cube',
    briefing:
      'Search for unusual SUID binaries on the system using `find / -perm -4000` in the terminal, then inspect the custom binary notes.',
    artifactName: 'suid_scan.txt',
    artifactContent: 'Use `find` to locate SUID binaries.',
    hints: ['Run `find / -perm -4000` in the terminal.', 'Spot the non-standard binary `/usr/local/bin/diag-tool`.', 'Read `diag_notes.txt` with `cat diag_notes.txt`.'],
    correctFlag: 'CYBER{su1d_b1n4ry_3sc4l4t10n}',
    explanation: 'Custom SUID binaries executing with root EUID can be abused if they invoke external commands or leak files.',
    lab: {
      type: 'terminal',
      hostname: 'app-srv-01',
      username: 'dev',
      workingDir: '/home/dev',
      files: {
        'diag_notes.txt': `[diag-tool] SUID root helper\nDebug Flag: CYBER{su1d_b1n4ry_3sc4l4t10n}`
      },
      commandOutputs: {
        find: `/usr/bin/passwd\n/usr/bin/sudo\n/usr/local/bin/diag-tool  <-- Custom SUID! (see diag_notes.txt)`
      }
    }
  },
  {
    id: 's6-c3',
    stageId: 6,
    indexInStage: 3,
    title: 'Cron Job Writable Script',
    category: 'Linux & PrivEsc',
    difficulty: 'Intermediate',
    points: 180,
    durationSeconds: 900,
    visualizer: 'cube',
    briefing:
      'A root cron job runs every minute. Inspect `crontab` in the terminal to find the world-writable script.',
    artifactName: 'crontab',
    artifactContent: 'Check `crontab` file in the current directory.',
    hints: ['Run `ls` and `cat crontab`.', 'Look at the `/usr/local/sbin/cleanup.sh` entry.', 'Run `cat cleanup.sh` to see the embedded secret.'],
    correctFlag: 'CYBER{wr1t4bl3_cr0n_j0b}',
    explanation: 'Root-owned cron jobs executing user-writable scripts allow full root code execution.',
    lab: {
      type: 'terminal',
      hostname: 'cron-node',
      username: 'ops',
      workingDir: '/etc',
      files: {
        crontab: `* * * * * root /usr/local/sbin/cleanup.sh`,
        'cleanup.sh': `#!/bin/bash\n# Writable by group ops!\n# Flag: CYBER{wr1t4bl3_cr0n_j0b}`
      }
    }
  },
  {
    id: 's6-c4',
    stageId: 6,
    indexInStage: 4,
    title: 'Bash History Credential Leak',
    category: 'Linux & PrivEsc',
    difficulty: 'Beginner',
    points: 150,
    durationSeconds: 900,
    visualizer: 'cube',
    briefing:
      'An administrator accidentally typed a secret token on the command line. Inspect `.bash_history` in the terminal.',
    artifactName: '.bash_history',
    artifactContent: 'Inspect `.bash_history` in /home/admin',
    hints: ['Run `ls` to view `.bash_history`.', 'Run `cat .bash_history` or `grep CYBER .bash_history`.', 'Extract the exported token.'],
    correctFlag: 'CYBER{b4sh_h1st0ry_s3cr3t}',
    explanation: 'Shell history files frequently retain plaintext passwords passed via CLI flags or env vars.',
    lab: {
      type: 'terminal',
      hostname: 'bastion-01',
      username: 'admin',
      workingDir: '/home/admin',
      files: {
        '.bash_history': `cd /opt/sentinel\nsystemctl status sentinel\nexport ROOT_TOKEN="CYBER{b4sh_h1st0ry_s3cr3t}"\nclear`
      }
    }
  },
  {
    id: 's6-c5',
    stageId: 6,
    indexInStage: 5,
    title: 'SSH Private Key Exposure',
    category: 'Linux & PrivEsc',
    difficulty: 'Intermediate',
    points: 170,
    durationSeconds: 900,
    visualizer: 'cube',
    briefing:
      'A backup directory contains an unencrypted `id_rsa.bak` key note. Inspect it in the terminal.',
    artifactName: 'id_rsa.bak',
    artifactContent: 'Inspect `id_rsa.bak` in /home/ops',
    hints: ['Run `cat id_rsa.bak`.', 'Read the key comment header.', 'Copy the CYBER{...} flag.'],
    correctFlag: 'CYBER{ssh_pr1v_k3y_3xp0s3d}',
    explanation: 'Private SSH keys without passphrases must be strictly protected with 0600 permissions.',
    lab: {
      type: 'terminal',
      hostname: 'bastion-01',
      username: 'ops',
      workingDir: '/home/ops',
      files: {
        'id_rsa.bak': `-----BEGIN OPENSSH PRIVATE KEY-----\n# Key-ID: CYBER{ssh_pr1v_k3y_3xp0s3d}\nb3BlbnNzaC1rZXktdjEAAAAABG5vbmU...\n-----END OPENSSH PRIVATE KEY-----`
      }
    }
  },
  {
    id: 's6-c6',
    stageId: 6,
    indexInStage: 6,
    title: 'Docker Socket Escape Check',
    category: 'Linux & PrivEsc',
    difficulty: 'Advanced',
    points: 200,
    durationSeconds: 1200,
    visualizer: 'cube',
    briefing:
      'Your user is a member of the `docker` group! Check `id` and inspect `docker_audit.txt` in the terminal.',
    artifactName: 'docker_audit.txt',
    artifactContent: 'Run `id` and `cat docker_audit.txt`.',
    hints: ['Run `id` to verify group membership.', 'Run `cat docker_audit.txt`.', 'Membership in the docker group is equivalent to root access.'],
    correctFlag: 'CYBER{d0ck3r_gr0up_1s_r00t}',
    explanation: 'Users in the docker group can mount the host root filesystem inside a privileged container.',
    lab: {
      type: 'terminal',
      hostname: 'container-host',
      username: 'ci-runner',
      workingDir: '/home/ci-runner',
      files: {
        'docker_audit.txt': `Host /etc/shadow mount verified.\nAudit Flag: CYBER{d0ck3r_gr0up_1s_r00t}`
      },
      commandOutputs: {
        id: 'uid=1001(ci-runner) gid=1001(ci-runner) groups=1001(ci-runner),999(docker)'
      }
    }
  },
  {
    id: 's6-c7',
    stageId: 6,
    indexInStage: 7,
    title: 'World-Writable /etc/passwd Audit',
    category: 'Linux & PrivEsc',
    difficulty: 'Intermediate',
    points: 180,
    durationSeconds: 900,
    visualizer: 'cube',
    briefing:
      'A misconfigured permissions script left `passwd_audit.txt` showing a UID 0 backdoor user. Inspect `passwd_audit.txt`.',
    artifactName: 'passwd_audit.txt',
    artifactContent: 'File: passwd_audit.txt',
    hints: ['Run `cat passwd_audit.txt`.', 'Look for a non-root username with UID `0:0`.', 'The comment field holds the flag.'],
    correctFlag: 'CYBER{u1d_z3r0_b4ckd00r}',
    explanation: 'Any account with UID 0 in /etc/passwd possesses full root privileges.',
    lab: {
      type: 'terminal',
      hostname: 'legacy-lin',
      username: 'auditor',
      workingDir: '/home/auditor',
      files: {
        'passwd_audit.txt': `root:x:0:0:root:/root:/bin/bash\nsyshelper:x:0:0:CYBER{u1d_z3r0_b4ckd00r}:/root:/bin/bash\nnobody:x:65534:65534:nobody:/nonexistent:/usr/sbin/nologin`
      }
    }
  },
  {
    id: 's6-c8',
    stageId: 6,
    indexInStage: 8,
    title: 'PATH Hijacking Vulnerability',
    category: 'Linux & PrivEsc',
    difficulty: 'Advanced',
    points: 190,
    durationSeconds: 1200,
    visualizer: 'cube',
    briefing:
      'A privileged script invokes `tar` without an absolute path (`/usr/bin/tar`). Inspect `service_runner.c` in the terminal.',
    artifactName: 'service_runner.c',
    artifactContent: 'File: service_runner.c',
    hints: ['Run `cat service_runner.c`.', 'Notice `system("tar ...")` relies on `$PATH`.', 'The flag is in the source comment.'],
    correctFlag: 'CYBER{p4th_h1j4ck_r3l4t1v3}',
    explanation: 'Privileged binaries should always use absolute paths when invoking subcommands.',
    lab: {
      type: 'terminal',
      hostname: 'build-srv',
      username: 'dev',
      workingDir: '/home/dev',
      files: {
        'service_runner.c': `#include <stdlib.h>\nint main() {\n  setuid(0);\n  // VULN: relative binary call -> CYBER{p4th_h1j4ck_r3l4t1v3}\n  system("tar -cf /tmp/out.tar /var/log");\n  return 0;\n}`
      }
    }
  },
  {
    id: 's6-c9',
    stageId: 6,
    indexInStage: 9,
    title: 'Environment Variable Secret',
    category: 'Linux & PrivEsc',
    difficulty: 'Beginner',
    points: 150,
    durationSeconds: 900,
    visualizer: 'cube',
    briefing:
      'A systemd unit file stored a database secret in plain environment variables. Inspect `sentinel.service`.',
    artifactName: 'sentinel.service',
    artifactContent: 'File: sentinel.service',
    hints: ['Run `cat sentinel.service`.', 'Look for `Environment=` lines.', 'Extract the flag from `ADMIN_SECRET`.'],
    correctFlag: 'CYBER{syst3md_3nv_s3cr3t}',
    explanation: 'Systemd unit files are often world-readable; secrets should use LoadCredential or secure vaults.',
    lab: {
      type: 'terminal',
      hostname: 'app-srv-02',
      username: 'ops',
      workingDir: '/etc/systemd/system',
      files: {
        'sentinel.service': `[Service]\nExecStart=/usr/bin/sentinel\nEnvironment="ADMIN_SECRET=CYBER{syst3md_3nv_s3cr3t}"`
      }
    }
  },
  {
    id: 's6-c10',
    stageId: 6,
    indexInStage: 10,
    title: 'Capabilities CAP_SETUID',
    category: 'Linux & PrivEsc',
    difficulty: 'Advanced',
    points: 210,
    durationSeconds: 1200,
    visualizer: 'cube',
    briefing:
      'A Python binary was granted `cap_setuid+ep` capabilities. Check `getcap.log` in the terminal to recover the audit flag.',
    artifactName: 'getcap.log',
    artifactContent: 'File: getcap.log',
    hints: ['Run `cat getcap.log`.', 'Check the python3 capability entry.', 'Read the audit flag.'],
    correctFlag: 'CYBER{l1nux_c4p_s3tu1d}',
    explanation: 'Granting cap_setuid to interpreters like python3 allows instant root escalation.',
    lab: {
      type: 'terminal',
      hostname: 'cap-node',
      username: 'analyst',
      workingDir: '/home/analyst',
      files: {
        'getcap.log': `/usr/bin/python3.11 = cap_setuid+ep  # AUDIT: CYBER{l1nux_c4p_s3tu1d}`
      }
    }
  }
];

// ============================================================================
// STAGE 7: DIGITAL FORENSICS & STEGANOGRAPHY (10 Challenges)
// ============================================================================
const stage7Challenges: CtfChallengeData[] = [
  {
    id: 's7-c1',
    stageId: 7,
    indexInStage: 1,
    title: 'Strings in Binary Blob',
    category: 'Digital Forensics',
    difficulty: 'Intermediate',
    points: 160,
    durationSeconds: 1200,
    visualizer: 'cube',
    briefing:
      'A suspicious memory dump `mem_fragment.bin` was recovered. Run `strings mem_fragment.bin` or `grep CYBER mem_fragment.bin` in the terminal.',
    artifactName: 'mem_fragment.bin',
    artifactContent: 'Binary artifact: mem_fragment.bin',
    hints: ['Use `strings mem_fragment.bin` in the terminal.', 'Filter with `grep CYBER mem_fragment.bin`.', 'Copy the extracted flag.'],
    correctFlag: 'CYBER{str1ngs_3xtr4ct3d}',
    explanation: 'The strings utility extracts printable ASCII sequences from raw binary files.',
    lab: {
      type: 'terminal',
      hostname: 'forensics-ws',
      username: 'dfir',
      workingDir: '/cases/case01',
      files: {
        'mem_fragment.bin': `\x00\x01\x7fELF...junk...\nINIT_OK\nCYBER{str1ngs_3xtr4ct3d}\n...end_of_dump\x00`
      }
    }
  },
  {
    id: 's7-c2',
    stageId: 7,
    indexInStage: 2,
    title: 'EXIF GPS & Comment Stego',
    category: 'Digital Forensics',
    difficulty: 'Intermediate',
    points: 170,
    durationSeconds: 1200,
    visualizer: 'cube',
    briefing:
      'An insider hid a secret inside the EXIF metadata of `evidence.jpg`. Run `exiftool evidence.jpg` in the terminal.',
    artifactName: 'evidence.jpg',
    artifactContent: 'Image artifact: evidence.jpg',
    hints: ['Run `exiftool evidence.jpg` in the terminal.', 'Look at the `Comment` or `Artist` tag.', 'Copy the flag.'],
    correctFlag: 'CYBER{3x1f_st3g0_c0mm3nt}',
    explanation: 'EXIF metadata fields can store arbitrary text comments inside JPEG/PNG headers.',
    lab: {
      type: 'terminal',
      hostname: 'forensics-ws',
      username: 'dfir',
      workingDir: '/cases/case02',
      files: {
        'evidence.jpg': `[JPEG HEADER] Comment: CYBER{3x1f_st3g0_c0mm3nt}`
      },
      commandOutputs: {
        exiftool: `File Name: evidence.jpg\nMIME Type: image/jpeg\nImage Size: 1920x1080\nComment: CYBER{3x1f_st3g0_c0mm3nt}`
      }
    }
  },
  {
    id: 's7-c3',
    stageId: 7,
    indexInStage: 3,
    title: 'Base64 PowerShell Script',
    category: 'Digital Forensics',
    difficulty: 'Intermediate',
    points: 180,
    durationSeconds: 1200,
    visualizer: 'cube',
    briefing:
      'Windows Event Log 4104 captured an encoded PowerShell command in `ps_event.log`. Decode the Base64 payload using `base64 -d` in the terminal.',
    artifactName: 'ps_event.log',
    artifactContent: 'File: ps_event.log',
    hints: ['Run `cat ps_event.log` to see the encoded string.', 'Run `base64 -d Q1lCRVJ7cDB3M3JzaDNsTF9kM2MwZDNkfQ==`.', 'Read the decoded flag.'],
    correctFlag: 'CYBER{p0w3rsh3ll_d3c0d3d}',
    explanation: 'Adversaries frequently use Base64-encoded PowerShell commands to evade simple command-line logging.',
    lab: {
      type: 'terminal',
      hostname: 'forensics-ws',
      username: 'dfir',
      workingDir: '/cases/case03',
      files: {
        'ps_event.log': `EventID: 4104\nCommandLine: powershell.exe -EncodedCommand Q1lCRVJ7cDB3M3JzaDNsTF9kM2MwZDNkfQ==`
      }
    }
  },
  {
    id: 's7-c4',
    stageId: 7,
    indexInStage: 4,
    title: 'Deleted File Recovery Note',
    category: 'Digital Forensics',
    difficulty: 'Advanced',
    points: 190,
    durationSeconds: 1200,
    visualizer: 'cube',
    briefing:
      'A disk carving tool recovered an unlinked inode entry in `carved_inodes.txt`. Inspect it to find the flag.',
    artifactName: 'carved_inodes.txt',
    artifactContent: 'File: carved_inodes.txt',
    hints: ['Run `cat carved_inodes.txt`.', 'Look at inode #4098.', 'Extract the recovered secret.'],
    correctFlag: 'CYBER{f1l3_c4rv1ng_1n0d3}',
    explanation: 'Deleting a file only unlinks its directory entry; the underlying data blocks remain until overwritten.',
    lab: {
      type: 'terminal',
      hostname: 'forensics-ws',
      username: 'dfir',
      workingDir: '/cases/case04',
      files: {
        'carved_inodes.txt': `inode #4097: /tmp/cache.tmp (empty)\ninode #4098: /root/.secret_deleted -> CYBER{f1l3_c4rv1ng_1n0d3}`
      }
    }
  },
  {
    id: 's7-c5',
    stageId: 7,
    indexInStage: 5,
    title: 'PNG Appended Archive',
    category: 'Digital Forensics',
    difficulty: 'Advanced',
    points: 200,
    durationSeconds: 1200,
    visualizer: 'cube',
    briefing:
      'Data was appended after the PNG `IEND` chunk in `logo_stego.png`. Run `strings logo_stego.png` to inspect bytes after `IEND`.',
    artifactName: 'logo_stego.png',
    artifactContent: 'File: logo_stego.png',
    hints: ['Run `strings logo_stego.png`.', 'Look below the `IEND` marker.', 'Copy the flag.'],
    correctFlag: 'CYBER{png_13nd_tr41l3r}',
    explanation: 'Image parsers stop reading at the IEND chunk, allowing hidden payloads to be appended.',
    lab: {
      type: 'terminal',
      hostname: 'forensics-ws',
      username: 'dfir',
      workingDir: '/cases/case05',
      files: {
        'logo_stego.png': `IHDR...IDAT...IEND\n[APPENDED_DATA] CYBER{png_13nd_tr41l3r}`
      }
    }
  },
  {
    id: 's7-c6',
    stageId: 7,
    indexInStage: 6,
    title: 'Windows Registry Run Key',
    category: 'Digital Forensics',
    difficulty: 'Intermediate',
    points: 170,
    durationSeconds: 1200,
    visualizer: 'cube',
    briefing:
      'Inspect the exported Registry hive `persistence_reg.txt` to locate the unauthorized Run key entry.',
    artifactName: 'persistence_reg.txt',
    artifactContent: 'File: persistence_reg.txt',
    hints: ['Run `cat persistence_reg.txt`.', 'Check `HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run`.', 'Extract the flag.'],
    correctFlag: 'CYBER{r3g1stry_run_k3y}',
    explanation: 'Registry Run keys are a classic persistence mechanism audited during DFIR triage.',
    lab: {
      type: 'terminal',
      hostname: 'forensics-ws',
      username: 'dfir',
      workingDir: '/cases/case06',
      files: {
        'persistence_reg.txt': `[HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run]\n"OneDrive"="C:\\Program Files\\OneDrive.exe"\n"Updater"="C:\\Users\\Public\\svc.exe --key CYBER{r3g1stry_run_k3y}"`
      }
    }
  },
  {
    id: 's7-c7',
    stageId: 7,
    indexInStage: 7,
    title: 'Zero-Width Unicode Stego',
    category: 'Digital Forensics',
    difficulty: 'Advanced',
    points: 200,
    durationSeconds: 1200,
    visualizer: 'cube',
    briefing:
      'A whistleblower leaked a document `memo_unicode.txt` with hidden metadata lines. Inspect it in the terminal.',
    artifactName: 'memo_unicode.txt',
    artifactContent: 'File: memo_unicode.txt',
    hints: ['Run `cat memo_unicode.txt`.', 'Look at the decoded stego footer.', 'Copy the flag.'],
    correctFlag: 'CYBER{un1c0d3_st3g0_m3m0}',
    explanation: 'Invisible Unicode characters can watermark leaked documents to trace insiders.',
    lab: {
      type: 'terminal',
      hostname: 'forensics-ws',
      username: 'dfir',
      workingDir: '/cases/case07',
      files: {
        'memo_unicode.txt': `CONFIDENTIAL MEMO\nDecoded Zero-Width Watermark: CYBER{un1c0d3_st3g0_m3m0}`
      }
    }
  },
  {
    id: 's7-c8',
    stageId: 7,
    indexInStage: 8,
    title: 'Zip File Header Magic',
    category: 'Digital Forensics',
    difficulty: 'Intermediate',
    points: 170,
    durationSeconds: 1200,
    visualizer: 'cube',
    briefing:
      'A corrupted archive `corrupt.zip` had its magic bytes altered. Inspect `hex_header.txt` in the terminal.',
    artifactName: 'hex_header.txt',
    artifactContent: 'File: hex_header.txt',
    hints: ['Run `cat hex_header.txt`.', 'Standard ZIP magic bytes are `50 4B 03 04` (PK).', 'Read the repaired archive comment flag.'],
    correctFlag: 'CYBER{m4g1c_byt3s_pk_z1p}',
    explanation: 'File signatures (magic bytes) identify true file formats regardless of file extensions.',
    lab: {
      type: 'terminal',
      hostname: 'forensics-ws',
      username: 'dfir',
      workingDir: '/cases/case08',
      files: {
        'hex_header.txt': `Offset 0x00: 00 00 03 04 (Expected 50 4B 03 04)\nRepaired Archive Comment: CYBER{m4g1c_byt3s_pk_z1p}`
      }
    }
  },
  {
    id: 's7-c9',
    stageId: 7,
    indexInStage: 9,
    title: 'Browser History SQLite Dump',
    category: 'Digital Forensics',
    difficulty: 'Intermediate',
    points: 180,
    durationSeconds: 1200,
    visualizer: 'cube',
    briefing:
      'Inspect `places_sqlite.log` from a suspect workstation to see which internal paste URL they visited.',
    artifactName: 'places_sqlite.log',
    artifactContent: 'File: places_sqlite.log',
    hints: ['Run `cat places_sqlite.log`.', 'Check the last visited URL.', 'Extract the flag from the URL query.'],
    correctFlag: 'CYBER{br0ws3r_h1st0ry_p1v0t}',
    explanation: 'Browser SQLite databases preserve visited URLs, timestamps, and download origins.',
    lab: {
      type: 'terminal',
      hostname: 'forensics-ws',
      username: 'dfir',
      workingDir: '/cases/case09',
      files: {
        'places_sqlite.log': `2026-11-26 10:01 https://intranet.local/\n2026-11-26 10:04 https://paste.internal/raw?token=CYBER{br0ws3r_h1st0ry_p1v0t}`
      }
    }
  },
  {
    id: 's7-c10',
    stageId: 7,
    indexInStage: 10,
    title: 'Timestomping MACE Anomaly',
    category: 'Digital Forensics',
    difficulty: 'Advanced',
    points: 210,
    durationSeconds: 1200,
    visualizer: 'cube',
    briefing:
      'An attacker altered `$STANDARD_INFORMATION` timestamps on a binary, but `$FILE_NAME` timestamps exposed the discrepancy. Inspect `mft_triage.log`.',
    artifactName: 'mft_triage.log',
    artifactContent: 'File: mft_triage.log',
    hints: ['Run `cat mft_triage.log`.', 'Compare SI vs FN timestamps.', 'Read the anomaly flag.'],
    correctFlag: 'CYBER{mft_t1m3st0mp_c4ught}',
    explanation: 'Comparing NTFS $STANDARD_INFORMATION and $FILE_NAME attributes reveals timestomping.',
    lab: {
      type: 'terminal',
      hostname: 'forensics-ws',
      username: 'dfir',
      workingDir: '/cases/case10',
      files: {
        'mft_triage.log': `File: payload.dll\n$SI Created: 2019-01-01\n$FN Created: 2026-11-27\nALERT: Timestomping detected -> CYBER{mft_t1m3st0mp_c4ught}`
      }
    }
  }
];

// ============================================================================
// STAGE 8: REVERSE ENGINEERING (10 Challenges)
// ============================================================================
const stage8Challenges: CtfChallengeData[] = [
  {
    id: 's8-c1',
    stageId: 8,
    indexInStage: 1,
    title: 'Hardcoded Serial Check',
    category: 'Reverse Engineering',
    difficulty: 'Intermediate',
    points: 180,
    durationSeconds: 1200,
    visualizer: 'cube',
    briefing:
      'Analyze the decompiled C pseudocode in the Reverse Workbench to find the exact serial string passed to `strcmp`. Test it in the Keygen Input Tester.',
    artifactName: 'crackme1.c',
    artifactContent: 'Inspect the C pseudocode in the Reverse Workbench.',
    hints: ['Look at `strcmp(input, "...")` in the C pseudocode.', 'Copy the expected string `SENTINEL-2026-PRO`.', 'Enter it in the Keygen Input Tester.'],
    correctFlag: 'CYBER{r3v_str1ng_c0mp4r3}',
    explanation: 'Static analysis of string comparisons in binaries immediately reveals hardcoded license keys.',
    lab: {
      type: 'reverse',
      language: 'C Pseudocode',
      pseudocode: `int verify_serial(const char *input) {\n  if (strcmp(input, "SENTINEL-2026-PRO") == 0) {\n    print_flag();\n    return 1;\n  }\n  return 0;\n}`,
      assembly: `lea rsi, [rip + str.SENTINEL_2026_PRO]\nmov rdi, rax\ncall strcmp\ntest eax, eax\njne fail`,
      inputLabel: 'License Serial',
      inputPlaceholder: 'Enter serial key...',
      expectedInputs: ['SENTINEL-2026-PRO'],
      successOutput: '[+] Serial Valid! Flag unlocked: CYBER{r3v_str1ng_c0mp4r3}',
      failureOutput: '[-] Invalid serial. strcmp() returned non-zero.'
    }
  },
  {
    id: 's8-c2',
    stageId: 8,
    indexInStage: 2,
    title: 'Integer Arithmetic Gate',
    category: 'Reverse Engineering',
    difficulty: 'Intermediate',
    points: 190,
    durationSeconds: 1200,
    visualizer: 'cube',
    briefing:
      'The binary checks if `(pin * 3) + 7 == 400`. Solve the equation and enter the valid integer PIN in the Keygen Tester.',
    artifactName: 'math_gate.c',
    artifactContent: '(pin * 3) + 7 == 400',
    hints: ['Subtract 7 from 400 -> 393.', 'Divide 393 by 3 -> 131.', 'Enter `131` in the Keygen Input Tester.'],
    correctFlag: 'CYBER{4r1thm3t1c_r3v3rs3d}',
    explanation: 'Reversing arithmetic constraints involves inverting operations in reverse order.',
    lab: {
      type: 'reverse',
      language: 'C Pseudocode',
      pseudocode: `int check_pin(int pin) {\n  int res = (pin * 3) + 7;\n  if (res == 400) {\n    return 1; // Unlocks flag\n  }\n  return 0;\n}`,
      assembly: `imul eax, edi, 3\nadd eax, 7\ncmp eax, 400\nje unlock_flag`,
      inputLabel: 'Numeric PIN',
      inputPlaceholder: 'Enter integer PIN...',
      expectedInputs: ['131'],
      successOutput: '[+] (131 * 3) + 7 == 400! Flag: CYBER{4r1thm3t1c_r3v3rs3d}',
      failureOutput: '[-] Condition (pin * 3) + 7 == 400 failed.'
    }
  },
  {
    id: 's8-c3',
    stageId: 8,
    indexInStage: 3,
    title: 'Bitwise XOR Keygen',
    category: 'Reverse Engineering',
    difficulty: 'Advanced',
    points: 200,
    durationSeconds: 1200,
    visualizer: 'cube',
    briefing:
      'The function checks `input ^ 0x55 == 0x22` (in decimal: `input ^ 85 == 34`). Find the integer value of `input`.',
    artifactName: 'xor_gate.c',
    artifactContent: 'input ^ 0x55 == 0x22',
    hints: ['XOR is its own inverse: `input = 0x22 ^ 0x55`.', '0x22 (34) ^ 0x55 (85) = 0x77 (119).', 'Enter `119` (or `0x77`).'],
    correctFlag: 'CYBER{x0r_k3yg3n_s0lv3d}',
    explanation: 'Bitwise XOR equations are solved by XORing the target with the constant mask.',
    lab: {
      type: 'reverse',
      language: 'C Pseudocode',
      pseudocode: `int check_magic(int x) {\n  if ((x ^ 0x55) == 0x22) {\n    return 1;\n  }\n  return 0;\n}`,
      assembly: `mov eax, edi\nxor eax, 0x55\ncmp eax, 0x22\nje win`,
      inputLabel: 'Magic Value',
      inputPlaceholder: 'e.g. 119',
      expectedInputs: ['119', '0x77'],
      successOutput: '[+] Magic matched! Flag: CYBER{x0r_k3yg3n_s0lv3d}',
      failureOutput: '[-] (x ^ 0x55) != 0x22'
    }
  },
  {
    id: 's8-c4',
    stageId: 8,
    indexInStage: 4,
    title: 'Length & Prefix Validator',
    category: 'Reverse Engineering',
    difficulty: 'Intermediate',
    points: 180,
    durationSeconds: 1200,
    visualizer: 'cube',
    briefing:
      'Analyze the character-by-character validation in `check_code()` and construct the exact 5-character key.',
    artifactName: 'char_check.c',
    artifactContent: '5-character array validation',
    hints: ['Read each `s[i]` comparison in order.', 's[0]=C, s[1]=F, s[2]=9, s[3]=9, s[4]=X.', 'Enter `CF99X` in the tester.'],
    correctFlag: 'CYBER{ch4r_by_ch4r_r3v}',
    explanation: 'Compilers often unroll short string checks into individual byte comparisons.',
    lab: {
      type: 'reverse',
      language: 'C Pseudocode',
      pseudocode: `bool check_code(const char *s) {\n  if (strlen(s) != 5) return false;\n  return s[0]=='C' && s[1]=='F' && s[2]=='9' && s[3]=='9' && s[4]=='X';\n}`,
      assembly: `cmp byte ptr [rdi], 'C'\ncmp byte ptr [rdi+1], 'F'\ncmp byte ptr [rdi+2], '9'\ncmp byte ptr [rdi+3], '9'\ncmp byte ptr [rdi+4], 'X'`,
      inputLabel: '5-Char Key',
      inputPlaceholder: 'Enter 5-char code...',
      expectedInputs: ['CF99X'],
      successOutput: '[+] Code Validated! Flag: CYBER{ch4r_by_ch4r_r3v}',
      failureOutput: '[-] Character check failed.'
    }
  },
  {
    id: 's8-c5',
    stageId: 8,
    indexInStage: 5,
    title: 'ASCII Sum Checksum',
    category: 'Reverse Engineering',
    difficulty: 'Advanced',
    points: 200,
    durationSeconds: 1200,
    visualizer: 'cube',
    briefing:
      'The binary sums the ASCII values of a 3-letter uppercase string and checks `sum == 198`. Since `A`=65, `B`=66, `C`=67 (`65+66+67=198`), enter `ABC` (or any 3-char sum=198, e.g. `BBB`).',
    artifactName: 'checksum.c',
    artifactContent: 's[0] + s[1] + s[2] == 198',
    hints: ['ASCII `A` is 65, `B` is 66, `C` is 67.', '65 + 66 + 67 = 198.', 'Enter `ABC` in the Keygen Tester.'],
    correctFlag: 'CYBER{4sc11_sum_k3yg3n}',
    explanation: 'Weak checksum license checks allow multiple valid colliding keys.',
    lab: {
      type: 'reverse',
      language: 'C Pseudocode',
      pseudocode: `int check_sum(const char *s) {\n  if (strlen(s) != 3) return 0;\n  int sum = s[0] + s[1] + s[2];\n  return sum == 198;\n}`,
      assembly: `movzx eax, byte ptr [rdi]\nadd al, byte ptr [rdi+1]\nadd al, byte ptr [rdi+2]\ncmp eax, 198`,
      inputLabel: '3-Char Checksum String',
      inputPlaceholder: 'Enter 3 characters...',
      expectedInputs: ['ABC', 'BBB', 'CBA'],
      successOutput: '[+] Checksum 198 matched! Flag: CYBER{4sc11_sum_k3yg3n}',
      failureOutput: '[-] Sum != 198 or length != 3.'
    }
  },
  {
    id: 's8-c6',
    stageId: 8,
    indexInStage: 6,
    title: 'x86 Register Trace',
    category: 'Reverse Engineering',
    difficulty: 'Advanced',
    points: 210,
    durationSeconds: 1200,
    visualizer: 'cube',
    briefing:
      'Trace the x86_64 instructions: `mov eax, 10; shl eax, 2; add eax, 2; cmp edi, eax`. What value of `edi` satisfies the comparison?',
    artifactName: 'trace.asm',
    artifactContent: 'mov eax, 10; shl eax, 2; add eax, 2',
    hints: ['`shl eax, 2` multiplies 10 by 4 -> 40.', '`add eax, 2` gives 42.', 'Enter `42` in the tester.'],
    correctFlag: 'CYBER{x86_sh1ft_tr4c3}',
    explanation: 'Left-shifting by n bits is equivalent to multiplying by 2^n.',
    lab: {
      type: 'reverse',
      language: 'x86_64 Assembly',
      pseudocode: `int trace_fn(int edi) {\n  int eax = (10 << 2) + 2;\n  return edi == eax;\n}`,
      assembly: `mov eax, 10\nshl eax, 2\nadd eax, 2\ncmp edi, eax\nje success`,
      inputLabel: 'Register EDI Value',
      inputPlaceholder: 'Enter integer...',
      expectedInputs: ['42'],
      successOutput: '[+] EDI == 42! Flag: CYBER{x86_sh1ft_tr4c3}',
      failureOutput: '[-] EDI did not match EAX.'
    }
  },
  {
    id: 's8-c7',
    stageId: 8,
    indexInStage: 7,
    title: 'Reversed String Password',
    category: 'Reverse Engineering',
    difficulty: 'Intermediate',
    points: 180,
    durationSeconds: 1200,
    visualizer: 'cube',
    briefing:
      'The function reverses your input before comparing it to `"SSERTROF"`. What input passes the check?',
    artifactName: 'rev_str.c',
    artifactContent: 'reverse(input) == "SSERTROF"',
    hints: ['Reverse the string `"SSERTROF"` character by character.', 'S-S-E-R-T-R-O-F reversed is `FORTRESS`.', 'Enter `FORTRESS` in the tester.'],
    correctFlag: 'CYBER{str1ng_r3v3rs3_p4ss}',
    explanation: 'String reversal obfuscation is easily spotted in decompiled loops.',
    lab: {
      type: 'reverse',
      language: 'C Pseudocode',
      pseudocode: `int check_rev(char *input) {\n  char *r = strrev(input);\n  return strcmp(r, "SSERTROF") == 0;\n}`,
      assembly: `call strrev\nlea rsi, [rip + str.SSERTROF]\ncall strcmp`,
      inputLabel: 'Password',
      inputPlaceholder: 'Enter password...',
      expectedInputs: ['FORTRESS'],
      successOutput: '[+] Reversed string matched! Flag: CYBER{str1ng_r3v3rs3_p4ss}',
      failureOutput: '[-] Mismatch after reversal.'
    }
  },
  {
    id: 's8-c8',
    stageId: 8,
    indexInStage: 8,
    title: 'Modulo Trap Condition',
    category: 'Reverse Engineering',
    difficulty: 'Advanced',
    points: 200,
    durationSeconds: 1200,
    visualizer: 'cube',
    briefing:
      'Find an integer `n > 50` such that `n % 7 == 0` AND `n % 10 == 6` (e.g., `56`).',
    artifactName: 'mod_trap.c',
    artifactContent: 'n > 50 && n % 7 == 0 && n % 10 == 6',
    hints: ['Multiples of 7 above 50: 56, 63, 70...', 'Check 56 % 10 -> 6!', 'Enter `56` in the tester.'],
    correctFlag: 'CYBER{m0dul0_c0nstr41nt_s0lv3d}',
    explanation: 'Symbolic execution tools like angr solve multi-modulo constraints automatically.',
    lab: {
      type: 'reverse',
      language: 'C Pseudocode',
      pseudocode: `bool check_num(int n) {\n  return (n > 50) && (n % 7 == 0) && (n % 10 == 6);\n}`,
      assembly: `cmp edi, 50\njle fail\n; idiv 7 == 0 and idiv 10 == 6`,
      inputLabel: 'Integer n',
      inputPlaceholder: 'Enter integer...',
      expectedInputs: ['56', '126'],
      successOutput: '[+] Constraints satisfied! Flag: CYBER{m0dul0_c0nstr41nt_s0lv3d}',
      failureOutput: '[-] Constraint failed.'
    }
  },
  {
    id: 's8-c9',
    stageId: 8,
    indexInStage: 9,
    title: 'Anti-Debug Flag Bypass',
    category: 'Reverse Engineering',
    difficulty: 'Advanced',
    points: 210,
    durationSeconds: 1200,
    visualizer: 'cube',
    briefing:
      'The binary checks `ptrace(PTRACE_TRACEME)` and requires `"NOPTRACE"` as the override env token.',
    artifactName: 'antidebug.c',
    artifactContent: 'Override token check in binary',
    hints: ['Read the fallback `strcmp(env, ...)` check.', 'The override token is `NOPTRACE`.', 'Enter `NOPTRACE` in the tester.'],
    correctFlag: 'CYBER{4nt1_d3bug_byp4ss3d}',
    explanation: 'Anti-debugging checks like ptrace can be patched or bypassed via environment inspection.',
    lab: {
      type: 'reverse',
      language: 'C Pseudocode',
      pseudocode: `int main() {\n  if (strcmp(getenv("DBG_TOKEN"), "NOPTRACE") == 0) {\n    unlock();\n  }\n}`,
      assembly: `lea rdi, [rip + str.DBG_TOKEN]\ncall getenv\nlea rsi, [rip + str.NOPTRACE]\ncall strcmp`,
      inputLabel: 'DBG_TOKEN Value',
      inputPlaceholder: 'Enter token...',
      expectedInputs: ['NOPTRACE'],
      successOutput: '[+] Anti-debug bypassed! Flag: CYBER{4nt1_d3bug_byp4ss3d}',
      failureOutput: '[-] Debugger detected / invalid token.'
    }
  },
  {
    id: 's8-c10',
    stageId: 8,
    indexInStage: 10,
    title: 'Stack Canary Value',
    category: 'Reverse Engineering',
    difficulty: 'Expert',
    points: 230,
    durationSeconds: 1200,
    visualizer: 'cube',
    briefing:
      'Identify the magic hex canary `0xDEADBEEF` checked before returning from `vuln_func()`.',
    artifactName: 'canary.c',
    artifactContent: 'canary == 0xDEADBEEF',
    hints: ['Read the hex constant in `if (canary == 0xDEADBEEF)`.', 'Enter `0xDEADBEEF` in the tester.', 'Case-insensitive hex works.'],
    correctFlag: 'CYBER{st4ck_c4n4ry_0xdeadbeef}',
    explanation: 'Stack canaries protect return addresses by verifying a secret value before function return.',
    lab: {
      type: 'reverse',
      language: 'C Pseudocode',
      pseudocode: `void check_canary(unsigned int canary) {\n  if (canary == 0xDEADBEEF) {\n    print_flag();\n  }\n}`,
      assembly: `cmp edi, 0xdeadbeef\nje print_flag`,
      inputLabel: 'Hex Canary',
      inputPlaceholder: '0x...',
      expectedInputs: ['0xDEADBEEF', '0xdeadbeef', 'DEADBEEF'],
      successOutput: '[+] Canary intact! Flag: CYBER{st4ck_c4n4ry_0xdeadbeef}',
      failureOutput: '[-] *** stack smashing detected ***'
    }
  }
];

// ============================================================================
// STAGE 9: API & CLOUD SECURITY (10 Challenges)
// ============================================================================
const stage9Challenges: CtfChallengeData[] = [
  {
    id: 's9-c1',
    stageId: 9,
    indexInStage: 1,
    title: 'Cloud Metadata SSRF',
    category: 'API & Cloud',
    difficulty: 'Advanced',
    points: 200,
    durationSeconds: 1200,
    visualizer: 'server',
    briefing:
      'An image-fetcher API `/fetch?url=...` is vulnerable to SSRF. Query the cloud instance metadata endpoint `/fetch?url=http://169.254.169.254/latest/meta-data/iam` in the Target Browser.',
    artifactName: 'ssrf_target.txt',
    artifactContent: 'Endpoint: /fetch?url=http://169.254.169.254/latest/meta-data/iam',
    hints: ['Open the Endpoints list in the Target Browser.', 'Click the SSRF `/fetch?url=http://169.254.169.254/...` endpoint.', 'Extract the IAM credential flag.'],
    correctFlag: 'CYBER{ssrf_cl0ud_m3t4d4t4}',
    explanation: 'IMDSv2 (requiring session tokens) mitigates SSRF attacks against cloud metadata endpoints.',
    lab: {
      type: 'browser',
      initialUrl: 'http://cloud-api.cyberfortress.local/',
      appTitle: 'Cloud Image Fetcher',
      interactionMode: 'inspector',
      htmlSource: '<div>POST /fetch?url=https://example.com/img.png</div>',
      requestHeaders: { Host: 'cloud-api.cyberfortress.local' },
      responseHeaders: { Server: 'AWS-ALB' },
      cookies: [],
      endpoints: [
        {
          path: '/fetch?url=http://169.254.169.254/latest/meta-data/iam',
          method: 'GET',
          status: 200,
          title: 'IMDSv1 IAM Role',
          bodyHtml: '<pre>{"Role":"SentinelAdmin","SecretAccessKey":"CYBER{ssrf_cl0ud_m3t4d4t4}"}</pre>',
          responseHeaders: { 'Content-Type': 'application/json' }
        }
      ]
    }
  },
  {
    id: 's9-c2',
    stageId: 9,
    indexInStage: 2,
    title: 'Public S3 Bucket Listing',
    category: 'API & Cloud',
    difficulty: 'Intermediate',
    points: 170,
    durationSeconds: 1200,
    visualizer: 'server',
    briefing:
      'An S3 bucket `cyberfortress-backups` has public `s3:ListBucket` enabled. Inspect `/s3/cyberfortress-backups` in the Target Browser.',
    artifactName: 's3_url.txt',
    artifactContent: 'Endpoint: /s3/cyberfortress-backups',
    hints: ['Check the Endpoints list in the Target Browser.', 'Open `/s3/cyberfortress-backups`.', 'Read the exposed backup key.'],
    correctFlag: 'CYBER{publ1c_s3_buck3t_l1st}',
    explanation: 'Block Public Access settings should be enforced at the cloud account level.',
    lab: {
      type: 'browser',
      initialUrl: 'http://s3.cyberfortress.local/',
      appTitle: 'Cloud Storage Browser',
      interactionMode: 'inspector',
      htmlSource: '<div>S3 Gateway</div>',
      requestHeaders: { Host: 's3.cyberfortress.local' },
      responseHeaders: { Server: 'AmazonS3' },
      cookies: [],
      endpoints: [
        {
          path: '/s3/cyberfortress-backups',
          method: 'GET',
          status: 200,
          title: 'ListBucketResult',
          bodyHtml: '<pre>&lt;Key&gt;secrets/prod_flag.txt&lt;/Key&gt;\nContent: CYBER{publ1c_s3_buck3t_l1st}</pre>',
          responseHeaders: { 'Content-Type': 'application/xml' }
        }
      ]
    }
  },
  {
    id: 's9-c3',
    stageId: 9,
    indexInStage: 3,
    title: 'GraphQL Introspection Leak',
    category: 'API & Cloud',
    difficulty: 'Advanced',
    points: 200,
    durationSeconds: 1200,
    visualizer: 'server',
    briefing:
      'GraphQL introspection is enabled in production! Inspect `/graphql?query=__schema` in the Target Browser.',
    artifactName: 'graphql_scope.txt',
    artifactContent: 'Endpoint: /graphql?query=__schema',
    hints: ['Check the Endpoints list in the Target Browser.', 'Visit `/graphql?query=__schema`.', 'Find the hidden admin query field.'],
    correctFlag: 'CYBER{gr4phql_1ntr0sp3ct10n}',
    explanation: 'Disable GraphQL introspection in production and enforce field-level authorization.',
    lab: {
      type: 'browser',
      initialUrl: 'http://api.cyberfortress.local/graphql',
      appTitle: 'GraphQL API Explorer',
      interactionMode: 'inspector',
      htmlSource: '<div>GraphQL Endpoint Ready</div>',
      requestHeaders: { Host: 'api.cyberfortress.local' },
      responseHeaders: { Server: 'Apollo' },
      cookies: [],
      endpoints: [
        {
          path: '/graphql?query=__schema',
          method: 'GET',
          status: 200,
          title: 'GraphQL Schema',
          bodyHtml: '<pre>{"types":["User","Order","InternalFlag: CYBER{gr4phql_1ntr0sp3ct10n}"]}</pre>',
          responseHeaders: { 'Content-Type': 'application/json' }
        }
      ]
    }
  },
  {
    id: 's9-c4',
    stageId: 9,
    indexInStage: 4,
    title: 'BOLA / API Object Enumeration',
    category: 'API & Cloud',
    difficulty: 'Intermediate',
    points: 180,
    durationSeconds: 1200,
    visualizer: 'server',
    briefing:
      'Broken Object Level Authorization (BOLA) on `/api/v1/invoices/100` lets you fetch invoice `1`. Change the URL to `/api/v1/invoices/1`.',
    artifactName: 'bola_note.txt',
    artifactContent: 'Target: /api/v1/invoices/1',
    hints: ['Check the Endpoints list or edit the URL bar.', 'Request `/api/v1/invoices/1`.', 'Read the executive invoice note.'],
    correctFlag: 'CYBER{b0l4_4p1_1nv01c3_1}',
    explanation: 'BOLA (OWASP API1) is mitigated by verifying resource ownership on every API call.',
    lab: {
      type: 'browser',
      initialUrl: 'http://billing.cyberfortress.local/api/v1/invoices/100',
      appTitle: 'Billing REST API',
      interactionMode: 'profile',
      htmlSource: '<pre>{"invoice_id":100,"amount":"$49.00"}</pre>',
      requestHeaders: { Host: 'billing.cyberfortress.local' },
      responseHeaders: { Server: 'Kong' },
      cookies: [],
      endpoints: [
        {
          path: '/api/v1/invoices/1',
          method: 'GET',
          status: 200,
          title: 'Invoice #1',
          bodyHtml: '<pre>{"invoice_id":1,"note":"CYBER{b0l4_4p1_1nv01c3_1}"}</pre>',
          responseHeaders: { 'Content-Type': 'application/json' }
        }
      ]
    }
  },
  {
    id: 's9-c5',
    stageId: 9,
    indexInStage: 5,
    title: 'Swagger / OpenAPI Exposure',
    category: 'API & Cloud',
    difficulty: 'Intermediate',
    points: 170,
    durationSeconds: 1200,
    visualizer: 'server',
    briefing:
      'An internal `/swagger.json` spec was left publicly accessible, documenting a secret maintenance key.',
    artifactName: 'swagger_path.txt',
    artifactContent: 'Check /swagger.json',
    hints: ['Visit `/swagger.json` in the Target Browser.', 'Read the API key example in the spec.', 'Copy the flag.'],
    correctFlag: 'CYBER{sw4gg3r_sp3c_3xp0s3d}',
    explanation: 'Restrict OpenAPI/Swagger documentation to authenticated internal networks.',
    lab: {
      type: 'browser',
      initialUrl: 'http://dev-api.cyberfortress.local/',
      appTitle: 'Developer API',
      interactionMode: 'inspector',
      htmlSource: '<div>API v2</div>',
      requestHeaders: { Host: 'dev-api.cyberfortress.local' },
      responseHeaders: { Server: 'FastAPI' },
      cookies: [],
      endpoints: [
        {
          path: '/swagger.json',
          method: 'GET',
          status: 200,
          title: 'OpenAPI Spec',
          bodyHtml: '<pre>{"openapi":"3.1.0","x-internal-key":"CYBER{sw4gg3r_sp3c_3xp0s3d}"}</pre>',
          responseHeaders: { 'Content-Type': 'application/json' }
        }
      ]
    }
  },
  {
    id: 's9-c6',
    stageId: 9,
    indexInStage: 6,
    title: 'Kubernetes Secret Manifest',
    category: 'API & Cloud',
    difficulty: 'Advanced',
    points: 190,
    durationSeconds: 1200,
    visualizer: 'cube',
    briefing:
      'A Kubernetes Secret YAML `k8s_secret.yaml` was committed to a pod volume. Decode the Base64 secret value using the terminal.',
    artifactName: 'k8s_secret.yaml',
    artifactContent: 'File: k8s_secret.yaml',
    hints: ['Run `cat k8s_secret.yaml`.', 'Kubernetes Secrets are only Base64-encoded, not encrypted.', 'Run `base64 -d Q1lCRVJ7azhzX3MzY3JldF9iNjR9`.'],
    correctFlag: 'CYBER{k8s_s3cret_b64}',
    explanation: 'Enable etcd encryption at rest and RBAC restrictions for Kubernetes Secrets.',
    lab: {
      type: 'terminal',
      hostname: 'k8s-pod-01',
      username: 'app',
      workingDir: '/app',
      files: {
        'k8s_secret.yaml': `apiVersion: v1\nkind: Secret\nmetadata:\n  name: sentinel-creds\ndata:\n  flag: Q1lCRVJ7azhzX3MzY3JldF9iNjR9`
      }
    }
  },
  {
    id: 's9-c7',
    stageId: 9,
    indexInStage: 7,
    title: 'CORS Wildcard Misconfig',
    category: 'API & Cloud',
    difficulty: 'Intermediate',
    points: 180,
    durationSeconds: 1200,
    visualizer: 'server',
    briefing:
      'The API reflects `Access-Control-Allow-Origin: *` alongside `Access-Control-Allow-Credentials: true` and leaks a debug token in headers.',
    artifactName: 'cors_check.txt',
    artifactContent: 'Inspect HTTP Response Headers',
    hints: ['Open HTTP Headers in the Target Browser.', 'Check `Access-Control-Allow-Origin` and `X-CORS-Audit`.', 'Copy the flag.'],
    correctFlag: 'CYBER{c0rs_w1ldc4rd_l34k}',
    explanation: 'Never combine wildcard origins or reflected untrusted origins with credentials.',
    lab: {
      type: 'browser',
      initialUrl: 'http://cors-api.cyberfortress.local/v1/profile',
      appTitle: 'CORS Test API',
      interactionMode: 'inspector',
      htmlSource: '<div>CORS Misconfigured</div>',
      requestHeaders: { Host: 'cors-api.cyberfortress.local', Origin: 'https://evil.attacker' },
      responseHeaders: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': 'true',
        'X-CORS-Audit': 'CYBER{c0rs_w1ldc4rd_l34k}'
      },
      cookies: []
    }
  },
  {
    id: 's9-c8',
    stageId: 9,
    indexInStage: 8,
    title: 'AWS IAM Policy Wildcard',
    category: 'API & Cloud',
    difficulty: 'Intermediate',
    points: 180,
    durationSeconds: 1200,
    visualizer: 'cube',
    briefing:
      'Audit `iam_policy.json` in the terminal to find the overly permissive `"Action": "*"` statement.',
    artifactName: 'iam_policy.json',
    artifactContent: 'File: iam_policy.json',
    hints: ['Run `cat iam_policy.json`.', 'Check the `Sid` or `Condition` comment.', 'Extract the flag.'],
    correctFlag: 'CYBER{14m_l34st_pr1v1l3g3}',
    explanation: 'Follow least-privilege principles instead of granting Action:* on Resource:*.',
    lab: {
      type: 'terminal',
      hostname: 'cloud-audit',
      username: 'secops',
      workingDir: '/audit',
      files: {
        'iam_policy.json': `{\n  "Version": "2012-10-17",\n  "Statement": [{\n    "Sid": "CYBER{14m_l34st_pr1v1l3g3}",\n    "Effect": "Allow",\n    "Action": "*",\n    "Resource": "*"\n  }]\n}`
      }
    }
  },
  {
    id: 's9-c9',
    stageId: 9,
    indexInStage: 9,
    title: 'Rate Limit Bypass Header',
    category: 'API & Cloud',
    difficulty: 'Advanced',
    points: 200,
    durationSeconds: 1200,
    visualizer: 'server',
    briefing:
      'The API rate-limiter trusts `X-Originating-IP: 10.0.0.1` to exempt internal services. Set that header in the Target Browser.',
    artifactName: 'ratelimit.txt',
    artifactContent: 'Header: X-Originating-IP: 10.0.0.1',
    hints: ['Open HTTP Headers in the Target Browser.', 'Set `X-Originating-IP` to `10.0.0.1`.', 'Send request.'],
    correctFlag: 'CYBER{r4t3_l1m1t_byp4ss_1p}',
    explanation: 'Rate limiters must key on the actual TCP peer IP, not spoofable client headers.',
    lab: {
      type: 'browser',
      initialUrl: 'http://otp-api.cyberfortress.local/verify',
      appTitle: 'OTP Rate Limiter',
      interactionMode: 'inspector',
      htmlSource: '<div>429 Too Many Requests</div>',
      requestHeaders: { Host: 'otp-api.cyberfortress.local', 'X-Originating-IP': '198.51.100.2' },
      responseHeaders: { Server: 'CloudGateway' },
      cookies: [],
      trigger: {
        matchType: 'header_tamper',
        matchPattern: 'x-originating-ip=10.0.0.1',
        successBanner: 'Rate Limit Bypassed!',
        successBody: 'Internal Bypass Flag: CYBER{r4t3_l1m1t_byp4ss_1p}',
        failureBody: '429 Too Many Requests'
      }
    }
  },
  {
    id: 's9-c10',
    stageId: 9,
    indexInStage: 10,
    title: 'CI/CD Pipeline Env Leak',
    category: 'API & Cloud',
    difficulty: 'Advanced',
    points: 210,
    durationSeconds: 1200,
    visualizer: 'cube',
    briefing:
      'A CI/CD runner printed masked-less secrets in `build_output.log`. Inspect the log in the terminal.',
    artifactName: 'build_output.log',
    artifactContent: 'File: build_output.log',
    hints: ['Run `cat build_output.log` or `grep CYBER build_output.log`.', 'Check the deploy step.', 'Copy the flag.'],
    correctFlag: 'CYBER{c1cd_p1p3l1n3_l34k}',
    explanation: 'Always mask secrets in CI/CD logs and use OIDC short-lived tokens.',
    lab: {
      type: 'terminal',
      hostname: 'ci-runner-04',
      username: 'runner',
      workingDir: '/builds',
      files: {
        'build_output.log': `[STEP 1] npm ci\n[STEP 2] Deploying with DEPLOY_KEY=CYBER{c1cd_p1p3l1n3_l34k}\n[DONE] Build 402`
      }
    }
  }
];

// ============================================================================
// STAGE 10: RED-VS-BLUE FINAL BOSS GAUNTLET (10 Challenges)
// ============================================================================
const stage10Challenges: CtfChallengeData[] = [
  {
    id: 's10-c1',
    stageId: 10,
    indexInStage: 1,
    title: 'Boss I: Incident Triage Log',
    category: 'Red vs Blue',
    difficulty: 'Expert',
    points: 250,
    durationSeconds: 1200,
    visualizer: 'server',
    briefing:
      'Red Team breached the perimeter! Correlate `siem_timeline.log` in the terminal to identify the initial access vector flag.',
    artifactName: 'siem_timeline.log',
    artifactContent: 'File: siem_timeline.log',
    hints: ['Run `cat siem_timeline.log`.', 'Find the CRITICAL initial access event.', 'Copy the flag.'],
    correctFlag: 'CYBER{b0ss_1_1n1t14l_4cc3ss}',
    explanation: 'Rapid timeline correlation is essential for containing active intrusions.',
    lab: {
      type: 'terminal',
      hostname: 'sentinel-siem',
      username: 'ir-lead',
      workingDir: '/incidents/red-clash',
      files: {
        'siem_timeline.log': `02:14:01 [INFO] Normal TLS traffic\n02:15:33 [CRITICAL] Initial Access: SQLi -> Webshell | Tag: CYBER{b0ss_1_1n1t14l_4cc3ss}`
      }
    }
  },
  {
    id: 's10-c2',
    stageId: 10,
    indexInStage: 2,
    title: 'Boss II: Vault SQLi + Admin',
    category: 'Red vs Blue',
    difficulty: 'Expert',
    points: 250,
    durationSeconds: 1200,
    visualizer: 'server',
    briefing:
      'Breach the Red-vs-Blue command vault login at `command-vault.cyberfortress.local/login` using SQL injection.',
    artifactName: 'vault_sqli.txt',
    artifactContent: 'Target: command-vault.cyberfortress.local/login',
    hints: ['Use the Login form in the Target Browser.', "Enter `' OR 1=1 --` as the username.", 'Submit to capture the vault flag.'],
    correctFlag: 'CYBER{b0ss_2_v4ult_br34ch}',
    explanation: 'Parameterized queries completely eliminate SQL injection.',
    lab: {
      type: 'browser',
      initialUrl: 'http://command-vault.cyberfortress.local/login',
      appTitle: 'Command Vault Auth',
      interactionMode: 'login',
      htmlSource: '<form><input name="username"/><input name="password"/></form>',
      requestHeaders: { Host: 'command-vault.cyberfortress.local' },
      responseHeaders: { Server: 'Sentinel-Core' },
      cookies: [],
      trigger: {
        matchType: 'login_sqli',
        matchPattern: "' or ",
        successBanner: 'Command Vault Breached!',
        successBody: 'Master Flag: CYBER{b0ss_2_v4ult_br34ch}',
        failureBody: 'Access Denied.'
      }
    }
  },
  {
    id: 's10-c3',
    stageId: 10,
    indexInStage: 3,
    title: 'Boss III: XOR C2 Config',
    category: 'Red vs Blue',
    difficulty: 'Expert',
    points: 250,
    durationSeconds: 1200,
    visualizer: 'lock',
    briefing:
      'Decrypt the Red Team C2 configuration payload using repeating-key XOR with key `BLUE` in the Crypto Workbench.',
    artifactName: 'c2_cfg.hex',
    artifactContent: Array.from('CYBER{b0ss_3_c2_d3crypt3d}')
      .map((c, i) => (c.charCodeAt(0) ^ 'BLUE'.charCodeAt(i % 4)).toString(16).padStart(2, '0'))
      .join(''),
    hints: ['Open the XOR tool in the Crypto Workbench.', 'Enter `BLUE` as the key.', 'Decrypt the hex stream.'],
    correctFlag: 'CYBER{b0ss_3_c2_d3crypt3d}',
    explanation: 'Decrypting adversary C2 configs reveals infrastructure and kill-switches.',
    lab: {
      type: 'crypto',
      cipherType: 'xor',
      ciphertext: Array.from('CYBER{b0ss_3_c2_d3crypt3d}')
        .map((c, i) => (c.charCodeAt(0) ^ 'BLUE'.charCodeAt(i % 4)).toString(16).padStart(2, '0'))
        .join(''),
      parameters: { Key: 'BLUE' },
      defaultTool: 'xor'
    }
  },
  {
    id: 's10-c4',
    stageId: 10,
    indexInStage: 4,
    title: 'Boss IV: Kill-Switch Keygen',
    category: 'Red vs Blue',
    difficulty: 'Expert',
    points: 260,
    durationSeconds: 1200,
    visualizer: 'cube',
    briefing:
      'Reverse engineer the malware kill-switch check `(code * 2) - 10 == 1990` in the Reverse Workbench to neutralize the worm.',
    artifactName: 'killswitch.c',
    artifactContent: '(code * 2) - 10 == 1990',
    hints: ['Add 10 to 1990 -> 2000.', 'Divide 2000 by 2 -> 1000.', 'Enter `1000` in the Keygen Tester.'],
    correctFlag: 'CYBER{b0ss_4_k1llsw1tch_1000}',
    explanation: 'Reverse engineering malware kill-switches allows defenders to halt propagation.',
    lab: {
      type: 'reverse',
      language: 'C Pseudocode',
      pseudocode: `int activate_killswitch(int code) {\n  if ((code * 2) - 10 == 1990) {\n    halt_worm();\n    return 1;\n  }\n  return 0;\n}`,
      assembly: `imul eax, edi, 2\nsub eax, 10\ncmp eax, 1990\nje halt_worm`,
      inputLabel: 'Kill-Switch Code',
      inputPlaceholder: 'Enter integer...',
      expectedInputs: ['1000'],
      successOutput: '[+] Worm Neutralized! Flag: CYBER{b0ss_4_k1llsw1tch_1000}',
      failureOutput: '[-] Kill-switch code rejected.'
    }
  },
  {
    id: 's10-c5',
    stageId: 10,
    indexInStage: 5,
    title: 'Boss V: JWT Sovereign Override',
    category: 'Red vs Blue',
    difficulty: 'Expert',
    points: 260,
    durationSeconds: 1200,
    visualizer: 'lock',
    briefing:
      'Escalate your JWT `clearance` claim from `tier1` to `sovereign` in the Target Browser.',
    artifactName: 'jwt_sovereign.txt',
    artifactContent: 'Set JWT clearance -> sovereign',
    hints: ['Open Cookies / JWT Inspector.', 'Change `"clearance": "tier1"` to `"clearance": "sovereign"`.', 'Apply JWT changes.'],
    correctFlag: 'CYBER{b0ss_5_jwt_s0v3r31gn}',
    explanation: 'Always enforce asymmetric RS256/EdDSA signature verification on critical tokens.',
    lab: {
      type: 'browser',
      initialUrl: 'http://sovereign.cyberfortress.local/core',
      appTitle: 'Sovereign Core',
      interactionMode: 'inspector',
      htmlSource: '<div>Clearance: tier1</div>',
      requestHeaders: { Host: 'sovereign.cyberfortress.local' },
      responseHeaders: { Server: 'Envoy' },
      cookies: [{ name: 'sov_jwt', value: 'eyJhbGciOiJub25lIn0.eyJjbGVhcmFuY2UiOiJ0aWVyMSJ9.' }],
      jwtPayload: { user: 'defender', clearance: 'tier1' },
      trigger: {
        matchType: 'jwt_tamper',
        matchPattern: 'clearance=sovereign',
        successBanner: 'Sovereign Clearance Granted!',
        successBody: 'Core Flag: CYBER{b0ss_5_jwt_s0v3r31gn}',
        failureBody: 'Insufficient clearance.'
      }
    }
  },
  {
    id: 's10-c6',
    stageId: 10,
    indexInStage: 6,
    title: 'Boss VI: Lateral Movement PCAP',
    category: 'Red vs Blue',
    difficulty: 'Expert',
    points: 260,
    durationSeconds: 1200,
    visualizer: 'server',
    briefing:
      'Trace SMB lateral movement in `smb_lateral.log` via the terminal or Packet Inspector.',
    artifactName: 'smb_lateral.log',
    artifactContent: 'File: smb_lateral.log',
    hints: ['Run `cat smb_lateral.log` or view Packet Inspector.', 'Inspect the PsExec service creation packet.', 'Copy the flag.'],
    correctFlag: 'CYBER{b0ss_6_l4t3r4l_smb}',
    explanation: 'Monitoring SMB ADMIN$ shares and remote service creation detects lateral movement.',
    lab: {
      type: 'terminal',
      hostname: 'sentinel-siem',
      username: 'ir-lead',
      workingDir: '/incidents/red-clash',
      files: {
        'smb_lateral.log': `10.0.10.5 -> 10.0.10.99 SMB2 Tree Connect \\\\10.0.10.99\\ADMIN$ | Flag: CYBER{b0ss_6_l4t3r4l_smb}`
      },
      packetsOrLogs: [
        {
          id: 'smb-1',
          timestamp: '03:00:12.441',
          source: '10.0.10.5',
          dest: '10.0.10.99:445',
          protocol: 'SMB2',
          info: 'Tree Connect Request Tree: \\\\10.0.10.99\\ADMIN$',
          payload: 'CYBER{b0ss_6_l4t3r4l_smb}'
        }
      ]
    }
  },
  {
    id: 's10-c7',
    stageId: 10,
    indexInStage: 7,
    title: 'Boss VII: Cloud IAM Pivot',
    category: 'Red vs Blue',
    difficulty: 'Expert',
    points: 270,
    durationSeconds: 1200,
    visualizer: 'server',
    briefing:
      'Query the internal cloud metadata endpoint `/latest/user-data` in the Target Browser to uncover the bootstrap flag.',
    artifactName: 'cloud_pivot.txt',
    artifactContent: 'Endpoint: /latest/user-data',
    hints: ['Open Endpoints in the Target Browser.', 'Visit `/latest/user-data`.', 'Copy the flag.'],
    correctFlag: 'CYBER{b0ss_7_cl0ud_us3rd4t4}',
    explanation: 'EC2 user-data scripts often contain sensitive bootstrap tokens if not scrubbed.',
    lab: {
      type: 'browser',
      initialUrl: 'http://169-sim.cyberfortress.local/',
      appTitle: 'Cloud Metadata Sim',
      interactionMode: 'inspector',
      htmlSource: '<div>Metadata Service</div>',
      requestHeaders: { Host: '169-sim.cyberfortress.local' },
      responseHeaders: { Server: 'IMDS' },
      cookies: [],
      endpoints: [
        {
          path: '/latest/user-data',
          method: 'GET',
          status: 200,
          title: 'Instance User Data',
          bodyHtml: '<pre>#!/bin/bash\nexport BOOTSTRAP_FLAG="CYBER{b0ss_7_cl0ud_us3rd4t4}"</pre>',
          responseHeaders: { 'Content-Type': 'text/plain' }
        }
      ]
    }
  },
  {
    id: 's10-c8',
    stageId: 10,
    indexInStage: 8,
    title: 'Boss VIII: Memory Forensics YARA',
    category: 'Red vs Blue',
    difficulty: 'Expert',
    points: 270,
    durationSeconds: 1200,
    visualizer: 'cube',
    briefing:
      'Run `grep CYBER proc_mem.dmp` in the terminal to locate the injected reflective DLL signature.',
    artifactName: 'proc_mem.dmp',
    artifactContent: 'File: proc_mem.dmp',
    hints: ['Run `grep CYBER proc_mem.dmp` or `strings proc_mem.dmp`.', 'Extract the signature flag.', 'Submit it below.'],
    correctFlag: 'CYBER{b0ss_8_y4r4_m3m_h1t}',
    explanation: 'YARA memory scanning detects fileless payloads injected into legitimate processes.',
    lab: {
      type: 'terminal',
      hostname: 'sentinel-siem',
      username: 'ir-lead',
      workingDir: '/incidents/red-clash',
      files: {
        'proc_mem.dmp': `MZ\x90\x00...[YARA_MATCH: ReflectiveLoader] -> CYBER{b0ss_8_y4r4_m3m_h1t}`
      }
    }
  },
  {
    id: 's10-c9',
    stageId: 10,
    indexInStage: 9,
    title: 'Boss IX: Multi-Stage RSA',
    category: 'Red vs Blue',
    difficulty: 'Expert',
    points: 280,
    durationSeconds: 1200,
    visualizer: 'lock',
    briefing:
      'Decrypt the final Red Team RSA transmission using `p=61`, `q=53`, `e=17` in the Crypto Workbench RSA Solver.',
    artifactName: 'boss_rsa.txt',
    artifactContent: 'p=61, q=53, e=17',
    hints: ['Open the RSA Solver tab in the Crypto Workbench.', 'Use p=61, q=53, e=17.', 'Click Decrypt RSA to reveal the flag.'],
    correctFlag: 'CYBER{b0ss_9_rs4_cr4ck}',
    explanation: 'Weak RSA parameters compromise confidentiality regardless of higher-level protocols.',
    lab: {
      type: 'crypto',
      cipherType: 'rsa',
      ciphertext: rsaEncrypt('CYBER{b0ss_9_rs4_cr4ck}', 17, 3233),
      parameters: { p: '61', q: '53', e: '17', n: '3233' },
      defaultTool: 'rsa'
    }
  },
  {
    id: 's10-c10',
    stageId: 10,
    indexInStage: 10,
    title: 'Boss X: CyberFortress Sovereign Flag',
    category: 'Red vs Blue',
    difficulty: 'Expert',
    points: 300,
    durationSeconds: 1200,
    visualizer: 'cube',
    briefing:
      'Final Gauntlet! Analyze the Sentinel Defense Core assembly/pseudocode and enter the master activation phrase `"CYBERFORTRESS-ZERO-TRUST"` to claim the Sovereign Crown.',
    artifactName: 'sovereign_core.c',
    artifactContent: 'Master Activation Check',
    hints: ['Inspect the C pseudocode in the Reverse Workbench.', 'Find the `strcmp` target string.', 'Enter `CYBERFORTRESS-ZERO-TRUST` in the Keygen Tester.'],
    correctFlag: 'CYBER{s3nt1n3l_s0v3r31gn_v1ct0ry}',
    explanation: 'True cyber resilience combines offensive understanding with defensive engineering.',
    lab: {
      type: 'reverse',
      language: 'C Pseudocode',
      pseudocode: `int activate_sentinel(const char *phrase) {\n  if (strcmp(phrase, "CYBERFORTRESS-ZERO-TRUST") == 0) {\n    emit_sovereign_flag();\n    return 1;\n  }\n  return 0;\n}`,
      assembly: `lea rsi, [rip + str.CYBERFORTRESS_ZERO_TRUST]\ncall strcmp\ntest eax, eax\nje emit_sovereign_flag`,
      inputLabel: 'Master Activation Phrase',
      inputPlaceholder: 'Enter activation phrase...',
      expectedInputs: ['CYBERFORTRESS-ZERO-TRUST'],
      successOutput: '[+] SOVEREIGN DEFENSE ONLINE! Flag: CYBER{s3nt1n3l_s0v3r31gn_v1ct0ry}',
      failureOutput: '[-] Activation phrase invalid.'
    }
  }
];

export const ctfStagesPart2: CtfStageData[] = [
  {
    id: 6,
    title: 'Stage 6: Linux & Privilege Escalation',
    shortTitle: 'Linux & Privilege Escalation',
    category: 'Linux & PrivEsc',
    difficulty: 'Intermediate',
    description: 'Audit Linux hosts for sudoers misconfigurations, SUID binaries, writable cron jobs, docker socket escapes, and Linux capabilities.',
    teamAlignment: 'red',
    challenges: stage6Challenges
  },
  {
    id: 7,
    title: 'Stage 7: Digital Forensics & Steganography',
    shortTitle: 'Digital Forensics & Stego',
    category: 'Digital Forensics',
    difficulty: 'Advanced',
    description: 'Investigate memory dumps, EXIF metadata, encoded PowerShell logs, NTFS MFT timestomping, and file-carved artifacts.',
    teamAlignment: 'blue',
    challenges: stage7Challenges
  },
  {
    id: 8,
    title: 'Stage 8: Reverse Engineering',
    shortTitle: 'Reverse Engineering',
    category: 'Reverse Engineering',
    difficulty: 'Advanced',
    description: 'Deconstruct C pseudocode and x86_64 assembly to solve crackmes, XOR keygens, checksums, and stack canary checks.',
    teamAlignment: 'hybrid',
    challenges: stage8Challenges
  },
  {
    id: 9,
    title: 'Stage 9: API & Cloud Security',
    shortTitle: 'API & Cloud Security',
    category: 'API & Cloud',
    difficulty: 'Advanced',
    description: 'Exploit and defend cloud & API targets: IMDS SSRF, public S3 buckets, GraphQL introspection, BOLA, and Kubernetes Secrets.',
    teamAlignment: 'red',
    challenges: stage9Challenges
  },
  {
    id: 10,
    title: 'Stage 10: Red-vs-Blue Final Boss Gauntlet',
    shortTitle: 'Red-vs-Blue Final Boss',
    category: 'Red vs Blue',
    difficulty: 'Expert',
    description: 'Full-spectrum Red-vs-Blue gauntlet combining SIEM triage, SQLi, C2 decryption, malware kill-switches, and cloud defense.',
    teamAlignment: 'hybrid',
    challenges: stage10Challenges
  }
];
