(function () {
  Router.register('assistant', { title: 'AI Assistant', render: renderAssistant });

  let chat = [];
  let sessionUsage = { prompt: 0, completion: 0, total: 0 };

  function getConfig() {
    return {
      baseUrl: Settings.get('aiBaseUrl') || '',
      apiKey: Settings.get('aiApiKey') || '',
      model: Settings.get('aiModel') || 'gpt-4o-mini',
      enabled: Settings.get('aiEnabled') || false,
      tokenLimit: Settings.get('aiTokenLimit') || 50000,
      notified: Settings.get('aiLimitNotified') || false
    };
  }

  function getStoredUsage() {
    const u = Settings.get('aiUsage');
    if (!u || typeof u !== 'object') return { prompt: 0, completion: 0, total: 0 };
    return { prompt: u.prompt || 0, completion: u.completion || 0, total: u.total || 0 };
  }

  function saveUsage(u) { Settings.set('aiUsage', u); }

  function addUsage(usage) {
    const stored = getStoredUsage();
    const p = (usage && typeof usage.prompt_tokens === 'number') ? usage.prompt_tokens : 0;
    const c = (usage && typeof usage.completion_tokens === 'number') ? usage.completion_tokens : 0;
    const t = (usage && typeof usage.total_tokens === 'number') ? usage.total_tokens : (p + c);

    stored.prompt += p;
    stored.completion += c;
    stored.total += t;
    saveUsage(stored);

    sessionUsage.prompt += p;
    sessionUsage.completion += c;
    sessionUsage.total += t;

    return stored;
  }

  function checkLimit() {
    const cfg = getConfig();
    const stored = getStoredUsage();
    if (cfg.tokenLimit > 0 && stored.total >= cfg.tokenLimit && !cfg.notified) {
      Settings.set('aiLimitNotified', true);
      Notifications.show(
        'AI token limit reached: ' + stored.total + ' / ' + cfg.tokenLimit +
        '. Raise the limit in Configure or use a new key.',
        'error'
      );
      return true;
    }
    return false;
  }

  function isOnline() { return navigator.onLine !== false; }

  function isConfigured(cfg) { return cfg.enabled && cfg.baseUrl && cfg.apiKey && cfg.model; }

  function usageBarHtml() {
    const cfg = getConfig();
    const stored = getStoredUsage();
    const pct = cfg.tokenLimit > 0
      ? Math.min(100, Math.round((stored.total / cfg.tokenLimit) * 100))
      : 0;
    const over = cfg.tokenLimit > 0 && stored.total >= cfg.tokenLimit;

    return (
      '<div class="token-bar' + (over ? ' over' : '') + '">' +
        '<div class="token-bar-top">' +
          '<span>Tokens — this session: <strong>' + sessionUsage.prompt + '</strong> in / <strong>' + sessionUsage.completion + '</strong> out</span>' +
          '<span>Total: <strong>' + stored.total + '</strong>' +
            (cfg.tokenLimit > 0 ? ' / ' + cfg.tokenLimit : '') + '</span>' +
        '</div>' +
        (cfg.tokenLimit > 0
          ? '<div class="progress-bar"><div class="progress-fill" style="width:' + pct + '%"></div></div>'
          : '') +
        (over
          ? '<div class="token-warn">Limit reached. Increase the limit in Configure or swap your API key.</div>'
          : '') +
      '</div>'
    );
  }

  function updateUsageUI() {
    const el = document.getElementById('token-bar-wrap');
    if (el) el.innerHTML = usageBarHtml();
  }

  async function renderAssistant(root) {
    const cfg = getConfig();
    const online = isOnline();
    const configured = isConfigured(cfg);

    const saved = await DB.getAll('ai_chats');
    chat = saved.sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || '')).slice(-50);

    root.innerHTML =
      '<div class="page-header">' +
        '<div><h2>AI Assistant</h2><p>Powered by your own provider. Runs only when online.</p></div>' +
        '<div style="display:flex;gap:8px;align-items:center;">' +
          '<span class="status-badge ' + (online ? 'online' : 'offline') + '">' + (online ? 'Online' : 'Offline') + '</span>' +
          '<button class="btn btn-ghost btn-sm" id="ai-config-btn">' + Utils.icon('settings') + 'Configure</button>' +
          '<button class="btn btn-ghost btn-sm" id="ai-reset-usage-btn" title="Reset token counter">' + Utils.icon('database') + 'Reset Counter</button>' +
        '</div>' +
      '</div>' +

      '<div id="token-bar-wrap">' + usageBarHtml() + '</div>' +

      (!online ? '<div class="card" style="margin-bottom:var(--space-4);border-color:#3a1f1f;"><div style="font-size:13px;color:#e07070;">' + Utils.icon('x') + ' You are offline. AI features require an internet connection.</div></div>' : '') +
      (!configured ? '<div class="card" style="margin-bottom:var(--space-4);"><div style="font-size:13px;color:var(--text-secondary);">' + Utils.icon('bot') + ' AI is not configured. Click <strong>Configure</strong> to add your provider details.</div></div>' : '') +

      '<div class="chat-box" id="chat-box">' +
        (chat.length ? chat.map(renderMsg).join('') : '<div class="chat-msg system">No messages yet. ' + (configured && online ? 'Ask something below.' : 'Configure AI first.') + '</div>') +
      '</div>' +

      '<div class="chat-input-bar">' +
        '<input class="input" id="chat-input" placeholder="Ask the assistant…" ' + (!configured || !online ? 'disabled' : '') + '>' +
        '<button class="btn btn-primary" id="chat-send"' + (!configured || !online ? ' disabled' : '') + '>' + Utils.icon('arrow-right') + 'Send</button>' +
        '<button class="btn btn-ghost" id="chat-clear" title="Clear chat">' + Utils.icon('trash') + '</button>' +
      '</div>';

    const box = document.getElementById('chat-box');
    box.scrollTop = box.scrollHeight;

    document.getElementById('ai-config-btn').addEventListener('click', () => openConfig(() => renderAssistant(root)));
    document.getElementById('ai-reset-usage-btn').addEventListener('click', () => {
      if (!confirm('Reset the token counter to zero?')) return;
      saveUsage({ prompt: 0, completion: 0, total: 0 });
      sessionUsage = { prompt: 0, completion: 0, total: 0 };
      Settings.set('aiLimitNotified', false);
      Notifications.info('Token counter reset');
      updateUsageUI();
    });
    document.getElementById('chat-clear').addEventListener('click', async () => {
      if (!confirm('Clear chat history?')) return;
      for (const m of chat) await DB.remove('ai_chats', m.id);
      chat = [];
      Notifications.info('Chat cleared');
      renderAssistant(root);
    });

    const input = document.getElementById('chat-input');
    const sendBtn = document.getElementById('chat-send');

    async function send() {
      const text = input.value.trim();
      if (!text) return;
      if (!isOnline()) { Notifications.error('You are offline'); return; }
      const c = getConfig();
      if (!isConfigured(c)) { Notifications.error('AI not configured'); return; }

      const userMsg = { id: Utils.uid(), role: 'user', content: text, createdAt: new Date().toISOString() };
      await DB.put('ai_chats', userMsg);
      chat.push(userMsg);
      input.value = '';
      box.innerHTML = chat.map(renderMsg).join('');
      box.scrollTop = box.scrollHeight;

      const pending = document.createElement('div');
      pending.className = 'chat-msg assistant';
      pending.textContent = 'Thinking…';
      box.appendChild(pending);
      box.scrollTop = box.scrollHeight;

      try {
        const ctx = await buildContext();
        const messages = [
          { role: 'system', content: 'You are the NEXUS OS AI assistant. Be concise. Context: ' + ctx },
          ...chat.slice(-10).map((m) => ({ role: m.role, content: m.content })),
          { role: 'user', content: text }
        ];

        const res = await fetch(c.baseUrl.replace(/\/$/, '') + '/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + c.apiKey },
          body: JSON.stringify({ model: c.model, messages })
        });

        if (res.status === 429) {
          throw new Error('Rate limit hit (429). Provider free-tier limit reached — wait and retry, or use a paid key.');
        }
        if (!res.ok) {
          const errText = await res.text();
          throw new Error('Provider error (' + res.status + '): ' + errText.slice(0, 200));
        }

        const data = await res.json();
        const reply = (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '(empty response)';

        // ✅ Token usage — OpenAI-compatible responses include a `usage` object
        if (data.usage) {
          addUsage(data.usage);
          updateUsageUI();
          checkLimit();
        } else {
          Notifications.info('Provider did not report token usage');
        }

        const aiMsg = { id: Utils.uid(), role: 'assistant', content: reply, createdAt: new Date().toISOString() };
        await DB.put('ai_chats', aiMsg);
        chat.push(aiMsg);
        box.innerHTML = chat.map(renderMsg).join('');
        box.scrollTop = box.scrollHeight;
      } catch (e) {
        console.error(e);
        pending.remove();
        Notifications.error(e.message || 'AI request failed');
      }
    }

    sendBtn.addEventListener('click', send);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } });
  }

  function renderMsg(m) {
    return '<div class="chat-msg ' + m.role + '">' + Utils.escapeHtml(m.content) + '</div>';
  }

  async function buildContext() {
    const [tasks, habits, goals] = await Promise.all([
      DB.getAll('tasks'), DB.getAll('habits'), DB.getAll('goals')
    ]);
    const pending = tasks.filter((t) => !t.completed).length;
    const done = tasks.filter((t) => t.completed).length;
    return 'User has ' + pending + ' pending tasks, ' + done + ' completed tasks, ' + habits.length + ' habits, ' + goals.length + ' goals. Today is ' + Utils.todayStr() + '.';
  }

  function openConfig(onSave) {
    const c = getConfig();
    const form = document.createElement('div');
    form.innerHTML =
      '<div class="field"><label>Enable AI</label><label class="switch"><input type="checkbox" id="ai-enabled"' + (c.enabled ? ' checked' : '') + '><span class="switch-track"></span></label></div>' +
      '<div class="field"><label>Provider base URL</label><input class="input" id="ai-base" placeholder="https://generativelanguage.googleapis.com/v1beta/openai" value="' + Utils.escapeHtml(c.baseUrl) + '"></div>' +
      '<div class="field"><label>API key</label><input class="input" type="password" id="ai-key" placeholder="AIza… or sk-…" value="' + Utils.escapeHtml(c.apiKey) + '"></div>' +
      '<div class="field"><label>Model</label><input class="input" id="ai-model" placeholder="gemini-2.5-flash" value="' + Utils.escapeHtml(c.model) + '"></div>' +
      '<div class="field"><label>Token limit (0 = no limit)</label><input class="input" type="number" id="ai-limit" min="0" value="' + Utils.escapeHtml(String(c.tokenLimit)) + '"></div>' +
      '<p class="muted" style="font-size:12px;">API key is stored in your browser LocalStorage only. Token limit is a soft counter — it triggers a notification in-app, it does not stop the provider from charging you.</p>';

    Modal.open({
      title: 'AI Configuration',
      content: form,
      actions: [
        { label: 'Cancel', variant: 'ghost', onClick: () => Modal.close() },
        { label: 'Save', variant: 'primary', onClick: async (o) => {
          Settings.set('aiEnabled', o.querySelector('#ai-enabled').checked);
          Settings.set('aiBaseUrl', o.querySelector('#ai-base').value.trim());
          Settings.set('aiApiKey', o.querySelector('#ai-key').value.trim());
          Settings.set('aiModel', o.querySelector('#ai-model').value.trim());
          const limit = parseInt(o.querySelector('#ai-limit').value, 10);
          Settings.set('aiTokenLimit', isNaN(limit) ? 0 : Math.max(0, limit));
          Settings.set('aiLimitNotified', false); // allow re-notification after limit change
          Modal.close();
          Notifications.success('AI settings saved');
          onSave();
        }}
      ]
    });
  }
})();
