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

  const r = 12;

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

/* ==================== 「正在回复」 ==================== */
// 单独浮在聊天区左下角的一枚小便签（不挂进聊天记录、不是消息气泡）
// 样式和动画在 css/messages.css

const TYPING_TEXT = '小狗正在敲键盘';

// 简笔萨摩耶：白毛、粉耳朵、黑鼻子、小舌头，扒在框沿右上角
const TYPING_PUP_SVG = `
  <svg class="typing-pup" viewBox="0 0 48 40" fill="none" aria-hidden="true">
    <!-- 耳朵 -->
    <path d="M10.4 20 C8.2 12.4 8.8 7.6 11.4 6.2 C12.6 5.5 13.6 5.6 14.4 6.2 C17.2 8.2 19.6 12.4 21.2 15.4 Z"
          fill="#fffefb" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M37.6 20 C39.8 12.4 39.2 7.6 36.6 6.2 C35.4 5.5 34.4 5.6 33.6 6.2 C30.8 8.2 28.4 12.4 26.8 15.4 Z"
          fill="#fffefb" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M12.6 17.6 C11.2 12.6 11.6 9.4 13.2 8.6 C14.4 8.1 15.2 8.4 15.8 8.9 C17.8 10.5 19.4 13.6 20.4 15.8 Z" fill="#f7d3cc"/>
    <path d="M35.4 17.6 C36.8 12.6 36.4 9.4 34.8 8.6 C33.6 8.1 32.8 8.4 32.2 8.9 C30.2 10.5 28.6 13.6 27.6 15.8 Z" fill="#f7d3cc"/>
    <!-- 头（下缘是毛） -->
    <path d="M24 11 C32.6 11 39.4 15.2 39.4 21.8 C39.4 25 38.2 27.6 36 29.6
             C34.6 31 33.8 32.2 32 32.2 C30.2 32.2 29.6 31 28 31
             C26.4 31 25.6 32.2 24 32.2 C22.4 32.2 21.6 31 20 31
             C18.4 31 17.8 32.2 16 32.2 C14.2 32.2 13.4 31 12 29.6
             C9.8 27.6 8.6 25 8.6 21.8 C8.6 15.2 15.4 11 24 11 Z"
          fill="#fffefb" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
    <!-- 眼睛 -->
    <circle cx="19" cy="21.2" r="1.5" fill="#3b2a22"/>
    <circle cx="29" cy="21.2" r="1.5" fill="#3b2a22"/>
    <!-- 鼻子 + 嘴 -->
    <path d="M24 23.6 l2 1.6 -2 1.5 -2-1.5 z" fill="#3b2a22"/>
    <path d="M24 26.8 q -1.7 1.8 -3.4 .6 M24 26.8 q 1.7 1.8 3.4 .6"
          stroke="#3b2a22" stroke-width="1.1" stroke-linecap="round"/>
    <!-- 腮红 -->
    <ellipse cx="13.6" cy="25.4" rx="2.3" ry="1.4" fill="#f8cfc4"/>
    <ellipse cx="34.4" cy="25.4" rx="2.3" ry="1.4" fill="#f8cfc4"/>
    <!-- 小舌头 -->
    <path d="M24 28.4 q 1.6 2.4 0 3.2 q -1.6 -.8 0 -3.2" fill="#f19a9a"/>
  </svg>`;

let typingEl = null;
let typingPending = 0;
let typingSafetyTimer = null;
let typingObserver = null;

// 贴在聊天区左下角：算出聊天区底边到整个 app 底边的距离
function placeTypingFloat() {
  if (!typingEl || !typingEl.isConnected) return;
  const app = document.querySelector('.chat-app');
  const chat = document.getElementById('chat-content');
  if (!app || !chat) return;
  const appRect = app.getBoundingClientRect();
  const chatRect = chat.getBoundingClientRect();
  const offset = Math.max(8, Math.round(appRect.bottom - chatRect.bottom) + 8);
  typingEl.style.bottom = `${offset}px`;
}

function removeTypingFloat() {
  if (!typingEl) return;
  const el = typingEl;
  typingEl = null;
  el.classList.add('typing-hide');
  clearTypingSpace();
  setTimeout(() => el.remove(), 200);
}

function showTypingIndicator() {
  const app = document.querySelector('.chat-app');
  if (!app) return;

  typingPending++;

  // 兜底：万一回复没来，20 秒后自己收掉
  clearTimeout(typingSafetyTimer);
  typingSafetyTimer = setTimeout(() => {
    typingPending = 0;
    removeTypingFloat();
  }, 20000);

  if (typingEl && typingEl.isConnected) {
    placeTypingFloat();
    return;
  }

  // 上一条还在淡出就先清掉
  app.querySelectorAll('.typing-float.typing-hide').forEach(el => el.remove());

  const el = document.createElement('div');
  el.className = 'typing-float';
  el.setAttribute('aria-live', 'polite');
  el.setAttribute('aria-label', TYPING_TEXT);
  el.innerHTML = TYPING_PUP_SVG;

  const text = document.createElement('span');
  text.className = 'typing-text';
  text.textContent = TYPING_TEXT;

  const dots = document.createElement('span');
  dots.className = 'typing-dots';
  dots.innerHTML = '<i></i><i></i><i></i>';

  el.appendChild(text);
  el.appendChild(dots);
  app.appendChild(el);

  typingEl = el;
  placeTypingFloat();

  // 底部留出位置，别把最后一条消息压住
  const chatEl = document.getElementById('chat-content');
  if (chatEl) {
    chatEl.classList.add('typing-space');
    scrollToBottom(chatEl);
  }

  // 输入栏变高（引用条）、面板开关、转屏时，重新贴到底部
  const chat = document.getElementById('chat-content');
  if (window.ResizeObserver && chat && !typingObserver) {
    typingObserver = new ResizeObserver(() => placeTypingFloat());
    typingObserver.observe(chat);
  }
}

function hideTypingIndicator() {
  typingPending = Math.max(0, typingPending - 1);
  if (typingPending > 0) return;
  clearTimeout(typingSafetyTimer);
  removeTypingFloat();
}

function clearTypingSpace() {
  const chatEl = document.getElementById('chat-content');
  if (chatEl) chatEl.classList.remove('typing-space');
}

window.showTypingIndicator = showTypingIndicator;
window.hideTypingIndicator = hideTypingIndicator;
window.placeTypingFloat = placeTypingFloat;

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
