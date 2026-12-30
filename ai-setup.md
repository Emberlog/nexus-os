# AI Setup Guide — NEXUS OS

NEXUS OS works fully **without** AI. The AI Assistant is optional and only
activates when you configure a provider and are online.

Your API key is stored **only in your browser's LocalStorage**. It is never
sent to any NEXUS OS server (there is no server), never committed to the repo,
and never shared with anyone except the provider URL you configure.

---

## Option 1 — Google Gemini (recommended, free tier)

1. Go to https://ai.google.dev
2. Sign in with your Google account.
3. Click **"Get API key"** → **"Create API key"**.
4. Copy the key (starts with `AIza...`). Keep it private.
5. In NEXUS OS → **AI Assistant** → **Configure**, enter:

   | Field | Value |
   |---|---|
   | Enable AI | ON |
   | Provider base URL | `https://generativelanguage.googleapis.com/v1beta/openai` |
   | API key | your `AIza...` key |
   | Model | `gemini-2.5-flash` |
   | Token limit | `100000` (or your choice) |

6. Save and start chatting.

**About Google's free tier:** it is governed by **rate limits** (requests per
minute, tokens per minute, requests per day), not by a token budget. When you
hit a limit the provider returns **HTTP 429**; NEXUS OS shows a friendly
message. Limits reset daily at midnight Pacific time. See
https://ai.google.dev/gemini-api/docs/rate-limits for current numbers.

The in-app **token counter** is a soft warning — it does *not* stop the
provider from charging you. Set it near your actual free-tier quota so you
get a heads-up before a 429.

---

## Option 2 — Groq (free tier, very fast)

1. Go to https://console.groq.com
2. Sign up, then **API Keys** → **Create API Key**.
3. In NEXUS OS → Configure:

   | Field | Value |
   |---|---|
   | Provider base URL | `https://api.groq.com/openai/v1` |
   | Model | `llama-3.3-70b-versatile` |

---

## Option 3 — OpenRouter (pay-as-you-go + some free models)

1. Go to https://openrouter.ai
2. Sign up, create an API key.
3. Configure:

   | Field | Value |
   |---|---|
   | Provider base URL | `https://openrouter.ai/api/v1` |
   | Model | `openai/gpt-4o-mini` or any listed model |

---

## Option 4 — OpenAI (paid)

| Field | Value |
|---|---|
| Provider base URL | `https://api.openai.com/v1` |
| Model | `gpt-4o-mini` |

---

## Option 5 — Ollama (fully local, no key, no internet)

1. Install Ollama from https://ollama.com and pull a model (`ollama pull llama3`).
2. Start it with CORS allowed: `OLLAMA_ORIGINS=* ollama serve`
3. Configure:

   | Field | Value |
   |---|---|
   | Provider base URL | `http://localhost:11434/v1` |
   | API key | `ollama` (any dummy value) |
   | Model | `llama3` |

---

## Security notes

- Use a **dedicated key** for NEXUS OS so you can revoke it independently.
- Never paste a key on a shared or public computer — LocalStorage is readable
  by anyone with access to that browser profile.
- If you suspect a key leaked, revoke it immediately at the provider's console.
- NEXUS OS never sends your key anywhere except the configured provider URL.
