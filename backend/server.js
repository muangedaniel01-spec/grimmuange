import express from "express";
import { fileURLToPath } from "url";

const app = express();
const cache = new Map();
app.use(express.static(fileURLToPath(new URL("../frontend", import.meta.url))));

async function github(path) {
  const res = await fetch(`https://api.github.com/repos/${path}`);
  if (!res.ok) throw new Error(`GitHub said ${res.status}. Is the repo public and not empty?`);
  return res.json();
}

app.get("/api/city/:owner/:repo", async (req, res) => {
  const repo = `${encodeURIComponent(req.params.owner)}/${encodeURIComponent(req.params.repo)}`;
  const hit = cache.get(repo);
  if (hit && Date.now() - hit.time < 300000) return res.json(hit.files);
  try {
    const tree = await github(`${repo}/git/trees/HEAD?recursive=1`);
    const commits = await github(`${repo}/commits?per_page=10`);
    const details = await Promise.all(commits.map(c => github(`${repo}/commits/${c.sha}`)));
    const recent = new Set(details.flatMap(d => d.files.map(f => f.filename)));
    const files = tree.tree
      .filter(f => f.type === "blob")
      .slice(0, 600)
      .map(f => ({ path: f.path, size: f.size, recent: recent.has(f.path) }));
    cache.set(repo, { time: Date.now(), files });
    res.json(files);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`GitPulse on http://localhost:${PORT}`));