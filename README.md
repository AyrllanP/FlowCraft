# FlowCraft

A beautiful, modern, and interactive client-side **Low-Code Flow Builder** to visualize, design, and simulate automation workflows.

![FlowCraft Preview](https://raw.githubusercontent.com/AyrllanP/FlowCraft/main/preview.png) *(Optional: replace with your actual screenshot)*

## 🚀 Features

- **Drag-and-Drop Sidebar:** Drag Triggers, Logic blocks, and Actions onto a canvas.
- **Dynamic Connections:** Connect nodes dynamically with SVG-rendered flow lines.
- **Interactive Configuration Panel:** Click on any node to configure its parameters, inputs, and custom settings.
- **Real-Time Execution Simulator:** Run your logic flows step-by-step with active visual tracing and logs.
- **Modern Dark Theme:** Crafted with a premium dark theme UI using CSS variables, outfit typography, and glassmorphic designs.
- **Pre-configured Templates:** Easily load workflows like *Lead Routing*, *Daily Crypto Alerts*, or *Data Sync* with a single click.

## 🛠️ Node Types

1. **Triggers:**
   - **Incoming Webhook:** Triggers flows via webhooks.
   - **Scheduler (Cron):** Runs flows on a recurring timer.
2. **Logic & Data:**
   - **Conditional (If/Else):** Routes execution path based on a condition.
   - **JSON Transformer:** Transforms input payloads using JSON-like structures.
3. **Actions:**
   - **Send Email:** Dispatches email alerts.
   - **Slack Webhook:** Posts notifications to a Slack channel.
   - **Logger / Terminal:** Outputs flow data to a debugging console.

## 💻 Tech Stack

- **Structure:** Semantic HTML5
- **Style:** Vanilla CSS3 (featuring HSL palettes, smooth animations, and responsive grids)
- **Logic:** Vanilla JavaScript (ES6+ modular canvas engine and simulation logic)
- **Typography:** Google Fonts (Outfit & JetBrains Mono)
- **Icons:** SVG vector graphics

## ⚙️ Running Locally

Since FlowCraft is fully client-side and requires no backend to run, you can launch it instantly:

1. **Option A (Direct Open):**
   Double-click the `index.html` file to open it directly in your favorite modern browser.

2. **Option B (Local Dev Server - Recommended):**
   Run a local server in the project directory for the best experience:
   ```bash
   # If you have Python installed:
   python -m http.server 8000
   
   # Or using Node.js:
   npx serve .
   ```
   Open `http://localhost:8000` (or the port specified) in your browser.

## 🔒 Security & Git Best Practices

Sensitive credentials (such as API keys, webhook URLs, and configurations) should **never** be hardcoded directly into your client-side files.
- Local secrets, passwords, or test credentials should be kept in local untracked files like `.env` or `config.txt`.
- These are explicitly protected and excluded from the public repository using the `.gitignore` setup.
