# 🚀 CircleCI AI Debugger

AI-powered CI failure debugger that extracts key errors from logs, identifies root causes, and delivers actionable fixes directly to Slack.

---


## ✨ Key Features

- 🔍 Automatic detection of failed CircleCI pipelines
- 📄 Intelligent log extraction from artifacts
- 🧠 AI-powered root cause analysis
- ⚡ Actionable fix suggestions
- 📩 Real-time Slack alerts
- 🧩 Plugin-based parsing architecture

---


## 🔄 High-Level Flow

```
CircleCI (pipeline fails)
        ↓
Webhook → server.js
        ↓
index.js (orchestrator)
        ↓
circleci.js → fetch jobs + artifacts
        ↓
parser → extract meaningful errors
        ↓
ai.js → analyze errors using AI
        ↓
Slack webhook → send formatted alert
```
---


## 📁 Project Structure

```
project/
│
├── server.js                 → Webhook server (entry point)
├── index.js                  → Main orchestration logic
├── constant.js               → AI system prompt & rules
│
├── src/
│   ├── api/
│   │   ├── ai.js             → AI integration (log analysis)
│   │   └── circleci.js       → CircleCI API integration
│   │
│   ├── parser/
│   │   ├── index.js          → Core parsing engine
│   │   ├── blockParser.js    → Stack trace parser
│   │   ├── utils.js          → Helpers & normalization
│   │   │
│   │   └── plugins/
│   │       ├── jestParser.js
│   │       ├── nodeParser.js
│   │       ├── pythonParser.js
│   │       ├── eslintParser.js
│   │       └── genericParser.js
```

---


## ⚙️ Installation
```
npm install
```


## 🔐 Environment Variables
Create a .env file:

```
CIRCLECI_TOKEN=your_circleci_token
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/XXXX
AI_API_URL=https://api.openai.com
AI_API_KEY=your_api_key
MODEL_NAME=gpt-4o-mini
```

## 🔗 Slack Webhook Setup
- Go to Slack → Apps
- Search: Incoming Webhooks
- Activate and select channel
- Copy webhook URL

## 📡 CircleCI Webhook Setup
1. Go to:
    - CircleCI → Project Settings → Webhooks
2. Add webhook:
    - URL: https://your-server.com/circleci-webhook
    - Events: Workflow Completed

## 🌐 Local Testing (ngrok)

Install ngrok:
```
npm install -g ngrok
```

Authenticate:
```
ngrok config add-authtoken YOUR_TOKEN
```

Start your server:
```
node .\src\server.js
```

Start ngrok:
```
ngrok http 5000
```

Use generated URL in circleci:
```
https://abcd1234.ngrok-free.app/circleci-webhook
```

---

## 🧠 How It Works
### 🔹 server.js
- Receives webhook from CircleCI
- Triggers analysis only when pipeline fails

### 🔹 index.js (Orchestrator)
Handles:
- Fetch jobs
- Identify failed job
- Fetch artifacts
- Extract logs
- Run AI analysis
- Send Slack alert

### 🔹 circleci.js
- Fetch jobs from workflow
- Fetch artifacts (logs)

### 🔹 ai.js
- Sends logs to AI
- Returns:
    - Root cause
    - Fix
    - Severity

### 🔹 Parsing Engine
Supports:
- Frontend (Jest / Testing Library)
- Node errors
- Python errors
- Lint errors
- Generic CI logs

#### Core Features:
- Multi-parser strategy (plugin + block + fallback)
- Deduplication
- File + line extraction

---

### 🧪 Local Testing (Without CircleCI)
```
node .\src\index.js local
```

---

### 📣 Slack Message Format
Shows:
- Job details
- Branch details
- Project details
- Commit details
- Author

#### 🧠 Supported Errors
| Type           | Supported |
| -------------- | --------- |
| Frontend tests | ✅         |
| Backend errors | ✅         |
| Python lint    | ✅         |
| CI failures    | ✅         |

---

### 📊 Final Output
When a pipeline fails:

##### 🧾 Slack message shows:

Job Failed

      | Job         | Branch       |
      |-------------|--------------|
      | job name    | branch name  |

      | Project      | Author      |
      |--------------|-------------|
      | project name | author name |

Commit details:

736274204d4aaca1f

commit message

Notification: @channel

Logs: View Logs

##### ❗ AI Debug Output
```
Error 1:
Root Cause: Root cause for the failed pipeline
File: filename.js (line 11)
Fix: Fix for the failed pipeline
Severity: Medium
```