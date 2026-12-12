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
      return typeof data.event_id === 'number' ? data.event_id : null;
    }
  } catch {
    // Backend offline — fall through to localStorage queue
  }

  try {
    const raw = localStorage.getItem(PENDING_QUEUE_KEY);
    const existing: Array<BackendSocEventPayload & { timestamp: string }> = raw
      ? JSON.parse(raw)
      : [];
    existing.unshift({ ...body, timestamp: new Date().toISOString() });
    localStorage.setItem(PENDING_QUEUE_KEY, JSON.stringify(existing.slice(0, 25)));
  } catch {
    // ignore storage errors
  }

  return null;
}

/**
 * Fetches live security events from the Flask + SQLite backend.
 */
export async function fetchBackendSocEvents(
  limit = 40
): Promise<BackendSocEventRecord[]> {
  try {
    const res = await fetch(`/api/soc/events?limit=${limit}`);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.events) ? data.events : [];
  } catch {
    return [];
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
