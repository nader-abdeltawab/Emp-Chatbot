# Emp-Chatbot: Microservices-Based Arabic Empathetic Chatbot System

An advanced, production-grade microservices chatbot platform engineered to provide empathetic conversational mental support in Arabic. The system integrates a fine-tuned Arabic Large Language Model (LLM) with a specialized Chain-of-Verification (CoVe) self-correction pipeline, real-time safety guardrails, and behavioral metrics analytics.

---

## 🏗️ Architecture Overview

The application is built on a distributed microservices architecture designed to scale components independently:

```
                      ┌───────────────────┐
                      │  React Frontend   │
                      │   (Vite + TS)     │
                      └─────────┬─────────┘
                                │ WebSockets / HTTP
                                ▼
                      ┌───────────────────┐
                      │    API Gateway    │ (NestJS)
                      │   (Port 3000)     │
                      └─────────┬─────────┘
                                │
         ┌──────────────────────┼──────────────────────┐
         ▼                      ▼                      ▼
┌───────────────────┐  ┌───────────────────┐  ┌───────────────────┐
│   Chat Service    │  │  Metrics Service  │  │   Model Service   │
│   (Port 3001)     │  │   (Port 3002)     │  │   (Port 50051)    │
└────────┬──────────┘  └────────┬──────────┘  └────────┬──────────┘
         │                      │                      │
         ▼                      ▼                      ▼
┌───────────────────┐  ┌───────────────────┐  ┌───────────────────┐
│   MongoDB Atlas   │  │    PostgreSQL     │  │    Redis Cache    │
│   (Chat Logs)     │  │ (Events/Analytics)│  │ (Session/Buffer)  │
└───────────────────┘  └───────────────────┘  └───────────────────┘
```

1. **API Gateway (NestJS)**: The single entry point for all frontend REST requests. Handles JWT-based authentication, user accounts, and HTTP rate limiting.
2. **Chat Service (NestJS)**: Manages chat sessions, persists conversation history, and handles real-time bidirectional message streaming via WebSockets (Socket.IO).
3. **Metrics Service (NestJS + Prisma)**: Asynchronously ingests logs and interaction telemetry. Generates analytics tracking conversation lengths, token consumption, and model confidence scores.
4. **Model Service (FastAPI + PyTorch)**: Houses the LLM inference engine. Exposes gRPC/REST endpoints to serve predictions from the fine-tuned Arabic model.
5. **Frontend (React + Vite)**: A premium, responsive dashboard styled with TailwindCSS/DaisyUI featuring instant Socket.IO message updates, live typing indicators, and account settings.

---

## ✨ Key Features

* **Arabic Chain-of-Verification (CoVe)**: The model service executes a two-stage pipeline. It drafts a response, internally evaluates the draft against empathy guidelines (validating feeling identification, avoiding clinical jargon, and ensuring warmth), and outputs an optimized self-corrected response.
* **Real-time Crisis Intervention**: Embedded keyword detection scans incoming user inputs for critical safety-risk indicators in Arabic (`انتحار`, `موت`, etc.) and immediately broadcasts system safety alerts.
* **Quantized Local Inference**: Supports BitsAndBytes quantization configuration (4-bit/8-bit) and dynamic GPU/CPU offloading to run the 3-billion parameter model within constrained host hardware budgets.
* **Hybrid Storage Architecture**: Multi-database integration utilizing MongoDB Atlas for document-based chat histories, PostgreSQL for relational analytics, and Redis for distributed caching.

---

## 🛠️ Technology Stack

* **Backend Frameworks**: NestJS (TypeScript), FastAPI (Python)
* **Frontend Library**: React (Vite, TypeScript, TailwindCSS, DaisyUI)
* **ML Libraries**: PyTorch, HuggingFace Transformers, BitsAndBytes, Accelerate
* **Databases**: MongoDB Atlas, PostgreSQL, Redis
* **Communication**: REST APIs, Socket.IO WebSockets, SSE (Server-Sent Events)
* **Process Management & Tooling**: PM2, Prisma ORM, Mongoose, Docker

---

## 🚀 Getting Started (Local Development)

### 1. Prerequisites
* **Node.js** v20+
* **Python** 3.10+
* **Docker** (for local Redis/PostgreSQL containers)

### 2. Database Services
Start the local infrastructure containers using the docker-compose template:
```bash
docker-compose -f infra/docker-compose.yml up -d
```

### 3. Service Configuration
Create a `.env` file in the root directory (based on `.env.example`) and configure each service `.env` file located in:
* `services/api-gateway/.env`
* `services/chat-service/.env`
* `services/metrics-service/.env`
* `services/model-service/.env`

### 4. Running the Services

#### Model Service
```bash
cd services/model-service
python -m venv venv
source venv/bin/activate  # venv\Scripts\activate on Windows
pip install -r requirements.txt
uvicorn app.main:app --port 50051
```
*Note: On first startup, the model service will download the fine-tuned weights from HuggingFace (`semojr/qwen3b-ar-en-finetuned`) and cache them locally.*

#### NestJS Services (API Gateway, Chat, Metrics)
Navigate to each respective directory under `services/`, then:
```bash
npm install
npm run start:dev
```
*(For metrics-service, run `npx prisma migrate dev` before starting to initialize PostgreSQL schemas).*

#### Frontend Client
```bash
cd frontend
npm install
npm run dev
```

---

