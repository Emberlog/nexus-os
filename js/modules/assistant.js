(function () {
  Router.register('assistant', { title: 'AI Assistant', render: renderAssistant });

  let chat = [];

  function getConfig() {
    return {
      baseUrl: Settings.get('aiBaseUrl') || '',
      apiKey: Settings.get('aiApiKey') || '',
      model: Settings.get('aiModel') || 'gpt-4o-mini',
      enabled: Settings.get('aiEnabled') || false
    };
  }

  function isOnline() { return navigator.onLine !== false; }

  function isConfigured(cfg) { return cfg.enabled && cfg.baseUrl && cfg.apiKey && cfg.model; }

  async function renderAssistant(root) {
    const cfg = getConfig();
    const online = isOnline();
    const configured = isConfigured(cfg);

    // Load chat history
    const saved = await DB.getAll('ai_chats');
    chat = saved.sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || '')).slice(-50);

    root.innerHTML =
      '<div class="page-header">' +
        '<div><h2>AI Assistant</h2><p>Powered by your own provider. Runs only when online.</p></div>' +
        '<div style="display:flex;gap:8px;align-items:center;">' +
          '<span class="status-badge ' + (online ? 'online' : 'offline') + '">' + (online ? 'Online' : 'Offline') + '</span>' +
          '<button class="btn btn-ghost btn-sm" id="ai-config-btn">' + Utils.icon('settings') + 'Configure</button>' +
        '</div>' +
      '</div>' +

      (!online ? '<div class="card" style="margin-bottom:var(--space-4);border-color:#3a1f1f;"><div style="font-size:13px;color:#e07070;">' + Utils.icon('x') + ' You are offline. AI features require an internet connection to reach your configured provider.</div></div>' : '') +
      (!configured ? '<div class="card" style="margin-bottom:var(--space-4);"><div style="font-size:13px;color:var(--text-secondary);">' + Utils.icon('bot') + ' AI is not configured. Click <strong>Configure</strong> above to add your provider details. Your API key is stored locally in your browser only — never sent anywhere except your chosen provider.</div></div>' : '') +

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

      // Add a "typing" placeholder
      const pending = document.createElement('div');
      pending.className = 'chat-msg assistant';
      pending.textContent = 'Thinking…';
      box.appendChild(pending);
      box.scrollTop = box.scrollHeight;

      try {
        // Gather light context
        const ctx = await buildContext();
        const messages = [
          { role: 'system', content: 'You are the NEXUS OS AI assistant. You help the user with productivity, planning and answering questions about their local data. Be concise. Context: ' + ctx },
          ...chat.slice(-10).map((m) => ({ role: m.role, content: m.content })),
          { role: 'user', content: text }
        ];

        const res = await fetch(c.baseUrl.replace(/\/$/, '') + '/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + c.apiKey },
          body: JSON.stringify({ model: c.model, messages })
        });
        if (!res.ok) {
          const errText = await res.text();
          throw new Error('Provider error (' + res.status + '): ' + errText.slice(0, 200));
        }
        const data = await res.json();
        const reply = (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '(empty response)';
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
      '<div class="field"><label>Provider base URL</label><input class="input" id="ai-base" placeholder="https://api.openai.com/v1" value="' + Utils.escapeHtml(c.baseUrl) + '"></div>' +
      '<div class="field"><label>API key</label><input class="input" type="password" id="ai-key" placeholder="sk-…" value="' + Utils.escapeHtml(c.apiKey) + '"></div>' +
      '<div class="field"><label>Model</label><input class="input" id="ai-model" placeholder="gpt-4o-mini" value="' + Utils.escapeHtml(c.model) + '"></div>' +
      '<p class="muted" style="font-size:12px;">Your API key is stored in your browser LocalStorage only. It is sent only to the provider URL above. Never share your device or browser profile with untrusted users. Consider using a provider with usage limits.</p>';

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
          Modal.close();
          Notifications.success('AI settings saved');
          onSave();
        }}
      ]
    });
  }
})();
