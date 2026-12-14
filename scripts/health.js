import fs from "node:fs";
import https from "node:https";
import http from "node:http";
const tls = process.env.ENABLE_HTTPS !== "false";
const options = {
  hostname: "127.0.0.1",
  port: process.env.PORT || 8443,
  path: "/readyz",
  timeout: 3000,
};
if (tls) {
  options.ca = fs.readFileSync(
    process.env.HEALTH_CA_PATH ||
      process.env.TLS_CERT_PATH ||
      (process.env.DATA_DIR || ".data") + "/tls/dev.crt",
  );
  options.servername = process.env.HEALTH_TLS_NAME || "localhost";
}
(tls ? https : http)
  .get(options, (r) => {
    r.resume();
    process.exitCode = r.statusCode === 200 ? 0 : 1;
  })
  .on("error", () => process.exit(1))
  .on("timeout", () => process.exit(1));
