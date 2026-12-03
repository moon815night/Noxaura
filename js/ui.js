/**
 * 动态计算并更新消息气泡 SVG 虚线外框路径及系统美化动态挂载模块
 */
function updateBubbleSVG(wrapper) {
  if (wrapper.classList.contains('image-wrapper') || wrapper.classList.contains('sticker-wrapper')) return;

  const bubble = wrapper.querySelector('.bubble');
  const svg = wrapper.querySelector('.bubble-svg');
  if (!bubble || !svg) return;
  const path = svg.querySelector('path');
  if (!path) return;

  const w = bubble.offsetWidth;
  const h = bubble.offsetHeight;
  const isMe = wrapper.closest('.msg-row').classList.contains('me');

  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);

  // 「正在回复」的气泡要更扁圆，圆角跟着气泡高度走（最高不超过半个高度）
  const isTyping = wrapper.classList.contains('typing-wrapper');
  const r = isTyping ? Math.min(17, Math.floor(h / 2)) : 12;

  let d = '';
  if (isMe) {
    d = `M ${r} 0 L ${w - r} 0 A ${r} ${r} 0 0 1 ${w} ${r} L ${w} ${h - 2} L ${w} ${h} L ${w - 6} ${h} L ${r} ${h} A ${r} ${r} 0 0 1 0 ${h - r} L 0 ${r} A ${r} ${r} 0 0 1 ${r} 0 Z`;
  } else {
    d = `M ${r} 0 L ${w - r} 0 A ${r} ${r} 0 0 1 ${w} ${r} L ${w} ${h - r} A ${r} ${r} 0 0 1 ${w - r} ${h} L 6 ${h} L 0 ${h} L 0 ${h - 2} L 0 ${r} A ${r} ${r} 0 0 1 ${r} 0 Z`;
  }
  path.setAttribute('d', d);
}

function refreshAllBubbles() {
  document.querySelectorAll('.bubble-wrapper').forEach(updateBubbleSVG);
}

function scrollToBottom(chatContent) {
  if (!chatContent) return;
  // 表情 / 拍一拍 面板是浮层，聊天区会给面板留出等高的下边距，
  // 所以直接滚到底，最后一条消息就正好露在面板上方
  chatContent.scrollTop = chatContent.scrollHeight;
}

/* ==================== 「正在回复」气泡 ==================== */
// 铅笔 + 文字 + 三个点，样式在 css/messages.css 里

const TYPING_TEXT = '小狗正在敲键盘';

const TYPING_PENCIL_SVG = `
  <svg width="21" height="24" viewBox="0 0 26 30" fill="none" stroke="currentColor"
       stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <g transform="rotate(30 13 13)">
      <path d="M9.6 5.4Q13 4.4 16.4 5.4L16.1 14.2Q13 15.1 9.9 14.2Z"/>
      <path d="M9.7 8.6Q13 9.4 16.3 8.6"/>
      <path d="M9.9 14.2L13 21L16.1 14.2"/>
      <path d="M11.9 18.4L13 21.3L14.1 18.4" fill="currentColor" stroke="none"/>
    </g>
    <path class="pencil-trail" d="M4 24.8c1.6-1.3 3.2 1.3 4.8 0s3.2 1.3 4.8 0"/>
  </svg>`;

let typingRow = null;
let typingPending = 0;
let typingSafetyTimer = null;

function removeTypingRow() {
  if (!typingRow) return;
  const row = typingRow;
  typingRow = null;
  row.classList.add('typing-hide');
  setTimeout(() => row.remove(), 200);
}

/**
 * 显示「正在回复」气泡（对方那一侧）
 * 多次调用只会有一个气泡，hide 的次数对上才真正消失
 */
