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

app.get("/Autorizacion_Ayudante_General.pdf", (req, res) => {
  res.type("application/pdf").setHeader("Cache-Control", "public, max-age=604800");
  if (req.query.download === "1") {
    res.setHeader("Content-Disposition", 'attachment; filename="Autorizacion_Ayudante_General.pdf"');
  }
  res.sendFile(path.join(__dirname, "Autorizacion_Ayudante_General.pdf"));
});

app.get("/firebase-applet-config.json", (_req, res) => {
  res.type("application/json").sendFile(path.join(__dirname, "firebase-applet-config.json"));
});

app.get("/sapev-firebase.js", (_req, res) => {
  res.type("application/javascript").sendFile(path.join(__dirname, "sapev-firebase.js"));
});

app.get("/sapev-portal.js", (_req, res) => {
  res.type("application/javascript").setHeader("Cache-Control", "no-cache");
  res.sendFile(path.join(__dirname, "sapev-portal.js"));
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
  res.sendFile(path.join(__dirname, "index.html"));
});

app.use((_req, res) => {
  res.status(404).type("text/plain").send("Not Found");
});

app.listen(PORT, HOST, () => {
  console.log(`S.A.Pe.V. server listening on http://${HOST}:${PORT}`);
});
