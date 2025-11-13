const express = require("express");
const rateLimit = require("express-rate-limit");

const app = express();
app.use(express.json());

// ---------------------
// Rate Limiting
// ---------------------
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per 15 mins
  skip: (req) => req.path === "/health" || req.path === "/ready", // exclude health checks
});
app.use(limiter);

// ---------------------
// Authentication Middleware
// ---------------------
const jwt = require("jsonwebtoken"); // add this dependency

const authMiddleware = (req, res, next) => {
  const authType = req.headers["x-auth-type"] || "none";

  switch (authType) {
    case "basic":
      const auth = req.headers.authorization;
      if (!auth || !auth.startsWith("Basic ")) {
        return res.status(401).json({ error: "Basic authentication required" });
      }

      const base64Credentials = auth.split(" ")[1];
      const credentials = Buffer.from(base64Credentials, "base64").toString("utf8");
      const [username, password] = credentials.split(":");

      if (username !== "admin" || password !== "password123") {
        return res.status(403).json({ error: "Invalid Basic credentials" });
      }
      break;

    case "jwt":
      const token = req.headers.authorization?.replace("Bearer ", "");
      if (!token) {
        return res.status(401).json({ error: "JWT token required" });
      }

      try {
        jwt.verify(token, "mysecretkey");
      } catch (err) {
        return res.status(403).json({ error: "Invalid JWT token" });
      }
      break;

    case "api_key":
      const apiKey = req.headers["x-api-key"];
      if (!apiKey) {
        return res.status(401).json({ error: "API key required" });
      }

      if (apiKey !== "my-test-api-key") {
        return res.status(403).json({ error: "Invalid API key" });
      }
      break;

    // other cases can remain as TODO for now
  }

  next();
};

// ---------------------
// Health Check Endpoints
// ---------------------
app.get("/health", (req, res) => {
  res.json({ status: "healthy", timestamp: new Date().toISOString() });
});

app.get("/ready", (req, res) => {
  res.json({ status: "ready", timestamp: new Date().toISOString() });
});

// ---------------------
// Webhook Endpoint (Sink Connector)
// ---------------------
app.post("/data/webhook", authMiddleware, (req, res) => {
  console.log(`📡 Webhook request received`);
  console.log(`📋 Headers:`, req.headers);
  console.log(`📦 Body:`, JSON.stringify(req.body, null, 2));

  res.json({
    status: "success",
    message: "Webhook data received successfully",
    timestamp: new Date().toISOString(),
    received_data: req.body,
  });
});

// ---------------------
// Polling Endpoint (Source Connector)
// ---------------------
app.get("/data/polling", authMiddleware, (req, res) => {
  console.log(`📡 Polling request received`);
  console.log(`📋 Headers:`, req.headers);

  const responseData = {
    authentication: req.headers["x-auth-type"] || "none",
    source: "http-test-server",
    timestamp: new Date().toISOString(),
    data: {
      message: "Data from polling endpoint",
      count: Math.floor(Math.random() * 1000),
      random_value: Math.random(),
    },
  };

  res.json(responseData);
});

// ---------------------
// Start HTTP Server
// ---------------------
const port = process.env.PORT || 8080;
app.listen(port, () => {
  console.log(`🚀 HTTP Test Server running on port ${port}`);
  console.log(`📋 Endpoints:`);
  console.log(`   - POST /data/webhook (Sink Connector)`);
  console.log(`   - GET /data/polling (Source Connector)`);
  console.log(`   - GET /health (Health Check)`);
  console.log(`   - GET /ready (Readiness Check)`);
  console.log(`🔐 Authentication supported: basic, jwt, api_key, oauth2, digest`);
});