function showTypingIndicator() {
  const chatContent = document.getElementById('chat-content');
  if (!chatContent) return;

  typingPending++;

  // 兜底：万一回复没来（出错、被中断），20 秒后自己收掉
  clearTimeout(typingSafetyTimer);
  typingSafetyTimer = setTimeout(() => {
    typingPending = 0;
    removeTypingRow();
  }, 20000);

  if (typingRow && typingRow.isConnected) {
    scrollToBottom(chatContent);
    return;
  }

  // 上一条还在淡出就先清掉，别叠出两个
  chatContent.querySelectorAll('.typing-row.typing-hide').forEach(el => el.remove());

  const row = document.createElement('div');
  row.className = 'msg-row opponent typing-row';
  row.setAttribute('aria-live', 'polite');
  row.setAttribute('aria-label', TYPING_TEXT);

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.className = 'dict-checkbox msg-select-checkbox';
  row.appendChild(checkbox);

  const avatar = document.createElement('div');
  avatar.className = 'avatar';

  const col = document.createElement('div');
  col.className = 'msg-column';

  const wrapper = document.createElement('div');
  wrapper.className = 'bubble-wrapper typing-wrapper';

  const bubble = document.createElement('div');
  bubble.className = 'bubble typing-bubble';

  const pencil = document.createElement('span');
  pencil.className = 'typing-pencil';
  pencil.innerHTML = TYPING_PENCIL_SVG;
  bubble.appendChild(pencil);

  const group = document.createElement('span');
  group.className = 'typing-bounce';

  const text = document.createElement('span');
  text.className = 'typing-text';
  text.textContent = TYPING_TEXT;
  group.appendChild(text);

  const dots = document.createElement('span');
  dots.className = 'typing-dots';
  dots.innerHTML = '<i></i><i></i><i></i>';
  group.appendChild(dots);

  bubble.appendChild(group);
  wrapper.appendChild(bubble);

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'bubble-svg');
  svg.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'path'));
  wrapper.appendChild(svg);

  col.appendChild(wrapper);
  row.appendChild(avatar);
  row.appendChild(col);
  chatContent.appendChild(row);

  typingRow = row;
  updateBubbleSVG(wrapper);
  setTimeout(() => updateBubbleSVG(wrapper), 0);
  scrollToBottom(chatContent);
}

function hideTypingIndicator() {
  typingPending = Math.max(0, typingPending - 1);
  if (typingPending > 0) return;
  clearTimeout(typingSafetyTimer);
  removeTypingRow();
}

window.showTypingIndicator = showTypingIndicator;
window.hideTypingIndicator = hideTypingIndicator;

let lastDisplayedDateKey = null;

function checkAndAppendDateDivider(chatContent, dateObj) {
  const date = dateObj || new Date();
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const dateKey = `${year}-${month}-${day}`;

  if (lastDisplayedDateKey !== dateKey) {
    lastDisplayedDateKey = dateKey;
    const divider = document.createElement('div');
    divider.className = 'chat-date-divider';
    divider.innerHTML = `<span>${year}年${month}月${day}日</span>`;
    chatContent.appendChild(divider);
  }
}

