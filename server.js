import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";

app.disable("x-powered-by");

app.get("/firebase-applet-config.json", (_req, res) => {
  res.type("application/json").sendFile(path.join(__dirname, "firebase-applet-config.json"));
});

app.get("/sapev-firebase.js", (_req, res) => {
  res.type("application/javascript").sendFile(path.join(__dirname, "sapev-firebase.js"));
});

app.get("/sapev-client.js", (_req, res) => {
  res.type("application/javascript").sendFile(path.join(__dirname, "sapev-client.js"));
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
