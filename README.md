# SITA - Security Incident Triage Agent

**SITA** is an AI-powered autonomous security agent designed to revolutionize cloud security operations. By integrating real-time threat detection, automated triage, and intelligent reasoning, SITA acts as a force multiplier for SOC teams, reducing alert fatigue and accelerating incident response.

![SITA Architecture](sita-arch.jpg)
*High-level architecture of the SITA ecosystem.*

## 🚀 Live Demo

Experience SITA in action:  
**[Launch Live Dashboard](https://sita-frontend-w2j6srudja-uc.a.run.app)**

## 📺 Demo Video

Watch the full walkthrough and capabilities demonstration:

[![SITA Demo](https://img.youtube.com/vi/YOUR_VIDEO_ID/0.jpg)](https://www.youtube.com/watch?v=YOUR_VIDEO_ID)

*(Replace `YOUR_VIDEO_ID` with the actual YouTube video ID)*

## 🌟 Key Features

*   **Real-time Threat Detection:** Ingests and analyzes logs from Google Cloud Logging and Pub/Sub in real-time.
*   **Autonomous Triage:** AI agents automatically categorize, score, and prioritize alerts based on severity and MITRE ATT&CK mapping.
*   **Interactive Agent Console:** Visualize agent collaboration, reasoning chains, and live activity streams.
*   **Instant Log Triage:** Natural language search and filtering for rapid log investigation.
*   **Incident Timeline:** Chronological replay of attack progression and security events.
*   **Automated Remediation:** Generates and proposes remediation plans for critical incidents.

## 🛠️ Architecture

SITA is built on a microservices-inspired architecture:

*   **Frontend:** React, Tailwind CSS, Vite (hosted on Cloud Run).
*   **Backend:** Node.js, Express, Socket.IO (hosted on Cloud Run).
*   **Agents:** Python-based AI agents using Vertex AI (Gemini Pro).
*   **Data:** MongoDB (state), BigQuery (analytics), Pub/Sub (event streaming).

## 📦 Deployment

This repository works seamlessly with Google Cloud Platform (Cloud Run).

1.  **Clone the repository**
2.  **Configure environment variables** (see `.env.example`)
3.  **Deploy backend:** `gcloud run deploy sita-backend ...`
4.  **Deploy frontend:** `gcloud run deploy sita-frontend ...`

## 📄 License

MIT License.