function formatMsgTime(dateObj) {
  const date = dateObj || new Date();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

/**
 * 自动滚动至原话并高亮 2 秒
 */
function highlightOriginalMessage(msgId) {
  if (!msgId) return;
  const targetRow = document.querySelector(`.msg-row[data-msg-id="${msgId}"]`);
  if (!targetRow) return;

  targetRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
  targetRow.classList.add('highlight-flash');
  setTimeout(() => {
    targetRow.classList.remove('highlight-flash');
  }, 2000);
}

/**
 * 挂载引用块与注释块 DOM 结构
 */
function renderQuoteAndAnnotation(bubble, wrapper, msgData) {
  // 引用块
  if (msgData.quote && msgData.quote.text) {
    const qEl = document.createElement('div');
    qEl.className = 'bubble-quote collapsed';
    qEl.textContent = `引用: ${msgData.quote.text}`;
    qEl.addEventListener('click', (e) => {
      e.stopPropagation();
      qEl.classList.toggle('collapsed');
      updateBubbleSVG(wrapper);
      if (msgData.quote.id) {
        highlightOriginalMessage(msgData.quote.id);
      }
    });
    bubble.insertBefore(qEl, bubble.firstChild);
  }

  // 注释块
  if (msgData.annotation) {
    let aEl = bubble.querySelector('.bubble-annotation');
    if (!aEl) {
      aEl = document.createElement('div');
      aEl.className = 'bubble-annotation collapsed';
      bubble.appendChild(aEl);
    }
    aEl.textContent = `注释: ${msgData.annotation}`;
    aEl.onclick = (e) => {
      e.stopPropagation();
      aEl.classList.toggle('collapsed');
      updateBubbleSVG(wrapper);
    };
  } else {
    const existing = bubble.querySelector('.bubble-annotation');
    if (existing) existing.remove();
  }
}

/**
 * 动态应用系统美化与定制样式到页面 DOM
 */
function applySystemStyles() {
  if (!window.SystemState) return;
  const s = window.SystemState.getSettings();

  const nameEl = document.getElementById('display-contact-name');
  if (nameEl) nameEl.textContent = s.nicknames.opponent || '顾时夜';

  let styleEl = document.getElementById('dynamic-system-styles');
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = 'dynamic-system-styles';
    document.head.appendChild(styleEl);
  }

  let fontFaceCss = '';
  if (s.fonts && s.fonts.fontCustom) {
    fontFaceCss = `@font-face { font-family: 'CustomLoveFont'; src: url('${s.fonts.fontCustom}'); } * { font-family: 'CustomLoveFont', -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif !important; }`;
  }

  let chatBgCss = '';
  if (s.chatBg.type === 'image' && s.chatBg.image) {
    chatBgCss = `background-image: url('${s.chatBg.image}') !important; background-size: cover !important; background-position: center !important;`;
  } else if (s.chatBg.type === 'gradient') {
    if (s.chatBg.gradientType === 'solid') {
      chatBgCss = `background: ${s.chatBg.color1} !important;`;
    } else if (s.chatBg.gradientType === 'linear') {
      chatBgCss = `background: linear-gradient(180deg, ${s.chatBg.color1} 0%, ${s.chatBg.color2} 100%) !important;`;
    } else {
      chatBgCss = `background: radial-gradient(circle at center, ${s.chatBg.color1} 0%, ${s.chatBg.color2} 100%) !important;`;
    }
  }

  let barBgCss = '';
  if (s.theme.topBottomImg) {
    barBgCss = `background-image: url('${s.theme.topBottomImg}') !important; background-size: cover !important;`;
  } else {
    barBgCss = `background-color: ${s.theme.topBottomBg || '#eef8f0'} !important;`;
  }

  let avatarOpponentCss = s.avatars.opponent ? `background-image: url('${s.avatars.opponent}') !important; background-size: cover !important;` : '';
  let avatarMeCss = s.avatars.me ? `background-image: url('${s.avatars.me}') !important; background-size: cover !important;` : '';

  styleEl.innerHTML = `
    ${fontFaceCss}
    .chat-app { ${chatBgCss} }
    .top-bar, .bottom-bar, .feature-panel, .sticker-panel { ${barBgCss} }
    
    .msg-row.opponent .avatar { ${avatarOpponentCss} }
    .msg-row.me .avatar { ${avatarMeCss} }

    .msg-row.opponent .bubble {
      background-color: ${s.bubbles.opponent.bgColor} !important;
      color: ${s.bubbles.opponent.textColor} !important;
      font-size: ${s.bubbles.opponent.fontSize}px !important;
    }
    .msg-row.opponent .bubble-svg path {
      stroke: ${s.bubbles.opponent.strokeColor} !important;
    }

    .msg-row.me .bubble {
      background-color: ${s.bubbles.me.bgColor} !important;
      color: ${s.bubbles.me.textColor} !important;
      font-size: ${s.bubbles.me.fontSize}px !important;
    }
    .msg-row.me .bubble-svg path {
      stroke: ${s.bubbles.me.strokeColor} !important;
    }

    ${s.bubbles.css || ''}
    ${s.theme.css || ''}
  `;

  refreshAllBubbles();
}

function createMsgRowBase(isMe, timestamp, msgId) {
  const ts = timestamp || Date.now();
  const dateObj = new Date(ts);
  const chatContent = document.getElementById('chat-content');
  checkAndAppendDateDivider(chatContent, dateObj);

  const row = document.createElement('div');
  row.className = `msg-row ${isMe ? 'me' : 'opponent'}`;
  row.setAttribute('data-msg-id', msgId);

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.className = 'dict-checkbox msg-select-checkbox';
  row.appendChild(checkbox);

  const avatar = document.createElement('div');
  avatar.className = 'avatar';

  const col = document.createElement('div');
  col.className = 'msg-column';

  return { row, avatar, col, dateObj, chatContent };
}

