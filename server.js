import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";

app.disable("x-powered-by");

// Basic browser security headers (without X-Frame-Options so AI Studio preview iframe works)
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
});

app.use("/assets", express.static(path.join(__dirname, "public", "assets"), { maxAge: "7d" }));

app.get("/firebase-applet-config.json", (_req, res) => {
  res.type("application/json").sendFile(path.join(__dirname, "firebase-applet-config.json"));
});

app.get("/sapev-firebase.js", (_req, res) => {
  res.type("application/javascript").sendFile(path.join(__dirname, "sapev-firebase.js"));
});

app.get("/sapev-geo.js", (_req, res) => {
  res.type("application/javascript").setHeader("Cache-Control", "public, max-age=604800");
  res.sendFile(path.join(__dirname, "sapev-geo.js"));
});

app.get(["/", "/index.html"], (_req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.use((_req, res) => {
  res.status(404).type("text/plain").send("Not Found");
});

app.listen(PORT, HOST, () => {
  console.log(`S.A.Pe.V. server listening on http://${HOST}:${PORT}`);
});
