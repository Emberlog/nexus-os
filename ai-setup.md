<!-- ai-setup.md -->
# AI Assistant Setup Guide

The NEXUS OS AI Assistant is optional and works with any OpenAI-compatible `/chat/completions` endpoint. All configuration is stored locally in your browser's `localStorage`.

## 1. Google Gemini (Free Tier)
1. Visit [https://ai.google.dev](https://ai.google.dev) and sign in.
2. Open **Get API key** in Google AI Studio and create a dedicated key.
3. In NEXUS OS, open **AI Assistant → Configure**:
   - **Enable AI Assistant**: Checked
   - **Base URL**: `https://generativelanguage.googleapis.com/v1beta/openai`
   - **API Key**: Paste your Gemini API key
   - **Model**: `gemini-2.5-flash`
4. Click **Save Configuration**.
   - *Note*: Google's free tier enforces requests-per-minute / daily rate limits (HTTP `429`). If you hit a `429`, wait briefly and retry, or switch to a paid key.

## 2. Groq (Free Tier)
1. Visit [https://console.groq.com](https://console.groq.com) and create an API key.
2. In **Configure**:
   - **Base URL**: `https://api.groq.com/openai/v1`
   - **API Key**: Paste your Groq key
   - **Model**: `llama-3.3-70b-versatile`

## 3. OpenRouter
1. Visit [https://openrouter.ai](https://openrouter.ai) and generate an API key.
2. In **Configure**:
   - **Base URL**: `https://openrouter.ai/api/v1`
   - **API Key**: Paste your OpenRouter key
   - **Model**: Any supported model slug (e.g., `google/gemini-2.5-flash` or `meta-llama/llama-3.3-70b-instruct:free`)

## 4. OpenAI
1. Visit [https://platform.openai.com/api-keys](https://platform.openai.com/api-keys) and create a key.
2. In **Configure**:
   - **Base URL**: `https://api.openai.com/v1`
   - **API Key**: Paste your OpenAI key
   - **Model**: `gpt-4o-mini` (or your preferred chat model)

## 5. Ollama (100% Local, No API Key Required)
1. Install Ollama from [https://ollama.com](https://ollama.com) and pull a model (e.g., `ollama pull llama3.2`).
2. Start Ollama with CORS enabled for browser access if needed (`OLLAMA_ORIGINS="*" ollama serve`).
3. In **Configure**:
   - **Base URL**: `http://localhost:11434/v1`
   - **API Key**: `ollama` (dummy key required by the form)
   - **Model**: `llama3.2` (or any model you pulled)

## Security Notes
- **Use a dedicated API key** with spending limits enabled on your provider dashboard.
- **Never paste your API key on a shared or public computer**—keys are stored in plain browser `localStorage` for your local profile.
- **Revoke immediately** in your provider console if you suspect a key has been exposed.
- The built-in token counter tracks reported prompt/completion tokens and triggers a one-time warning when your configured limit is crossed; it is a soft warning, not a hard billing cap.
