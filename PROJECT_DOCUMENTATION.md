# Empathetic Chatbot - Project Architecture & Design Patterns Documentation

This document provides a highly detailed overview of the technical stack, architectural decisions, software design patterns, and specific implementations employed in the Empathetic Chatbot project.

## 1. System Architecture

The project adopts a **Microservices Architecture Pattern**, decoupling different business domain capabilities into distinct, independently scalable, and maintainable services.

### 1.1 Components & Technology Stack

#### 1. API Gateway (`api-gateway`)
- **Tech Stack:** Node.js, NestJS
- **Core Implementation Details:**
  - Acts as a **Facade** for the entire microservice ecosystem.
  - Implements global API rate-limiting via NestJS `ThrottlerModule` and `ThrottlerGuard`, currently configured to restrict clients to 100 requests per 60 seconds (TTL: 60000ms), protecting downstream services from abuse or DDoS attacks.
  - Handles authentication validation using Passport.js JWT strategies before requests are proxied internally.

#### 2. Chat Service (`chat-service`)
- **Tech Stack:** Node.js, NestJS, Socket.io
- **Core Implementation Details:**
  - Implements real-time, bi-directional communication via WebSockets using NestJS `@WebSocketGateway()`. 
  - Subscribes to events like `join_room` and `send_message`.
  - **Message Pipeline:** Upon receiving a user message, the gateway saves it via the `ChatService`, broadcasts it back to connected UI clients, emits a `bot_typing` event, makes an RPC or REST call to model-service to get the AI response, persists the bot reply, and broadcasts the final response.

#### 3. Model Service (`model-service`)
- **Tech Stack:** Python, FastAPI, HuggingFace Transformers, PyTorch
- **Core Implementation Details:**
  - **Inference Engine:** Loads an LLM dynamically using `AutoModelForCausalLM` and `AutoTokenizer`. Supports `4bit` (nf4) and `8bit` model quantization via `BitsAndBytesConfig` allowing massive models to fit into consumer GPU constraint limits by offloading to CPU RAM.
  - **Chain-of-Verification (CoVe) Pipeline:** The `LLMProvider` employs a customized dual-stage prompt generation cycle:
    1. **Drafting Stage:** Prompts the model to act as an empathetic mental health assistant to generate a drafted reply.
    2. **Verification Stage:** Immediately prompts the model to rewrite and verify its own draft, ensuring it directly addresses the user query, doesn't hallucinate role swaps, and maintains appropriate boundaries (no medical diagnoses).

#### 4. Metrics Service (`metrics-service`)
- **Tech Stack:** Node.js, NestJS
- **Core Implementation Details:**
  - Operates as a background system. Uses the `@nestjs/schedule` module for recurrent cron jobs to aggregate telemetry and usage data.
  - Interfaces with a relational database using Prisma ORM.

#### 5. Frontend Application (`frontend`)
- **Tech Stack:** React, Vite, Tailwind CSS
- **Core Implementation Details:**
  - Provides the User Interface.
  - Manages global state securely through **Zustand**.
  - Handles structured form interactions using **React Hook Form** paired with **Zod** schema validation pipelines, ensuring robust data type safety entirely decoupled from the backend validation layers.
  - Renders graphical analytics using **Recharts** and communicates context asynchronously using **socket.io-client**.

## 2. Infrastructure & Data Management

### 2.1 Polyglot Persistence
The architecture embraces the **Polyglot Persistence Pattern**, assigning the most suitable data storage technology to each specific service to optimize performance:
- **MongoDB (NoSQL):** Used by the Chat Service. Chat logs and conversations construct unstructured Document properties effectively.
- **PostgreSQL (Relational):** Used by the Metrics Service (via Prisma) for structured reporting, complex aggregations, and ensuring strict schema constraints (ACID compliance).
- **Redis (Key-Value In-Memory):** Used by the API Gateway to facilitate fast state resolution for rate-limiting counters, and potentially by Model service for cache lookups.

## 3. Design Patterns Utilized

Throughout the codebase, specific software design patterns are strictly adhered to:

### 3.1 Architectural Patterns
*   **Microservices Pattern:** Clear boundaries segment logic into API Gateway, Chat, Model, and Metrics tiers.
*   **API Gateway Pattern:** The `api-gateway` masks internal complexity from end-users. Access control and routing logic centralized out of application logic.
*   **Event-Driven / Pub-Sub Architecture:** Services emit and digest status changes organically (using WebSocket `.emit` broadcasting structures).

### 3.2 Structural & Creational Patterns
*   **Dependency Injection (DI) Pattern:**
    *   *Usage:* Foundational inside NestJS classes (`constructor(private readonly chatService: ChatService)`) and injected fast endpoint dependencies (`Depends()` in FastAPI).
    *   *Benefit:* Promotes extreme module decoupling, improving testability via mocking injections.
*   **Decorator / Metadata Pattern:**
    *   *Usage:* Examples: `@Controller()`, `@Injectable()`, `@SubscribeMessage()`, `@MessageBody()` in TypeScript, and Python endpoint decorators (`@app.get()`).
    *   *Benefit:* Attaches business and routing metadata cleanly to classes and methods abstracting deep implementation logic from developers.

### 3.3 Behavioral Patterns
*   **Controller-Service-Repository Pattern (MVC Variant):**
    *   *Usage:* The foundational template of all backend logic modules.
    *   *Benefit:* Segregates the responsibilities of Transport handling (Controllers), pure Business Logic validations (Services), and Database operations (Repositories). Adheres strictly to the Single Responsibility Principle.
*   **Chain-of-Verification (CoVe) / Prompt-Chaining:**
    *   *Usage:* Inside the Python `LLMProvider` logic logic model querying.
    *   *Benefit:* Enforces deterministic empathy behavior by sequentially reviewing output artifacts computationally before proxying them to clients.
*   **Strategy Pattern:**
    *   *Usage:* Zod forms evaluation (Frontend), and Passport JWT token evaluation (`api-gateway`).
    *   *Benefit:* Evaluation and security validation mechanisms are encapsulated in modular "strategy" scopes without repetitive nested `if/else` checks.
*   **Singleton Pattern:**
    *   *Usage:* Prisma ORM instances and PyTorch `LLMProvider` Model class.
    *   *Benefit:* Ensures high-ram consuming object structures are instantiated exactly once inside application RAM preventing catastrophic memory leaks.
