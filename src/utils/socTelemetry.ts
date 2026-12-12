export type BackendSeverity = 'Low' | 'Medium' | 'High' | 'Critical';
export type BackendEventStatus = 'Open' | 'Investigating' | 'Reviewed';

export interface BackendSocEventPayload {
  event_type: string;
  severity: BackendSeverity;
  description: string;
  event_status?: BackendEventStatus;
}

export interface BackendSocEventRecord {
  event_id: number;
  event_type: string;
  severity: BackendSeverity;
  description: string;
  event_status: BackendEventStatus;
  timestamp: string;
}

const PENDING_QUEUE_KEY = 'cyberfortress_soc_telemetry_queue_v1';
export const SOC_TELEMETRY_EVENT = 'cyberfortress:soc-event';

type QueuedSocEvent = BackendSocEventPayload & { timestamp: string };

function readPendingQueue(): QueuedSocEvent[] {
  try {
    const raw = localStorage.getItem(PENDING_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writePendingQueue(items: QueuedSocEvent[]): void {
  try {
    if (items.length === 0) {
      localStorage.removeItem(PENDING_QUEUE_KEY);
    } else {
      localStorage.setItem(PENDING_QUEUE_KEY, JSON.stringify(items.slice(0, 40)));
    }
  } catch {
    // ignore storage errors
  }
}

function notifySocListeners(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SOC_TELEMETRY_EVENT));
  }
}

function mapQueuedToRecord(item: QueuedSocEvent, index: number): BackendSocEventRecord {
  return {
    event_id: -(index + 1),
    event_type: item.event_type,
    severity: item.severity,
    description: item.description,
    event_status: item.event_status ?? 'Open',
    timestamp: item.timestamp,
  };
}

/**
 * Dispatches a cross-module security event to the Flask + SQLite SOC backend.
 * Falls back gracefully to localStorage if the backend server is offline.
 */
export async function dispatchSocEvent(
  payload: BackendSocEventPayload
): Promise<number | null> {
  const body = {
    event_type: payload.event_type,
    severity: payload.severity,
    description: payload.description,
    event_status: payload.event_status ?? 'Open',
  };

  try {
    const res = await fetch('/api/soc/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      const data = await res.json();
      notifySocListeners();
      return typeof data.event_id === 'number' ? data.event_id : null;
    }
  } catch {
    // Backend offline — fall through to localStorage queue
  }

  const existing = readPendingQueue();
  existing.unshift({ ...body, timestamp: new Date().toISOString() });
  writePendingQueue(existing);
  notifySocListeners();

  return null;
}

/**
 * Flushes any offline-queued events to the backend when reachable, then fetches
 * live security events from Flask + SQLite merged with any remaining local queue.
 */
export async function fetchBackendSocEvents(
  limit = 100
): Promise<BackendSocEventRecord[]> {
  const pending = readPendingQueue();
  const remaining: QueuedSocEvent[] = [];

  if (pending.length > 0) {
    for (const item of pending) {
      try {
        const res = await fetch('/api/soc/events', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            event_type: item.event_type,
            severity: item.severity,
            description: item.description,
            event_status: item.event_status ?? 'Open',
          }),
        });
        if (!res.ok) {
          remaining.push(item);
        }
      } catch {
        remaining.push(item);
      }
    }
    writePendingQueue(remaining);
  }

  const localFallback = remaining.map(mapQueuedToRecord);

  try {
    const res = await fetch(`/api/soc/events?limit=${limit}`);
    if (!res.ok) return localFallback;
    const data = await res.json();
    const backendEvents: BackendSocEventRecord[] = Array.isArray(data.events)
      ? data.events
      : [];
    return [...localFallback, ...backendEvents];
  } catch {
    return localFallback;
  }
}

/**
 * Updates triage status for a persisted SQLite security event.
 */
export async function updateBackendSocEventStatus(
  eventId: number,
  eventStatus: BackendEventStatus
): Promise<boolean> {
  try {
    const res = await fetch(`/api/soc/events/${eventId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event_status: eventStatus }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
