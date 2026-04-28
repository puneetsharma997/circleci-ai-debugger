// server.js

import http from "http";
import dotenv from "dotenv";

import { runAnalysis } from "./index.js";

dotenv.config();

const PORT = 5000;

// Create basic HTTP server
const server = http.createServer(async (req, res) => {
  if (req.method === "POST" && req.url === "/circleci-webhook") {
    let body = "";

    // Collect incoming data (listen to events)
    // triggered when data is received in parts
    req.on("data", chunk => {
      body += chunk.toString();
    });

    // triggered when all chunks have been received from circleci webhook payload
    req.on("end", async () => {
      try {
        const data = JSON.parse(body);

        // extract workflow ID and status
        const workflowId = data?.workflow?.id;
        const status = data?.workflow?.status;

        // Only run when pipeline fails
        if (status === "failed") {
          await runAnalysis({
            workflowId,
            workflowUrl: data?.workflow?.url,
            pipeline: data?.pipeline,
            project: data?.project
          });
        }

        // success response
        res.writeHead(200);
        res.end("OK");
      }
      catch (err) {
        console.error("Webhook error:", err.message);
        res.writeHead(500);
        res.end("Error");
      }
    });
  }
  else {
    res.writeHead(404);
    res.end("Not Found");
  }
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});