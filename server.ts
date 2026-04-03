import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // --- API ROUTES ---

  // System Status API
  app.get("/api/status", (req, res) => {
    res.json({
      online: true,
      uptime: process.uptime(),
      load: Math.floor(Math.random() * 20) + 30,
      latency: Math.floor(Math.random() * 10) + 5,
      battery: 88,
      node: "ARKHA-01-JKT",
      meshNodes: 12,
      storage: {
        used: 1.2,
        total: 2.0,
        unit: "TB"
      }
    });
  });

  // Nexus (Network) API
  let nexusNodes = [
    { id: 'ARKHA-01', status: 'ONLINE', type: 'GATEWAY', signal: 98, lastSeen: 'NOW' },
    { id: 'ARKHA-02', status: 'ONLINE', type: 'RELAY', signal: 85, lastSeen: '2m ago' },
    { id: 'ARKHA-03', status: 'OFFLINE', type: 'END-NODE', signal: 0, lastSeen: '1h ago' },
    { id: 'RELAY-ALPHA', status: 'ONLINE', type: 'RELAY', signal: 92, lastSeen: 'NOW' },
  ];

  app.get("/api/nexus/nodes", (req, res) => {
    res.json(nexusNodes);
  });

  // Grid (Energy) API
  app.get("/api/grid/stats", (req, res) => {
    res.json({
      solar: 420 + Math.floor(Math.random() * 50),
      battery: 88,
      load: 120 + Math.floor(Math.random() * 20),
      efficiency: 94.2,
      history: Array.from({ length: 24 }).map((_, i) => ({
        time: `${i}:00`,
        input: 300 + Math.random() * 200,
        output: 100 + Math.random() * 50
      }))
    });
  });

  // Sentinel (Security) API
  let securityEvents = [
    { id: 1, type: 'MOTION', location: 'PERIMETER NORTH', time: '12:04', severity: 'LOW', label: 'Motion detected in Sector 7' },
    { id: 2, type: 'PERSON', location: 'MAIN GATE', time: '11:58', severity: 'MEDIUM', label: 'Unidentified person at gate' },
    { id: 3, type: 'VEHICLE', location: 'ACCESS ROAD', time: '11:45', severity: 'LOW', label: 'Vehicle approaching base' },
  ];

  // Simulate new events
  setInterval(() => {
    const types = ['MOTION', 'PERSON', 'VEHICLE', 'ANOMALY'];
    const locations = ['PERIMETER NORTH', 'MAIN GATE', 'ACCESS ROAD', 'ROOFTOP', 'STORAGE B'];
    const labels = [
      'Motion detected in Sector 7',
      'Unidentified person at gate',
      'Vehicle approaching base',
      'Thermal anomaly detected',
      'Door sensor triggered'
    ];
    
    const newEvent = {
      id: Date.now(),
      type: types[Math.floor(Math.random() * types.length)],
      location: locations[Math.floor(Math.random() * locations.length)],
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      severity: Math.random() > 0.8 ? 'MEDIUM' : 'LOW',
      label: labels[Math.floor(Math.random() * labels.length)]
    };
    
    securityEvents = [newEvent, ...securityEvents].slice(0, 10);
  }, 30000); // New event every 30 seconds

  app.get("/api/sentinel/events", (req, res) => {
    res.json(securityEvents);
  });

  // Vault (Knowledge) API
  app.post("/api/vault/upload", (req, res) => {
    // Simulate processing delay
    setTimeout(() => {
      res.json({
        success: true,
        blockId: Math.random().toString(16).substring(2, 10).toUpperCase(),
        timestamp: new Date().toISOString()
      });
    }, 1000);
  });

  // Pulse (Mesh) Messages API
  let meshMessages = [
    { from: 'ARKHA-02', msg: 'Solar output normalized. Battery at 92%.', time: '12:04' },
    { from: 'RELAY-ALPHA', msg: 'Weather alert: Heavy rain expected in 2 hours.', time: '11:58' },
    { from: 'ARKHA-07', msg: 'Patrol complete. No anomalies detected in Sector 4.', time: '11:45' },
  ];

  app.get("/api/pulse/messages", (req, res) => {
    res.json(meshMessages);
  });

  app.post("/api/pulse/send", (req, res) => {
    const { msg } = req.body;
    const newMessage = {
      from: "OPERATOR",
      msg,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    meshMessages = [newMessage, ...meshMessages].slice(0, 20);
    res.json({ success: true, message: newMessage });
  });

  // AI Simulation (Proxy or Local Logic)
  // ─── OLLAMA LOCAL LLM PROXY ───
  // Proxies requests to Ollama running on localhost:11434
  // Supports streaming SSE — compatible with OpenAI API format
  const OLLAMA_BASE = process.env.OLLAMA_HOST || 'http://localhost:11434';

  // Check if Ollama is running
  app.get("/api/ai/status", async (req, res) => {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 2000);
      const r = await fetch(`${OLLAMA_BASE}/api/tags`, { signal: controller.signal });
      clearTimeout(timeout);
      if (r.ok) {
        const data = await r.json() as { models: Array<{ name: string; size: number }> };
        res.json({
          available: true,
          models: data.models || [],
          host: OLLAMA_BASE
        });
      } else {
        res.json({ available: false, reason: `Ollama returned ${r.status}` });
      }
    } catch (e: any) {
      res.json({ available: false, reason: e?.message || 'Ollama not running' });
    }
  });

  // Proxy chat to Ollama with streaming
  app.post("/api/ai/chat", async (req, res) => {
    const { model = "llama3.2:3b", messages, stream = true, system } = req.body;

    // Build Ollama request
    const ollamaMessages = system
      ? [{ role: "system", content: system }, ...messages]
      : messages;

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);

      const ollamaRes = await fetch(`${OLLAMA_BASE}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          messages: ollamaMessages,
          stream: true,
          options: {
            temperature: 0.7,
            num_ctx: 4096,
            num_predict: 1024,
          }
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!ollamaRes.ok || !ollamaRes.body) {
        throw new Error(`Ollama error: ${ollamaRes.status}`);
      }

      // Stream Ollama response as SSE to frontend
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("Access-Control-Allow-Origin", "*");

      const reader = ollamaRes.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n").filter(Boolean);
        for (const line of lines) {
          try {
            const parsed = JSON.parse(line) as {
              message?: { content?: string };
              done?: boolean;
            };
            if (parsed.message?.content) {
              // Send as SSE compatible with frontend
              res.write(`data: ${JSON.stringify({ text: parsed.message.content })}\n\n`);
            }
            if (parsed.done) {
              res.write("data: [DONE]\n\n");
              res.end();
              return;
            }
          } catch { /* skip malformed */ }
        }
      }
      res.write("data: [DONE]\n\n");
      res.end();
    } catch (e: any) {
      res.status(503).json({ error: "Ollama not available", detail: e?.message });
    }
  });

  // List available Ollama models
  app.get("/api/ai/models", async (req, res) => {
    try {
      const r = await fetch(`${OLLAMA_BASE}/api/tags`);
      if (r.ok) {
        const data = await r.json() as { models: Array<{ name: string }> };
        res.json(data.models || []);
      } else {
        res.json([]);
      }
    } catch { res.json([]); }
  });


  // ─── TILE SERVER: serve local offline tiles ───
  // Tiles stored in: ./tiles/{layer}/{z}/{x}/{y}.png
  // Supports layers: osm, hot, topo
  // Returns 204 (transparent) if tile not found — Leaflet handles gracefully
  const tilesPath = path.join(__dirname, 'tiles');
  
  app.get('/tiles/:layer/:z/:x/:y.png', (req, res) => {
    const { layer, z, x, y } = req.params;
    // Sanitize params — only allow numbers and known layer names
    if (!/^[a-z]+$/.test(layer) || !/^\d+$/.test(z) || !/^\d+$/.test(x) || !/^\d+$/.test(y)) {
      return res.status(400).end();
    }
    const tilePath = path.join(tilesPath, layer, z, x, `${y}.png`);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(tilePath, (err) => {
      if (err) {
        // Tile not downloaded yet — return 1x1 transparent PNG
        const transparentPng = Buffer.from(
          'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVQI12NgAAIABQ' +
          'AABjkB6QAAAABJRU5ErkJggg==', 'base64'
        );
        res.setHeader('Content-Type', 'image/png');
        res.status(200).send(transparentPng);
      }
    });
  });

  // Tile stats endpoint — let frontend know what's cached
  app.get('/api/tiles/stats', async (req, res) => {
    const fs = await import('fs');
    const stats: Record<string, number> = {};
    const layers = ['osm', 'hot', 'topo'];
    for (const layer of layers) {
      const layerPath = path.join(tilesPath, layer);
      try {
        let count = 0;
        const countFiles = (dir: string) => {
          if (!fs.existsSync(dir)) return;
          const items = fs.readdirSync(dir);
          for (const item of items) {
            const full = path.join(dir, item);
            if (fs.statSync(full).isDirectory()) countFiles(full);
            else if (item.endsWith('.png')) count++;
          }
        };
        countFiles(layerPath);
        stats[layer] = count;
      } catch { stats[layer] = 0; }
    }
    res.json({ stats, tilesDir: tilesPath });
  });

  // --- VITE MIDDLEWARE ---

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`ARKHA Server running on http://localhost:${PORT}`);
  });
}

startServer();
