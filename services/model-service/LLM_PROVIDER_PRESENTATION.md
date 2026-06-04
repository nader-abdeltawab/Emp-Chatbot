# LLM Provider & Model Integration
## Empathetic Chatbot System

---

## Overview

**LLM Provider Service** powers empathetic AI conversations using a locally-hosted HuggingFace model with Chain-of-Verification (CoVe) processing.

---

## Key Components

### **Model Service (FastAPI)**
- Port: **50051**
- Loads quantized HuggingFace model (4-bit/8-bit) for low memory usage
- Supports GPU + CPU offloading (3.5GB GPU + 8GB RAM)
- Endpoint: `POST /api/v1/predict`

### **CoVe Pipeline (Two-Stage Generation)**
1. **Draft Stage**: Generates empathetic response (temperature: 0.7)
2. **Verification Stage**: Cleans & validates response for relevance (temperature: 0.3)

### **Post-Processing**
- Removes special tokens (`<|endoftext|>`, `</s>`, etc.)
- Prevents role confusion (stops at `User:`, `Assistant:` markers)
- Strips unnecessary quotes and normalizes spacing
- Validates relevance, falls back to draft if needed

### **Integration Flow**
```
Frontend → Chat Service → Model Service → CoVe Pipeline → Post-Processing → Response
```

### **Benefits**
- ✅ Empathetic, context-aware responses
- ✅ Prevents hallucinations via verification stage
- ✅ Resource-efficient (quantized model)
- ✅ Robust error handling with fallbacks

---

**Result**: Reliable, empathetic AI assistant that understands context and provides supportive responses.
