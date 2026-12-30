/* js/modules/assistant.js */
(function () {
  'use strict';

  var sessionUsage = { prompt: 0, completion: 0, total: 0 };
  var sending = false;

  function isConfigured(cfg) {
    return Boolean(cfg.aiEnabled && cfg.aiBaseUrl && cfg.aiModel && cfg.aiApiKey);
  }

  function openConfigModal() {
    var cfg = Settings.getAll();
    var body = '<div class="field"><label class="row" style="gap:8px;cursor:pointer">'
      + '<input type="checkbox" id="ai-en"' + (cfg.aiEnabled ? ' checked' : '') + '> <span>Enable AI Assistant (Online Only)</span></label></div>'
      + '<div class="field"><label for="ai-url">Provider Base URL (OpenAI-compatible)</label><input class="input" id="ai-url" value="' + Utils.escapeHtml(cfg.aiBaseUrl || '') + '" placeholder="https://generativelanguage.googleapis.com/v1beta/openai"></div>'
      + '<div class="field"><label for="ai-key">API Key</label><input type="password" class="input" id="ai-key" value="' + Utils.escapeHtml(cfg.aiApiKey || '') + '" placeholder="Paste your API key"></div>'
      + '<div class="grid-2">'
      + '<div class="field"><label for="ai-model">Model</label><input class="input" id="ai-model" value="' + Utils.escapeHtml(cfg.aiModel || '') + '" placeholder="gemini-2.5-flash"></div>'
      + '<div class="field"><label for="ai-limit">Token Warning Limit</label><input type="number" min="1000" step="1000" class="input" id="ai-limit" value="' + Utils.escapeHtml(cfg.aiTokenLimit || 100000) + '"></div>'
      + '</div>'
      + '<div class="ai-help-box">'
      + '<strong>Quick Provider Reference</strong>'
      + '<div>• <strong>Google Gemini (free):</strong> https://ai.google.dev → Get API key | Base URL: <code>https://generativelanguage.googleapis.com/v1beta/openai</code> | Model: <code>gemini-2.5-flash</code></div>'
      + '<div>• <strong>Groq (free):</strong> https://console.groq.com | Base URL: <code>https://api.groq.com/openai/v1</code> | Model: <code>llama-3.3-70b-versatile</code></div>'
      + '<div>• <strong>OpenRouter:</strong> https://openrouter.ai | Base URL: <code>https://openrouter.ai/api/v1</code></div>'
      + '<div>• <strong>Ollama (local, no key):</strong> Base URL: <code>http://localhost:11434/v1</code> | Dummy key: <code>ollama</code></div>'
      + '<div class="text-muted">Full guide: <code>ai-setup.md</code> in the repository root.</div>'
      + '<div class="text-muted">Security: Your API key is stored only in browser LocalStorage and sent only to the provider URL you configure.</div>'
      + '</div>';

    Modal.open({
      title: 'Configure AI Assistant',
      body: body,
      actions: [
        { label: 'Cancel', variant: 'ghost', onClick: Modal.close },
        {
          label: 'Save Configuration',
          variant: 'primary',
          onClick: function (el, close) {
            var baseUrl = el.querySelector('#ai-url').value.trim().replace(/\/+$/, '');
            var limit = Math.max(1000, Number(el.querySelector('#ai-limit').value) || 100000);
            var currentUsage = Settings.get('aiUsage') || { prompt: 0, completion: 0, total: 0 };
            Settings.update({
              aiEnabled: el.querySelector('#ai-en').checked,
              aiBaseUrl: baseUrl,
              aiApiKey: el.querySelector('#ai-key').value.trim(),
              aiModel: el.querySelector('#ai-model').value.trim(),
              aiTokenLimit: limit,
              aiLimitNotified: currentUsage.total >= limit ? Settings.get('aiLimitNotified') : false
            });
            close();
            Notifications.success('AI settings saved');
            Router.render();
          }
        }
      ]
    });
  }

  function buildSystemContext() {
    return Promise.all([DB.getAll('tasks'), DB.getAll('habits'), DB.getAll('goals')]).then(function (res) {
      var pending = res[0].filter(function (t) { return t.status !== 'done'; }).length;
      return 'You are the NEXUS OS personal productivity assistant. Be concise, practical, and clear. '
        + 'Current local context: Today is ' + Utils.todayStr()
        + ', pending tasks: ' + pending
        + ', tracked habits: ' + res[1].length
        + ', goals: ' + res[2].length + '.';
    });
  }

  function sendPrompt(text, history) {
    var cfg = Settings.getAll();
    if (!navigator.onLine) {
      Notifications.error('You are offline. AI Assistant requires an internet connection.');
      return Promise.resolve();
    }
    if (!isConfigured(cfg)) {
      Notifications.error('Configure AI Assistant before sending messages.');
      return Promise.resolve();
    }
    sending = true;
    var userMsg = { id: Utils.uid('chat'), role: 'user', content: text, createdAt: new Date().toISOString() };

    return DB.put('ai_chats', userMsg)
      .then(function () { return buildSystemContext(); })
      .then(function (sysText) {
        var recent = history.slice(-12).map(function (m) { return { role: m.role, content: m.content }; });
        recent.push({ role: 'user', content: text });
        var endpoint = cfg.aiBaseUrl.replace(/\/+$/, '') + '/chat/completions';
        return fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + cfg.aiApiKey
          },
          body: JSON.stringify({
            model: cfg.aiModel,
            messages: [{ role: 'system', content: sysText }].concat(recent)
          })
        });
      })
      .then(function (resp) {
        if (resp.status === 429) {
          throw new Error('Rate limit hit (429). Provider free-tier limit reached — wait and retry, or use a paid key.');
        }
        if (!resp.ok) {
          return resp.text().then(function (t) {
            throw new Error('Provider error (' + resp.status + '): ' + (t || resp.statusText).slice(0, 180));
          });
        }
        return resp.json();
      })
      .then(function (data) {
        var reply = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
        if (!reply) throw new Error('Provider returned an empty response.');

        if (data.usage) {
          var pt = Number(data.usage.prompt_tokens) || 0;
          var ct = Number(data.usage.completion_tokens) || 0;
          var tt = Number(data.usage.total_tokens) || (pt + ct);
          sessionUsage.prompt += pt;
          sessionUsage.completion += ct;
          sessionUsage.total += tt;

          var prev = Settings.get('aiUsage') || { prompt: 0, completion: 0, total: 0 };
          var nextUsage = {
            prompt: (prev.prompt || 0) + pt,
            completion: (prev.completion || 0) + ct,
            total: (prev.total || 0) + tt
          };
          var limit = Number(Settings.get('aiTokenLimit')) || 100000;
          var already = Boolean(Settings.get('aiLimitNotified'));
          Settings.update({ aiUsage: nextUsage });
          if (nextUsage.total >= limit && !already) {
            Settings.set('aiLimitNotified', true);
            Notifications.error('AI token usage crossed your configured limit (' + limit.toLocaleString() + ' tokens).');
          }
        }

        return DB.put('ai_chats', {
          id: Utils.uid('chat'),
          role: 'assistant',
          content: String(reply),
          createdAt: new Date().toISOString()
        });
      })
      .catch(function (err) {
        Notifications.error(err.message || 'AI request failed');
      })
      .finally(function () {
        sending = false;
        Router.render();
      });
  }

  function render(container) {
    return DB.getAll('ai_chats').then(function (chats) {
      chats.sort(function (a, b) { return String(a.createdAt || '').localeCompare(String(b.createdAt || '')); });
      var cfg = Settings.getAll();
      var online = navigator.onLine;
      var ready = online && isConfigured(cfg);
      var usage = cfg.aiUsage || { prompt: 0, completion: 0, total: 0 };
      var limit = Number(cfg.aiTokenLimit) || 100000;
      var pct = Math.min(100, Math.round((usage.total / Math.max(1, limit)) * 100));
      var overLimit = usage.total >= limit;

      var statusBadge = !online
        ? '<span class="badge badge-danger">Offline</span>'
        : isConfigured(cfg)
          ? '<span class="badge badge-success">Connected · ' + Utils.escapeHtml(cfg.aiModel) + '</span>'
          : '<span class="badge">Not configured</span>';

      var noticeHtml = '';
      if (!online) {
        noticeHtml = '<div class="notice-banner warn"><span>You are currently offline. AI Assistant requires an internet connection; all other NEXUS OS modules work offline.</span></div>';
      } else if (!isConfigured(cfg)) {
        noticeHtml = '<div class="notice-banner"><span>AI Assistant is optional and not configured yet. Add your own API key to enable chat.</span><button type="button" class="btn btn-sm btn-primary" id="ai-notice-cfg">Configure</button></div>';
      }

      var limitBanner = overLimit
        ? '<div class="notice-banner danger"><span>Token usage (' + usage.total.toLocaleString() + ') has reached your configured warning limit (' + limit.toLocaleString() + ').</span></div>'
        : '';

      container.innerHTML = '<div class="stack">'
        + '<div class="page-head">'
        + '<div><div class="row" style="gap:10px"><h2>AI Assistant</h2>' + statusBadge + '</div>'
        + '<p class="page-sub">Optional bring-your-own-key assistant over OpenAI-compatible APIs.</p></div>'
        + '<div class="row">'
        + '<button type="button" class="btn btn-sm" id="ai-reset-btn">Reset Counter</button>'
        + '<button type="button" class="btn btn-sm" id="ai-clear-btn">Clear Chat</button>'
        + '<button type="button" class="btn btn-primary btn-sm" id="ai-cfg-btn">Configure</button>'
        + '</div></div>'
        + noticeHtml
        + limitBanner

        + '<div class="token-bar">'
        + '<div class="token-stats">'
        + '<span>Session: <strong>' + sessionUsage.prompt.toLocaleString() + '</strong> in / <strong>' + sessionUsage.completion.toLocaleString() + '</strong> out</span>'
        + '<span>Total: <strong>' + usage.total.toLocaleString() + '</strong> / ' + limit.toLocaleString() + ' (' + pct + '%)</span>'
        + '</div>'
        + '<div class="progress"><div class="progress-bar ' + (overLimit ? 'danger' : pct >= 80 ? 'warn' : '') + '" style="width:' + pct + '%"></div></div>'
        + '</div>'

        + '<div class="chat-box">'
        + '<div class="chat-messages" id="chat-messages">'
        + (chats.length
          ? chats.map(function (m) {
              return '<div class="chat-msg ' + (m.role === 'user' ? 'user' : 'assistant') + '">'
                + '<div>' + Utils.escapeHtml(m.content) + '</div>'
                + '<div class="chat-msg-meta">' + Utils.escapeHtml(Utils.formatTime(m.createdAt)) + '</div>'
                + '</div>';
            }).join('')
          : '<div class="empty-state">' + Utils.icon('bot') + '<h3>No messages yet</h3><p>' + (ready ? 'Ask anything about your schedule, tasks, or goals.' : 'Configure your provider to start chatting.') + '</p></div>')
        + '</div>'
        + '<form class="chat-form" id="chat-form">'
        + '<input type="text" class="input" id="chat-input" placeholder="' + (ready ? 'Message AI Assistant...' : 'Configure AI Assistant while online to chat') + '"' + (ready && !sending ? '' : ' disabled') + ' autocomplete="off">'
        + '<button type="submit" class="btn btn-primary"' + (ready && !sending ? '' : ' disabled') + '>' + Utils.icon('send') + '<span>' + (sending ? 'Sending...' : 'Send') + '</span></button>'
        + '</form>'
        + '</div>'
        + '</div>';

      var msgBox = document.getElementById('chat-messages');
      if (msgBox) msgBox.scrollTop = msgBox.scrollHeight;

      document.getElementById('ai-cfg-btn').addEventListener('click', openConfigModal);
      var noticeCfg = document.getElementById('ai-notice-cfg');
      if (noticeCfg) noticeCfg.addEventListener('click', openConfigModal);

      document.getElementById('ai-clear-btn').addEventListener('click', function () {
        Modal.confirm('Clear chat history', 'Delete all saved AI chat messages?', function () {
          DB.clearStore('ai_chats').then(function () {
            Notifications.info('Chat history cleared');
            Router.render();
          });
        }, 'Clear Chat');
      });

      document.getElementById('ai-reset-btn').addEventListener('click', function () {
        Modal.confirm('Reset token counter', 'Reset persisted and session token counters to zero?', function () {
          sessionUsage = { prompt: 0, completion: 0, total: 0 };
          Settings.update({ aiUsage: { prompt: 0, completion: 0, total: 0 }, aiLimitNotified: false });
          Notifications.info('Token counter reset');
          Router.render();
        }, 'Reset');
      });

      document.getElementById('chat-form').addEventListener('submit', function (e) {
        e.preventDefault();
        if (!ready || sending) return;
        var input = document.getElementById('chat-input');
        var text = input.value.trim();
        if (!text) return;
        input.value = '';
        sendPrompt(text, chats);
      });

      var onNetChange = function () { Router.render(); };
      window.addEventListener('online', onNetChange);
      window.addEventListener('offline', onNetChange);
      return function () {
        window.removeEventListener('online', onNetChange);
        window.removeEventListener('offline', onNetChange);
      };
    });
  }

  Router.register('assistant', { title: 'AI Assistant', icon: 'bot', render: render });
})();
