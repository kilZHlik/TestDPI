import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import net from "net";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  console.log("Starting SpoofDPI Server...");
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Mock SpoofDPI State
  let isRunning = false;
  let logs: { timestamp: string; message: string; type: "info" | "error" | "debug" }[] = [];
  let config = {
    defaultFakeTtl: 24,
    dnsAddr: "8.8.8.8:53",
    dnsCache: false,
    dnsMode: "https",
    dnsHttpsUrl: "https://dns.google/dns-query",
    dnsQtype: "ipv4",
    dnsTimeout: 5,
    httpsFakeCount: 0,
    httpsFakePacket: "",
    httpsDisorder: true,
    httpsSplitMode: "random",
    httpsSkip: false,
    httpsChunkSize: 196,
    udpFakeCount: 0,
    udpFakePacket: "",
    udpIdleTimeout: 25000,
    listenIp: "127.0.0.1",
    listenPort: 8080,
    logLevel: "info",
    tcpTimeout: 10,
    
    mode: "vpn",
    splitTunnelMode: "all",
    selectedApps: [],
    language: "ru",
  };

  const addLog = (message: string, type: "info" | "error" | "debug" = "info") => {
    const log = {
      timestamp: new Date().toLocaleTimeString('ru-RU'),
      message,
      type,
    };
    logs.push(log);
    if (logs.length > 200) logs.shift();
  };

  // API Routes
  const apiRouter = express.Router();

  apiRouter.use((req, res, next) => {
    console.log(`API Request: ${req.method} ${req.url}`);
    res.setHeader("Content-Type", "application/json");
    next();
  });

  apiRouter.get("/status", (req, res) => {
    res.json({ isRunning, config });
  });

  apiRouter.post("/toggle", (req, res) => {
    isRunning = !isRunning;
    if (isRunning) {
      const { spoofdpiCmd } = req.body;
      if (spoofdpiCmd) {
        addLog(spoofdpiCmd, "debug");
        addLog(`App exclusion: com.testdpi`, "debug");
      } else {
        addLog("Starting SpoofDPI service...");
        addLog(`Mode: ${config.mode}`);
        addLog("DPI test activated", "debug");
      }
    } else {
      addLog("Stopping SpoofDPI service...");
      addLog("Service stopped.");
    }
    res.json({ isRunning });
  });

  apiRouter.post("/config", (req, res) => {
    config = { ...config, ...req.body };
    addLog(`Configuration updated: ${JSON.stringify(req.body)}`, "debug");
    res.json(config);
  });

  apiRouter.get("/logs", (req, res) => {
    res.json(logs);
  });

  apiRouter.post("/logs/clear", (req, res) => {
    logs = [];
    res.json({ status: "ok" });
  });

  apiRouter.get("/check-port/:port", (req, res) => {
    const port = parseInt(req.params.port);
    
    if (isNaN(port) || port < 1 || port > 65535) {
      return res.status(400).json({ error: "Invalid port" });
    }

    const server = net.createServer();

    const cleanup = () => {
      server.removeAllListeners('error');
      server.removeAllListeners('listening');
    };

    server.once('error', (err: any) => {
      cleanup();
      if (err.code === 'EADDRINUSE') {
        res.json({ available: false });
      } else {
        res.json({ available: true });
      }
    });

    server.once('listening', () => {
      cleanup();
      server.close();
      res.json({ available: true });
    });

    try {
      server.listen(port, '0.0.0.0');
    } catch (e) {
      cleanup();
      res.json({ available: false });
    }
  });

  apiRouter.all("*", (req, res) => {
    res.status(404).json({ error: "API route not found", path: req.originalUrl });
  });

  // Mount API router BEFORE Vite or static middleware
  app.use("/api", apiRouter);

  // Fallback for any other /api/* requests to ensure they never return HTML
  app.use("/api/*", (req, res) => {
    res.status(404).json({ error: "API endpoint not found", path: req.originalUrl });
  });

  // Simulated traffic logs
  setInterval(() => {
    if (isRunning) {
      const sites = ["google.com", "youtube.com", "facebook.com", "twitter.com", "github.com"];
      const site = sites[Math.floor(Math.random() * sites.length)];
      const actions = ["DPI test for", "Packet fragmentation for", "Fake data injection for"];
      const action = actions[Math.floor(Math.random() * actions.length)];
      addLog(`${action} ${site}`, Math.random() > 0.1 ? "info" : "debug");
    }
  }, 3000);

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    // Start listening BEFORE Vite initialization so API routes are available immediately
    const server = app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on http://localhost:${PORT} (API ready, initializing Vite...)`);
    });

    try {
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: "spa",
      });
      app.use(vite.middlewares);
      console.log("Vite middleware initialized.");
    } catch (e) {
      console.error("Failed to initialize Vite:", e);
    }
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  }
}

startServer();
