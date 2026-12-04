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

/**
 * 气泡外轮廓：圆角矩形，右上角鼓出一个圆圆的狗头
 * 头是从顶边上长出来的，所以描边是一整条连着的线
 */
function buildTagPath(W, H) {
  // 比例来自例图实测（气泡 691x152，耳尖高出 28，耳根 573-611 / 641-679）
  const k = H / 152;
  const f = (n) => +n.toFixed(2);
  const R = 55 * k;          // 左边 / 左下 / 右下
  const RT = 13 * k;         // 右上（耳朵压在这儿，所以很紧）
  const X = (n) => f(W - n * k);
  const Y = (n) => f(n * k);

  return [
    `M ${f(R)} 0`,
    `L ${X(118)} 0`,          // 顶边 → 左耳外根
    `L ${X(96)} ${Y(-28)}`,   // 左耳尖
    `L ${X(80)} 0`,           // 左耳内根
    `Q ${X(65)} ${Y(6)} ${X(50)} 0`,  // 两耳之间的小凹口
    `L ${X(32)} ${Y(-28)}`,   // 右耳尖
    `L ${X(13)} 0`,           // 右耳外根
    `A ${f(RT)} ${f(RT)} 0 0 1 ${f(W)} ${f(RT)}`,
    `L ${f(W)} ${f(H - R)}`,
    `A ${f(R)} ${f(R)} 0 0 1 ${f(W - R)} ${f(H)}`,
    `L ${f(R)} ${f(H)}`,
    `A ${f(R)} ${f(R)} 0 0 1 0 ${f(H - R)}`,
    `L 0 ${f(R)}`,
    `A ${f(R)} ${f(R)} 0 0 1 ${f(R)} 0`,
    'Z'
  ].join(' ');
}

let typingEl = null;
let typingPending = 0;
let typingSafetyTimer = null;
let typingObserver = null;

// 按当前尺寸画轮廓、耳朵和脸（比例都照例图量的）
function drawTypingTag() {
  if (!typingEl || !typingEl.isConnected) return;
  const svg = typingEl.querySelector('.typing-dog');
  if (!svg) return;
  const W = typingEl.offsetWidth;
  const H = typingEl.offsetHeight;
  if (!W || !H) return;

  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.querySelector('.tag-path').setAttribute('d', buildTagPath(W, H));

  const u = H;
  const f = (n) => +n.toFixed(1);
  const X = (k) => f(W - u * k);      // 从右边线往左
  const Y = (k) => f(u * k);          // 从顶边往下（负＝上方）

  // 两只耳朵：只描边不填色，里面露出背景（跟例图一样）

  const eyeR = Math.max(1, u * 0.045);
  const eyeY = Y(0.20);
  const nY = u * 0.255;
  const mY = u * 0.295;
  const blushY = u * 0.27;

  svg.querySelector('.dog-face').innerHTML = `
    <circle cx="${X(0.525)}" cy="${eyeY}" r="${f(eyeR)}" fill="#2f221c"/>
    <circle cx="${X(0.335)}" cy="${eyeY}" r="${f(eyeR)}" fill="#2f221c"/>
    <path d="M ${X(0.475)} ${f(nY)} L ${X(0.385)} ${f(nY)} L ${X(0.43)} ${f(nY + u * 0.032)} Z"
          fill="#2f221c" stroke="#2f221c" stroke-width="${f(u * 0.018)}" stroke-linejoin="round"/>
    <path d="M ${X(0.52)} ${f(mY)} Q ${X(0.43)} ${f(mY + u * 0.10)} ${X(0.34)} ${f(mY)} Z" fill="#2f221c"/>
    <path d="M ${X(0.485)} ${f(mY + u * 0.008)} Q ${X(0.43)} ${f(mY + u * 0.072)} ${X(0.375)} ${f(mY + u * 0.008)} Z" fill="#f2a0a0"/>
    <ellipse cx="${X(0.635)}" cy="${f(blushY)}" rx="${f(u * 0.040)}" ry="${f(u * 0.023)}" fill="#f8cfc4"/>
    <ellipse cx="${X(0.225)}" cy="${f(blushY)}" rx="${f(u * 0.040)}" ry="${f(u * 0.023)}" fill="#f8cfc4"/>`;
}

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

function showTypingIndicator(holdMs) {
  const app = document.querySelector('.chat-app');
  if (!app) return;

  typingPending++;

  // 兜底：万一回复没来（出错、被中断），才自己收掉。
  // 时长跟着「回复间隔」走，不能写死——用户可能把间隔设成几十秒
  const hold = Math.max(15000, (Number(holdMs) || 0) + 8000);
  clearTimeout(typingSafetyTimer);
  typingSafetyTimer = setTimeout(() => {
    typingPending = 0;
    removeTypingFloat();
  }, hold);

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

  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('class', 'typing-dog');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.innerHTML = `
    <path class="tag-path" />
    <g class="dog-face"></g>`;
  el.appendChild(svg);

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
  drawTypingTag();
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
    typingObserver = new ResizeObserver(() => { placeTypingFloat(); drawTypingTag(); });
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
window.redrawTypingTag = drawTypingTag;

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
