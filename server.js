import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";

app.disable("x-powered-by");

const CSP_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://www.gstatic.com https://cdnjs.cloudflare.com https://www.google.com https://www.recaptcha.net",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https://www.gstatic.com",
  "connect-src 'self' blob: https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://www.gstatic.com https://www.google.com https://www.recaptcha.net",
  "frame-src 'self' blob: https://www.google.com https://www.recaptcha.net https://*.firebaseapp.com",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "media-src 'self' data: blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

// Browser security headers (without X-Frame-Options/frame-ancestors so AI Studio preview iframe works)
app.use((req, res, next) => {
  const isHttps = req.secure || String(req.headers["x-forwarded-proto"] || "").toLowerCase().startsWith("https");
  if (isHttps) {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  res.setHeader("Content-Security-Policy", CSP_POLICY);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
  res.setHeader("X-Permitted-Cross-Domain-Policies", "none");
  next();
});

app.use("/assets", express.static(path.join(__dirname, "public", "assets"), { maxAge: "7d" }));

app.get("/Autorizacion_Ayudante_General.pdf", (req, res) => {
  res.type("application/pdf").setHeader("Cache-Control", "public, max-age=604800");
  if (req.query.download === "1") {
    res.setHeader("Content-Disposition", 'attachment; filename="Autorizacion_Ayudante_General.pdf"');
  }
  res.sendFile(path.join(__dirname, "Autorizacion_Ayudante_General.pdf"));
});

app.get("/firebase-applet-config.json", (_req, res) => {
  res.type("application/json").setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.setHeader("Pragma", "no-cache");
  res.sendFile(path.join(__dirname, "firebase-applet-config.json"));
});

app.get("/sapev-firebase.js", (_req, res) => {
  res.type("application/javascript").setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.setHeader("Pragma", "no-cache");
  res.sendFile(path.join(__dirname, "sapev-firebase.js"));
});

app.get("/sapev-portal.js", (_req, res) => {
  res.type("application/javascript").setHeader("Cache-Control", "no-cache");
  res.sendFile(path.join(__dirname, "sapev-portal.js"));
});

app.get("/sapev-i18n.js", (_req, res) => {
  res.type("application/javascript").setHeader("Cache-Control", "no-cache");
  res.sendFile(path.join(__dirname, "sapev-i18n.js"));
});

app.get("/sapev-geo.js", (_req, res) => {
  res.type("application/javascript").setHeader("Cache-Control", "public, max-age=604800");
  res.sendFile(path.join(__dirname, "sapev-geo.js"));
});

app.get("/sapev-flags.js", (_req, res) => {
  res.type("application/javascript").setHeader("Cache-Control", "public, max-age=604800");
  res.sendFile(path.join(__dirname, "sapev-flags.js"));
});

app.get("/manifest.webmanifest", (_req, res) => {
  res.type("application/manifest+json").setHeader("Cache-Control", "public, max-age=3600");
  res.sendFile(path.join(__dirname, "manifest.webmanifest"));
});

app.get("/sw.js", (_req, res) => {
  res.type("application/javascript").setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
  res.sendFile(path.join(__dirname, "sw.js"));
});

app.get("/favicon.ico", (_req, res) => {
  res.type("image/png").setHeader("Cache-Control", "public, max-age=604800");
  res.sendFile(path.join(__dirname, "icon-192.png"));
});

for (const iconFile of ["icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"]) {
  app.get(`/${iconFile}`, (_req, res) => {
    res.type("image/png").setHeader("Cache-Control", "public, max-age=604800");
    res.sendFile(path.join(__dirname, iconFile));
  });
}

app.get(["/", "/index.html"], (_req, res) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.setHeader("Pragma", "no-cache");
  res.sendFile(path.join(__dirname, "index.html"));
});

app.use((_req, res) => {
  res.status(404).type("text/plain").send("Not Found");
});

const server = app.listen(PORT, HOST, () => {
  console.log(`S.A.Pe.V. server listening on http://${HOST}:${PORT}`);
});

server.on("error", (err) => {
  if (err && err.code === "EADDRINUSE") {
    console.error(`Port ${PORT} is already in use on ${HOST}. Exiting cleanly so the old instance isn't duplicated.`);
    process.exit(1);
  }
  console.error("Server error:", err);
  process.exit(1);
});

const shutdown = () => {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 2000).unref();
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
