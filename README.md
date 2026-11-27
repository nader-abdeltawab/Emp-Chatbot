# 🤖 Emp-Chatbot: Microservices-Based Arabic Empathetic Chatbot System

[![Architecture](https://img.shields.io/badge/Architecture-Microservices-blue.svg)](#-architecture-overview)
[![Framework](https://img.shields.io/badge/Backend-NestJS%20%7C%20FastAPI-red.svg)](#-technology-stack)
[![Frontend](https://img.shields.io/badge/Frontend-React%20%7C%20Vite%20%7C%20Tailwind-cyan.svg)](#-technology-stack)
[![AI Model](https://img.shields.io/badge/AI%20Model-Qwen%203B%20Arabic%20Finetuned-green.svg)](#-ai-engine--empathetic-persona)
[![Deployment](https://img.shields.io/badge/Deployment-Modal%20GPU%20%2B%20aaPanel%20VPS-orange.svg)](#-deployment-guide)

An enterprise-grade, microservices-driven empathetic chatbot platform engineered to provide compassionate Arabic mental health and psychological support ("سند"). The system integrates a fine-tuned Arabic Large Language Model (Qwen 3B), a Chain-of-Verification (CoVe) self-correction pipeline, real-time safety guardrails, token-by-token SSE streaming over WebSockets, and behavioral metrics telemetry.

---

## 🏗️ Architecture Overview

The system follows a hybrid microservices architecture split across **aaPanel VPS** (Node.js application layer) and **Modal Cloud** (Serverless T4 GPU inference).

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                                   React Frontend (Vite)                                │
│                            (https://api-chatbot.nader.click)                           │
└───────────────────────────┬────────────────────────────────┬───────────────────────────┘
                            │                                │
             HTTP REST      │                                │ WebSockets (Socket.IO)
             (/api/*)       │                                │ (/socket.io/*)
                            ▼                                ▼
                 ┌────────────────────┐            ┌────────────────────┐
                 │    API Gateway     │            │    Chat Service    │
                 │    (Port 3000)     │            │    (Port 3001)     │
                 └──────────┬─────────┘            └──────────┬─────────┘
                            │                                 │
              ┌─────────────┴─────────────┐                   │
              │ Proxied HTTP              │ Proxied HTTP      │
              ▼                           ▼                   │
     ┌─────────────────┐         ┌─────────────────┐          │
     │  Chat Service   │         │ Metrics Service │          │
     │   (Port 3001)   │         │   (Port 3002)   │          │
     └────────┬────────┘         └────────┬────────┘          │
              │                           │                   │
              │                           │                   │ SSE / REST (x-api-key)
              ▼                           ▼                   ▼
     ┌─────────────────┐         ┌─────────────────┐ ┌───────────────────────────────────┐
     │  MongoDB Atlas  │         │   PostgreSQL    │ │   Model Service (Modal Cloud)     │
     │   (Chat Logs)   │         │ (metrics_db)    │ │   (FastAPI + PyTorch + T4 GPU)    │
     └─────────────────┘         └─────────────────┘ └───────────────────────────────────┘
              ▲                                               ▲
              │                 ┌───────────────────┐         │
              └─────────────────┤    Redis Cache    ├─────────┘
                                │ (Short-term Context)
                                └───────────────────┘
```

---

## 🧠 AI Engine & Empathetic Persona

### 1. Fine-tuned Model (`qwen3b-ar`)
* **Base Architecture**: Qwen 3B fine-tuned for high-nuance Arabic empathy, emotion recognition, and psychological support.
* **Persona ("سند")**: Configured via system prompts to act as a supportive, non-judgmental Arabic listener. It prioritizes emotional validation, active listening, and open-ended exploration over premature advice.

### 2. Chain-of-Verification (CoVe) Pipeline
1. **Draft Generation**: The LLM creates an initial response to the user's prompt.
2. **Empathy Verification**: The internal pipeline checks the draft against strict empathetic criteria:
   - Explicitly naming the user's emotion (e.g., *"يبدو أنك تشعر بالإرهاق والقلق"*).
   - Avoiding cold, clinical jargon or dismissive phrases.
   - Restricting responses to a maximum of **one** open-ended follow-up question.
3. **Refined Output**: Delivers the self-corrected response back to the client.

### 3. Real-Time Token Streaming & Redis Context Window
* **SSE Streaming**: Generates Arabic text token-by-token over Server-Sent Events (`/api/v1/predict/stream`), streamed live to the user interface via WebSockets.
* **Redis Context Window**: Maintains the latest 10 messages (20 conversational turns) per chat session in Redis (`CONTEXT_TTL_SECONDS=14400`) to guarantee fast context retrieval without querying MongoDB on every request.

---

## 📦 Microservices Breakdown

### 1. 🛡️ API Gateway (`services/api-gateway`)
* **Port**: `3000`
* **Stack**: NestJS, Passport JWT, Throttler, Mongoose
* **Role**: Single public entry point for REST APIs (`/api/*`).
* **Key Functions**:
  - User signup & authentication (`/api/auth/register`, `/api/auth/login`).
  - Rate-limiting (100 requests / minute) using NestJS Throttler.
  - Proxying authenticated chat requests to Chat Service (`:3001`) and analytics requests to Metrics Service (`:3002`).

### 2. 💬 Chat Service (`services/chat-service`)
* **Port**: `3001`
* **Stack**: NestJS, Socket.IO, Redis, Mongoose, Axios
* **Role**: Core messaging engine and WebSocket server (`/socket.io/`).
* **Key Functions**:
  - Manages real-time bidirectional WebSocket rooms (`join_room`, `send_message`).
  - Auto-generates initial conversation titles in Arabic and English.
  - Monitors incoming prompts for crisis safety keywords (`انتحار`, `موت`, etc.).
  - Communicates securely with Modal Model Service via HTTP/SSE (`x-api-key`).

### 3. 📊 Metrics Service (`services/metrics-service`)
* **Port**: `3002`
* **Stack**: NestJS, Prisma ORM, PostgreSQL (`metrics_db`)
* **Role**: Telemetry, performance tracking, and event aggregation.
* **Key Functions**:
  - Records model confidence scores, token usage, and response latencies.
  - Tracks user feedback (thumbs up/down reactions).
  - Background cron jobs aggregate hourly/daily metrics for administrative dashboards.

### 4. ⚡ Model Service (`services/model-service`)
* **Port**: `50051` (Local) / Serverless URL (Modal)
* **Stack**: FastAPI, PyTorch, Transformers, Accelerate, BitsAndBytes
* **Role**: Host the LLM inference engine.
* **Key Functions**:
  - **Modal Deployment**: Runs on a T4 GPU container with pre-loaded weights mounted from a Modal persistent volume (`qwen3b-ar-volume`).
  - **API Security**: Secured with constant-time API key verification (`secrets.compare_digest`) via `x-api-key` or `Authorization: Bearer <key>`.
  - **Endpoints**: `/api/v1/predict` (Synchronous) and `/api/v1/predict/stream` (SSE).

### 5. 💻 Frontend (`frontend/`)
* **Stack**: React (Vite, TypeScript), TailwindCSS, DaisyUI, Lucide Icons, Socket.IO Client
* **Role**: User dashboard & interactive chat interface.
* **Key Features**:
  - Full RTL (Arabic) & LTR (English) localization support.
  - "Swipe to Login" slider for instant recruiter testing (`mo@gmail.com`).
  - Real-time token streaming with typing indicators and crisis alerts.
  - Analytics dashboard with emotion trend charts and token usage metrics.

---

## 🔒 Security Architecture

1. **Constant-Time API Key Verification**: Model Service uses Python's `secrets.compare_digest` to prevent timing attacks on inter-service requests.
2. **JWT Authentication**: User sessions are protected with signed JSON Web Tokens.
3. **HTTP Security**: Helmet headers, CORS origin restrictions, and rate-limiting enabled at the API Gateway level.
4. **Environment Isolation**: `.env.production` files are strictly git-ignored, and production Modal API keys are injected via Modal Secrets (`modal.Secret.from_name("qwen3b-ar-api-key")`).

---

## 🛠️ Technology Stack Summary

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite, TypeScript, TailwindCSS, Socket.IO Client, Framer Motion |
| **Microservices** | NestJS (API Gateway, Chat, Metrics), Node.js, Prisma ORM, Mongoose |
| **AI Inference** | FastAPI, PyTorch, HuggingFace Transformers, BitsAndBytes, Modal Cloud |
| **Databases** | MongoDB Atlas (Chat Logs), PostgreSQL 16 (Metrics), Redis 7 (Context Cache) |
| **Protocols** | REST, WebSockets (Socket.IO), Server-Sent Events (SSE) |
| **Process Management** | PM2, Nginx, Docker |

---

## 🚀 Deployment Guide

### 1. Model Service Deployment (Modal Cloud)

```bash
cd services/model-service
modal deploy modal_app.py
```
*Creates a serverless T4 GPU deployment. Copy the resulting endpoint URL (e.g. `https://<username>--emp-chatbot-model-service-fastapi-app.modal.run/api/v1`).*

### 2. Node.js Microservices Deployment (aaPanel VPS)

1. Clone repository to your server: `/www/wwwroot/emp-chatbot`
2. Configure `.env.production` in each service:
   - `services/api-gateway/.env.production`
   - `services/chat-service/.env.production` (Set `MODEL_SERVICE_URL` to Modal URL)
   - `services/metrics-service/.env.production`
3. Build and run with PM2:
   ```bash
   # API Gateway
   cd services/api-gateway && npm install && npm run build
   pm2 start dist/main.js --name "api-gateway" --env production

   # Chat Service
   cd ../chat-service && npm install && npm run build
   pm2 start dist/main.js --name "chat-service" --env production

   # Metrics Service
   cd ../metrics-service && npm install && npx prisma migrate deploy && npm run build
   pm2 start dist/main.js --name "metrics-service" --env production
   ```

### 3. Frontend Production Build & Nginx

```bash
cd frontend
npm install
npm run build
```

Configure **Nginx** reverse proxy on aaPanel:
```nginx
server {
    listen 80;
    server_name api-chatbot.nader.click;

    # React Static Files
    location / {
        root /www/wwwroot/emp-chatbot/frontend/dist;
        try_files $uri $uri/ /index.html;
    }

    # API Gateway Proxy
    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # WebSockets Proxy (Chat Service)
    location /socket.io/ {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host $host;
    }
}
```

---

## 🧪 Local Development Setup

To run the entire system locally:

1. **Infrastructure**: `docker-compose -f infra/docker-compose.yml up -d` (Starts Redis & PostgreSQL)
2. **Model Service**: `cd services/model-service && uvicorn app.main:app --port 50051`
3. **Microservices**:
   - `cd services/api-gateway && npm run start:dev`
   - `cd services/chat-service && npm run start:dev`
   - `cd services/metrics-service && npm run start:dev`
4. **Frontend**: `cd frontend && npm run dev`
