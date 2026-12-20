# Ruppin Academic Advisor - AI and Robotics Wrapper
**Final Project 2025-2026 | Ruppin Academic Center**

**Team:** Nevo Iflah · Liel Yardeni · Adir Ben Dayan  
**Academic Advisor:** Dr. Rina Zviel-Girshin

> Originally developed in [nevoiflah/FinalProjectRina](https://github.com/nevoiflah/FinalProjectRina). This repository keeps the full commit history of the team.

## [Open the live advisor](https://finalprojectrup-production.up.railway.app/)

Choose Hebrew or Arabic, register a student account, and sign in. Try asking **מה שכר הלימוד לתואר ראשון?** or **ما هي شروط القبول لعلوم الحاسوب؟**. Refresh the chat to restore your saved conversation. The knowledge base contains the team's 2026 academic snapshot.

## How the live application runs

The public Railway service hosts the React client, ASP.NET Core API and Python advisor. Private MongoDB storage holds user accounts, conversations, feedback and approved knowledge. A separate private service runs Qwen3.5-0.8B via llama.cpp on CPU. Student accounts can access their own chat. The server checks the authenticated user's role before every administrative API request. The administrator can review conversations at `/admin`.

GitHub Actions builds both Docker images from this repository. The live configuration references the private MongoDB URL and the private model service. Only the web service has a public domain. The Railway workspace uses its free allowance, so idle services can take time to wake and service pauses if the allowance runs out. Administrator credentials are stored in Railway's private environment settings.

For a local Docker build, run `docker build -t ruppin-advisor .`, then `docker run --rm --env-file advisor.env -p 127.0.0.1:10000:10000 ruppin-advisor`. In your private env file set `ConnectionStrings__MongoDB`, `MongoDB__DatabaseName`, `BootstrapAdmin__Email`, `BootstrapAdmin__Password` (16+ characters), `AI_BASE_URL`, `AI_MODEL` and `AI_API_KEY`. The MongoDB and OpenAI-compatible inference endpoints must be reachable from the container. A local inference server can be used without a paid API. For plain HTTP on localhost, set `ASPNETCORE_ENVIRONMENT=Development`. Open `http://localhost:10000`. Text chat works independently of browser speech support. The academic information is the project’s 2026 snapshot.

The [GitHub Pages link](https://adirbd97.github.io/FinalProjectRup/) forwards visitors to the live site.

## Project Poster

| Hebrew (עברית) | English |
|---|---|
| [![Hebrew poster](Docs/poster/poster-preview.png)](Docs/poster/poster-preview.pdf) | [![English poster](Docs/poster/poster-preview.en.png)](Docs/poster/poster-preview.en.pdf) |
| [PDF](Docs/poster/poster-preview.pdf) · [HTML source](Docs/poster/poster.html) | [PDF](Docs/poster/poster-preview.en.pdf) · [HTML source](Docs/poster/poster.en.html) |

## 1. Project Overview
This project represents a comprehensive software wrapper designed to bridge the gap between human interaction and robotic systems (virtual or physical). It integrates advanced Text-to-Speech (TTS) and Speech-to-Text (STT) capabilities with Generative AI to facilitate natural, spoken dialogue.

Key innovations include an "AI Memory" system based on Retrieval-Augmented Generation (RAG), which allows the system to learn from past successful interactions without the need for expensive model fine-tuning, and a dedicated Administrative Dashboard for monitoring and analysis.

---

## 2. Academic Analysis

### 2.1 Executive Summary
This project presents the development of an innovative Wrapper system for integrating TTS and STT functions in virtual and physical robots driven by Generative AI. The system aims to create a flexible and accessible interface enabling natural and intuitive communication between humans and robots.

The project involves developing a cloud-based software system integrating advanced AI technologies:
1.  **Hybrid Backend**: C# ASP.NET Core server for user management and business logic, combined with a dedicated Python Flask Microservice managing interactions with Large Language Models (LLM).
2.  **RAG (Retrieval-Augmented Generation)**: An organizational "memory" mechanism that learns from successful past conversations and guides the AI in real-time, without expensive fine-tuning.
3.  **Admin Dashboard**: A control tool for system administrators allowing user tracking, chat analysis (Initial Question vs. Final Result), and continuous improvement of responses.
4.  **OpenAI Whisper & TTS**: For human-level speech recognition and generation.

The system provides a unified, easy-to-use interface allowing developers and end-users to communicate with robots using natural language. It includes full internationalization support (Hebrew/English) and modern design adapted for academic institutions.

### 2.2 Problem Statement & Need
In the modern era, robots and virtual agents are becoming integral to daily life. However, human-robot interaction is typically limited to traditional graphical interfaces or complex programming languages. The need for natural interaction via spoken language is growing.

**Core Problems Addressed:**
1.  **Lack of Organizational Memory**: Standard language models (like GPT-3.5) are unaware of organizational history or similar past cases, leading to generic answers.
2.  **Integration Complexity**: Combining STT, TTS, and LLMs requires complex synchronization between disjoint services.
3.  **Lack of Control Tools**: Administrators typically lack convenient access to conversation data ("What are users asking vs. what are they getting?").

**Business & Social Need:**
*   **Education & Academic Advising**: Virtual advisors capable of guiding students to suitable study paths based on admission thresholds and grades.
*   **Smart Customer Service**: Virtual agents that learn from past solutions (RAG) and provide accurate 24/7 service.
*   **Accessibility**: Providing technology access to people with disabilities through natural voice conversation.

### 2.3 Existing Solutions & Limitations
Current market solutions suffer from fragmentation. Developers must manually stitch together STT providers (Google/AWS), LLMs (OpenAI/Anthropic), and TTS services, resulting in high latency and maintenance overhead. Most solutions lack a "memory" component, meaning every conversation starts from zero knowledge of the organization's prior successes.

**Our Innovation**: A unified Wrapper that consolidates speech technologies with advanced AI RAG capabilities, providing an End-to-End (E2E) solution that includes management, analytics, and multi-language support out of the box.

### 2.4 Solution Description
Our comprehensive system integrates:
1.  **Unified API Interface**: Abstraction layer for TTS, STT, and Chat.
2.  **Smart Admin Dashboard**: Control panel displaying all users and their conversation "stories" (Initial Question -> Final Result).
3.  **RAG Mechanism**: The system actively searches for similar past cases in the database and injects successful solutions into the current conversation.
4.  **Microservices Architecture**: Separation between the main server (C#) and the AI service (Python) for flexibility and performance.
5.  **Conversation Mode**: Continuous voice dialogue.

### 2.5 System Architecture
The system employs a Client-Server architecture with clear component separation:
```
[ Browser - React/Vite Client ]
  |--> Admin Dashboard
  |--> Chat Interface
        |
      HTTPS / REST
        |
[ Main Server - C# ASP.NET Core ]
  |-- UserController
  |-- AdminController
  |-- ChatController
  |-- SttController / TtsController
  |-- BL: ChatService (RAG Logic)
        |
        |---[ MongoDB Atlas ]
        |     |-- users
        |     |-- chatSessions
        |     |-- knowledge
        |
      HTTP (Internal)
        |
[ AI Service - Python Flask ]
  |-- Prompt Engineering
  |-- Context Injection
        |
      HTTPS
        |
[ OpenAI API (GPT-3.5, Whisper, TTS) ]
```

### 2.6 Challenges & Innovations
1.  **RAG without Heavy Infrastructure**: The challenge was to implement a memory mechanism without heavy infrastructure. **Solution**: MongoDB-backed knowledge storage, OpenAI embeddings, and cached retrieval logic in C#.
2.  **Language Synchronization**: Managing a bilingual interface (RTL/LTR) that affects the AI's System Prompt (instructing it to answer in the correct language).
3.  **State Management in Python**: Moving to a Python Microservice required efficient Context passing in every request (Stateless), solved by injecting history into the request body from the C# server.

---

## Development servers

Use the same environment values as the Docker setup. For local development, configure `PythonService__Url=http://localhost:5001` and `ASPNETCORE_ENVIRONMENT=Development`.

1. In `Server/AI_Service`, install `requirements.txt` in a Python virtual environment, then run `gunicorn --bind 127.0.0.1:5001 app:app`.
2. In `Server`, run `dotnet run --urls http://localhost:5102` with the .NET 8 SDK.
3. In `Client`, run `npm ci` and `npm run dev`. Vite forwards API calls to the local .NET server.

## API

| Method and path | Access | Purpose |
| --- | --- | --- |
| POST /api/user/register, POST /api/user/login | Public | Create a student account or sign in |
| GET /api/user/me | Signed in | Read the current server-verified profile |
| POST /api/chat | Signed in | Generate and save a reply to the supplied message |
| GET /api/chat/current | Signed in | Restore the caller’s active conversation |
| POST /api/chat/feedback | Signed in | Save a rating |
| GET /api/admin/sessions | Admin | Read student session summaries |
| GET /api/admin/learning | Admin | Review learning candidates |
| GET /health | Public | Check the API’s MongoDB connection |
