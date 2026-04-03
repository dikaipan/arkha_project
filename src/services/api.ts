export async function getSystemStatus() {
  const res = await fetch('/api/status');
  if (!res.ok) throw new Error('Failed to fetch system status');
  return res.json();
}

export async function getMeshMessages() {
  const res = await fetch('/api/pulse/messages');
  if (!res.ok) throw new Error('Failed to fetch mesh messages');
  return res.json();
}

export async function sendMeshMessage(msg: string) {
  const res = await fetch('/api/pulse/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ msg })
  });
  if (!res.ok) throw new Error('Failed to send mesh message');
  return res.json();
}

export async function getNexusNodes() {
  const res = await fetch('/api/nexus/nodes');
  if (!res.ok) throw new Error('Failed to fetch nexus nodes');
  return res.json();
}

export async function getGridStats() {
  const res = await fetch('/api/grid/stats');
  if (!res.ok) throw new Error('Failed to fetch grid stats');
  return res.json();
}

export async function getSentinelEvents() {
  const res = await fetch('/api/sentinel/events');
  if (!res.ok) throw new Error('Failed to fetch sentinel events');
  return res.json();
}

export async function uploadKnowledge(data: { name: string, size: number, category: string }) {
  const res = await fetch('/api/vault/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error('Failed to upload knowledge');
  return res.json();
}
