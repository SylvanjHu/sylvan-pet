// ==UserScript==
// @name         Sylvan Pet · 豆包 / AI 网页版状态联动
// @namespace    https://sylvan.local/pet
// @version      1.0.0
// @description  在豆包网页版等 AI 聊天页面自动检测打字、生成中、完成状态，并实时同步到本地 Sylvan Pet（也可直接在页面右下角显示悬浮宠物）
// @match        https://www.doubao.com/*
// @match        https://doubao.com/*
// @match        https://claude.ai/*
// @match        https://chatgpt.com/*
// @match        https://gemini.google.com/*
// @grant        none
// ==/UserScript==

(() => {
  'use strict';

  const HUB = 'http://127.0.0.1:47921';
  const SITE = location.hostname.includes('doubao') ? '豆包'
    : location.hostname.includes('claude') ? 'Claude'
    : location.hostname.includes('chatgpt') ? 'ChatGPT'
    : location.hostname.includes('gemini') ? 'Gemini' : 'Web AI';

  let lastState = 'idle';
  let typingTimer = null;
  let wasGenerating = false;

  function pushState(state, label) {
    if (state === lastState && state !== 'done') return;
    lastState = state;
    // 1. Sync to local desktop hub
    fetch(`${HUB}/state`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state, label, source: SITE })
    }).catch(() => {});
    // 2. Sync to inline floating iframe if opened
    const frame = document.getElementById('sylvan-pet-frame');
    if (frame && frame.contentWindow) {
      frame.contentWindow.postMessage({ type: 'agent:state', state, label }, '*');
    }
  }

  // Detect user typing in chat input
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (!el) return;
    const editable = el.tagName === 'TEXTAREA' || el.isContentEditable || (el.tagName === 'INPUT' && el.type === 'text');
    if (!editable) return;
    pushState('typing', `${SITE} · 你正在输入`);
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => {
      if (lastState === 'typing') pushState('idle', `${SITE} · 等待发送`);
    }, 2400);
  }, true);

  // Detect "Stop generating" button to infer working / done
  function isGeneratingNow() {
    const btns = document.querySelectorAll('button, [role="button"]');
    for (const b of btns) {
      const txt = ((b.innerText || '') + ' ' + (b.getAttribute('aria-label') || '')).toLowerCase();
      if (txt.includes('停止生成') || txt.includes('停止回答') || txt.includes('stop generating') || txt.includes('stop response')) {
        return true;
      }
    }
    return false;
  }

  setInterval(() => {
    const gen = isGeneratingNow();
    if (gen && !wasGenerating) {
      wasGenerating = true;
      pushState('working', `${SITE} · 正在思考生成`);
    } else if (!gen && wasGenerating) {
      wasGenerating = false;
      pushState('done', `${SITE} · 回复完成`);
    }
  }, 600);

  // Optional collapsible mini pet widget in bottom-right corner
  const toggle = document.createElement('button');
  toggle.textContent = '🐿️';
  toggle.title = '显示 / 隐藏 Sylvan Pet';
  Object.assign(toggle.style, {
    position: 'fixed', right: '14px', bottom: '14px', zIndex: '2147483646',
    width: '34px', height: '34px', borderRadius: '50%',
    border: '1px solid rgba(148,163,184,0.35)', background: 'rgba(24,27,33,0.82)',
    color: '#fff', cursor: 'pointer', fontSize: '16px', backdropFilter: 'blur(6px)'
  });
  document.body.appendChild(toggle);

  let box = null;
  toggle.addEventListener('click', () => {
    if (box) { box.remove(); box = null; return; }
    box = document.createElement('div');
    Object.assign(box.style, {
      position: 'fixed', right: '14px', bottom: '56px', zIndex: '2147483646',
      width: '320px', height: '214px', borderRadius: '10px', overflow: 'hidden',
      boxShadow: '0 8px 28px rgba(0,0,0,0.22)', border: '1px solid rgba(148,163,184,0.25)'
    });
    const iframe = document.createElement('iframe');
    iframe.id = 'sylvan-pet-frame';
    iframe.src = `${HUB}/?sync=1&minimal=1`;
    Object.assign(iframe.style, { width: '100%', height: '100%', border: '0', display: 'block' });
    box.appendChild(iframe);
    document.body.appendChild(box);
  });
})();
