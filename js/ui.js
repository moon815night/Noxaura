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
 * 手绘小狗头轮廓：两只耳朵 + 抖动的脑袋
 * 比例都是相对宽高的，所以文字变长也能套住
 */
function buildDogPath(W, H) {
  const x = (f) => +(W * f).toFixed(1);
  const y = (f) => +(H * f).toFixed(1);

  return [
    // 从左脸颊起笔，顺时针：左边 → 底边 → 右边 → 右耳 → 头顶 → 左耳
    `M ${x(0.05)} ${y(0.47)}`,
    `C ${x(0.028)} ${y(0.62)} ${x(0.05)} ${y(0.80)} ${x(0.17)} ${y(0.895)}`,
    `C ${x(0.31)} ${y(0.975)} ${x(0.69)} ${y(0.975)} ${x(0.83)} ${y(0.895)}`,
    `C ${x(0.95)} ${y(0.80)} ${x(0.972)} ${y(0.62)} ${x(0.95)} ${y(0.47)}`,
    // 右耳外侧收上去
    `C ${x(0.935)} ${y(0.36)} ${x(0.915)} ${y(0.285)} ${x(0.862)} ${y(0.25)}`,
    // 右耳（圆润的三角，尖上带一点圆）
    `C ${x(0.845)} ${y(0.155)} ${x(0.828)} ${y(0.075)} ${x(0.795)} ${y(0.068)}`,
    `C ${x(0.762)} ${y(0.062)} ${x(0.742)} ${y(0.14)} ${x(0.712)} ${y(0.24)}`,
    // 两耳之间的头顶，很浅的一道弧
    `C ${x(0.635)} ${y(0.262)} ${x(0.575)} ${y(0.258)} ${x(0.50)} ${y(0.252)}`,
    `C ${x(0.425)} ${y(0.246)} ${x(0.365)} ${y(0.242)} ${x(0.285)} ${y(0.24)}`,
    // 左耳
    `C ${x(0.258)} ${y(0.14)} ${x(0.238)} ${y(0.062)} ${x(0.205)} ${y(0.068)}`,
    `C ${x(0.172)} ${y(0.075)} ${x(0.155)} ${y(0.155)} ${x(0.138)} ${y(0.25)}`,
    // 左耳外侧回到起笔
    `C ${x(0.09)} ${y(0.285)} ${x(0.07)} ${y(0.36)} ${x(0.05)} ${y(0.47)}`,
    'Z'
  ].join(' ');
}

let typingEl = null;
let typingPending = 0;
let typingSafetyTimer = null;
let typingObserver = null;

// 按当前尺寸画狗头框
function drawTypingDog() {
  if (!typingEl || !typingEl.isConnected) return;
  const svg = typingEl.querySelector('.typing-dog');
  if (!svg) return;
  const W = typingEl.offsetWidth;
  const H = typingEl.offsetHeight;
  if (!W || !H) return;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.querySelector('path').setAttribute('d', buildDogPath(W, H));

  // 脸：两只小眼睛 + 鼻子 + 小嘴，放在文字下方
  const face = svg.querySelector('.dog-face');
  if (face) {
    const s = H / 56;
    const cx = W / 2;
    const ey = H * 0.635;
    const eyeR = Math.max(1, 1.15 * s);
    const eyeDx = 5.2 * s;
    const noseY = ey + 5.0 * s;
    const noseW = 3.6 * s;
    const noseH = 2.6 * s;
    const mouthY = noseY + noseH + 2.4 * s;
    const mouthW = 7.6 * s;
    const half = mouthW / 2;
    face.innerHTML = `
      <circle cx="${(cx - eyeDx).toFixed(1)}" cy="${ey.toFixed(1)}" r="${eyeR.toFixed(1)}" fill="currentColor" stroke="none"/>
      <circle cx="${(cx + eyeDx).toFixed(1)}" cy="${ey.toFixed(1)}" r="${eyeR.toFixed(1)}" fill="currentColor" stroke="none"/>
      <path d="M ${(cx - noseW / 2).toFixed(1)} ${noseY.toFixed(1)}
               L ${(cx + noseW / 2).toFixed(1)} ${noseY.toFixed(1)}
               L ${cx.toFixed(1)} ${(noseY + noseH).toFixed(1)} Z"
            fill="currentColor" stroke="currentColor" stroke-width="${(1 * s).toFixed(1)}" stroke-linejoin="round"/>
      <path d="M ${(cx - half).toFixed(1)} ${mouthY.toFixed(1)}
               q ${(half / 2).toFixed(1)} ${(1.9 * s).toFixed(1)} ${half.toFixed(1)} 0
               q ${(half / 2).toFixed(1)} ${(1.9 * s).toFixed(1)} ${half.toFixed(1)} 0"
            fill="none" stroke="currentColor" stroke-width="${(1 * s).toFixed(1)}" stroke-linecap="round"/>`;
  }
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

  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('class', 'typing-dog');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.appendChild(document.createElementNS(svgNS, 'path'));
  const faceGroup = document.createElementNS(svgNS, 'g');
  faceGroup.setAttribute('class', 'dog-face');
  svg.appendChild(faceGroup);

  const text = document.createElement('span');
  text.className = 'typing-text';
  text.textContent = TYPING_TEXT;

  const dots = document.createElement('span');
  dots.className = 'typing-dots';
  dots.innerHTML = '<i></i><i></i><i></i>';

  el.appendChild(svg);
  el.appendChild(text);
  el.appendChild(dots);
  app.appendChild(el);

  typingEl = el;
  drawTypingDog();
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
    typingObserver = new ResizeObserver(() => { placeTypingFloat(); drawTypingDog(); });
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
window.redrawTypingDog = drawTypingDog;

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
