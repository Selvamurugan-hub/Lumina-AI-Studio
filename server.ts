import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import Database from "better-sqlite3";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Database setup
const db = new Database("lumina.db");
db.exec(`
  CREATE TABLE IF NOT EXISTS gallery (
    id TEXT PRIMARY KEY,
    url TEXT NOT NULL,
    prompt TEXT NOT NULL,
    timestamp INTEGER NOT NULL
  )
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // API routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", message: "Lumina API is active" });
  });

  app.get("/api/gallery", (req, res) => {
    const images = db.prepare("SELECT * FROM gallery ORDER BY timestamp DESC").all();
    res.json(images);
  });

  app.post("/api/gallery", (req, res) => {
    const { id, url, prompt, timestamp } = req.body;
    try {
      db.prepare("INSERT INTO gallery (id, url, prompt, timestamp) VALUES (?, ?, ?, ?)")
        .run(id, url, prompt, timestamp);
      res.status(201).json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to save image" });
    }
  });

  app.delete("/api/gallery/:id", (req, res) => {
    const { id } = req.params;
    db.prepare("DELETE FROM gallery WHERE id = ?").run(id);
    res.json({ success: true });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Lumina Server running on http://localhost:${PORT}`);
  });
}

startServer();