function appendMessage(chatContent, text, isMe = true, timestamp = null, saveToHistory = true, quoteData = null, annotationText = null, existingMsgId = null) {
  const msgId = existingMsgId || ('m_' + Date.now() + '_' + Math.floor(Math.random() * 1000));
  const { row, avatar, col, dateObj } = createMsgRowBase(isMe, timestamp, msgId);

  const wrapper = document.createElement('div');
  wrapper.className = 'bubble-wrapper';

  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  
  const textNode = document.createElement('span');
  textNode.className = 'bubble-text-node';
  textNode.textContent = text;
  bubble.appendChild(textNode);

  const msgData = { id: msgId, text, isMe, timestamp: timestamp || Date.now(), quote: quoteData, annotation: annotationText };
  renderQuoteAndAnnotation(bubble, wrapper, msgData);

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'bubble-svg');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  svg.appendChild(path);

  wrapper.appendChild(bubble);
  wrapper.appendChild(svg);

  const timeEl = document.createElement('div');
  timeEl.className = 'msg-time';
  timeEl.textContent = formatMsgTime(dateObj);

  col.appendChild(wrapper);
  col.appendChild(timeEl);

  row.appendChild(avatar);
  row.appendChild(col);

  chatContent.appendChild(row);
  updateBubbleSVG(wrapper);
  scrollToBottom(chatContent);

  setTimeout(() => { updateBubbleSVG(wrapper); }, 0);

  if (saveToHistory && window.ChatState) {
    window.ChatState.addMessage({ id: msgId, type: 'text', text, isMe, timestamp: Date.now(), quote: quoteData, annotation: annotationText });
  }

  return msgId;
}

function updateMessageInDOM(msgId, newText) {
  const row = document.querySelector(`.msg-row[data-msg-id="${msgId}"]`);
  if (!row) return;
  const textNode = row.querySelector('.bubble-text-node');
  if (textNode) textNode.textContent = newText;
  const wrapper = row.querySelector('.bubble-wrapper');
  if (wrapper) updateBubbleSVG(wrapper);
}

function appendImageMessage(chatContent, imgSrc, isMe = true, timestamp = null, saveToHistory = true, quoteData = null, annotationText = null, existingMsgId = null) {
  const msgId = existingMsgId || ('m_' + Date.now() + '_' + Math.floor(Math.random() * 1000));
  const { row, avatar, col, dateObj } = createMsgRowBase(isMe, timestamp, msgId);

  const wrapper = document.createElement('div');
  wrapper.className = 'bubble-wrapper image-wrapper';

  const bubble = document.createElement('div');
  bubble.className = 'bubble bubble-image';

  const img = document.createElement('img');
  img.className = 'bubble-image-img';
  img.src = imgSrc;
  img.onload = () => { scrollToBottom(chatContent); };
  img.addEventListener('click', (e) => {
    if (window.isLongPressing) return;
    const ctxOverlay = document.getElementById('context-menu-overlay');
    if (ctxOverlay && ctxOverlay.classList.contains('show')) return;
    const imageOverlay = document.getElementById('image-overlay');
    const imageOverlayImg = document.getElementById('image-overlay-img');
    if (imageOverlay && imageOverlayImg) {
      imageOverlayImg.src = imgSrc;
      imageOverlay.classList.add('show');
    }
  });

  renderQuoteAndAnnotation(bubble, wrapper, { id: msgId, quote: quoteData, annotation: annotationText });
  bubble.appendChild(img);
  wrapper.appendChild(bubble);

  const timeEl = document.createElement('div');
  timeEl.className = 'msg-time';
  timeEl.textContent = formatMsgTime(dateObj);

  col.appendChild(wrapper);
  col.appendChild(timeEl);

  row.appendChild(avatar);
  row.appendChild(col);

  chatContent.appendChild(row);
  scrollToBottom(chatContent);

  if (saveToHistory && window.ChatState) {
    window.ChatState.addMessage({ id: msgId, type: 'image', src: imgSrc, isMe, timestamp: Date.now(), quote: quoteData, annotation: annotationText });
  }

  return msgId;
}

