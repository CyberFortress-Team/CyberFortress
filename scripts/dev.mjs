import { spawn } from 'node:child_process';
import path from 'node:path';
import process from 'node:process';

const rootDir = process.cwd();
const viteBin = path.join(rootDir, 'node_modules', 'vite', 'bin', 'vite.js');

const backend = spawn('python', ['app.py'], {
  cwd: rootDir,
  stdio: 'inherit',
  env: { ...process.env, PYTHONUNBUFFERED: '1' }
});

const frontend = spawn(process.execPath, [viteBin], {
  cwd: rootDir,
  stdio: 'inherit'
});

let shuttingDown = false;

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;

  if (!backend.killed) backend.kill();
  if (!frontend.killed) frontend.kill();
  process.exit(exitCode);
}

backend.on('error', (err) => {
  console.error('[CyberFortress] Failed to start Flask backend (python app.py):', err.message);
  shutdown(1);
});

frontend.on('error', (err) => {
  console.error('[CyberFortress] Failed to start Vite dev server:', err.message);
  shutdown(1);
});

backend.on('exit', (code) => {
  if (!shuttingDown) {
    console.error(`[CyberFortress] Flask backend exited with code ${code ?? 0}`);
    shutdown(code ?? 0);
  }
});

frontend.on('exit', (code) => {
  if (!shuttingDown) {
    shutdown(code ?? 0);
  }
});

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