function appendPatMessage(chatContent, text, timestamp = null, saveToHistory = true, existingMsgId = null, isMe = true) {
  const msgId = existingMsgId || ('m_' + Date.now() + '_' + Math.floor(Math.random() * 1000));
  const dateObj = new Date(timestamp || Date.now());
  checkAndAppendDateDivider(chatContent, dateObj);

  const divider = document.createElement('div');
  divider.className = `chat-pat-divider ${isMe ? 'mine' : 'his'}`;
  divider.setAttribute('data-msg-id', msgId);
  divider.innerHTML = `<span>${text}</span>`;
  chatContent.appendChild(divider);
  scrollToBottom(chatContent);

  if (saveToHistory && window.ChatState) {
    window.ChatState.addMessage({ id: msgId, type: 'pat', text, isMe, timestamp: Date.now() });
  }

  return msgId;
}

function appendStickerMessage(chatContent, imgSrc, isMe = true, timestamp = null, saveToHistory = true, quoteData = null, annotationText = null, existingMsgId = null) {
  const msgId = existingMsgId || ('m_' + Date.now() + '_' + Math.floor(Math.random() * 1000));
  const { row, avatar, col, dateObj } = createMsgRowBase(isMe, timestamp, msgId);

  const wrapper = document.createElement('div');
  wrapper.className = 'bubble-wrapper sticker-wrapper';

  const bubble = document.createElement('div');
  bubble.className = 'bubble bubble-sticker';

  const img = document.createElement('img');
  img.className = 'sticker-img';
  img.src = imgSrc;
  img.onload = () => { scrollToBottom(chatContent); };

  renderQuoteAndAnnotation(bubble, wrapper, { id: msgId, quote: quoteData, annotation: annotationText });
  bubble.appendChild(img);
  wrapper.appendChild(bubble);

  const timeEl = document.createElement('div');
  timeEl.className = 'msg-time';
  timeEl.textContent = formatMsgTime(dateObj);

  col.appendChild(wrapper);
  col.appendChild(timeEl);

  row.appendChild(avatar);
  row.appendChild(col);

  chatContent.appendChild(row);
  scrollToBottom(chatContent);

  if (saveToHistory && window.ChatState) {
    window.ChatState.addMessage({ id: msgId, type: 'sticker', src: imgSrc, isMe, timestamp: Date.now(), quote: quoteData, annotation: annotationText });
  }

  return msgId;
}

/**
 * 在消息时间左边加「已读不回」标记
 * 标记内容/颜色来自 设置 → 回复策略
 */
function applyNoReplyMark(msgId) {
  if (!msgId) return;
  const row = document.querySelector(`.msg-row[data-msg-id="${msgId}"]`);
  if (!row) return;
  const timeEl = row.querySelector('.msg-time');
  if (!timeEl || timeEl.querySelector('.noreply-mark')) return;
  const st = (window.SystemState && window.SystemState.getSettings().replyStrategy) || {};
  const span = document.createElement('span');
  span.className = 'noreply-mark';
  span.textContent = st.noReplyMark || '●';
  span.style.color = st.noReplyColor || '#e05252';
  timeEl.prepend(span);
}

function loadChatHistoryUI() {
  const chatContent = document.getElementById('chat-content');
  if (!chatContent || !window.ChatState) return;

  chatContent.innerHTML = '';
  lastDisplayedDateKey = null;

  const history = window.ChatState.getHistory();
  history.forEach((msg) => {
    if (msg.type === 'image') {
      appendImageMessage(chatContent, msg.src, msg.isMe, msg.timestamp, false, msg.quote, msg.annotation, msg.id);
    } else if (msg.type === 'sticker') {
      appendStickerMessage(chatContent, msg.src, msg.isMe, msg.timestamp, false, msg.quote, msg.annotation, msg.id);
    } else if (msg.type === 'pat') {
      appendPatMessage(chatContent, msg.text, msg.timestamp, false, msg.id, msg.isMe !== false);
    } else {
      appendMessage(chatContent, msg.text, msg.isMe, msg.timestamp, false, msg.quote, msg.annotation, msg.id);
    }
    if (msg.noReply) applyNoReplyMark(msg.id);
  });

  applySystemStyles();
}

function clearChatDisplay() {
  const chatContent = document.getElementById('chat-content');
  if (chatContent) {
    chatContent.innerHTML = '';
  }
  lastDisplayedDateKey = null;
}
