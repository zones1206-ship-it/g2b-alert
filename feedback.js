document.addEventListener('DOMContentLoaded', () => {
  const dialog = document.getElementById('feedbackDialog');
  const form = document.getElementById('feedbackForm');
  const message = document.getElementById('feedbackMessage');
  const reply = document.getElementById('feedbackReply');
  const category = document.getElementById('feedbackCategory');
  const context = document.getElementById('feedbackNotice');
  const status = document.getElementById('feedbackStatus');
  const send = document.getElementById('feedbackSend');
  const close = document.getElementById('feedbackClose');
  const text = (ko, en) => document.documentElement.lang === 'en' ? en : ko;
  let notice = null;
  let opener = null;
  let submitting = false;
  // Preserve a separate in-memory draft for each notice. Never persist contact data.
  const drafts = new Map();
  const attempts = new Map();
  const key = () => notice?.id || '';
  const save = () => drafts.set(key(), {message: message.value, reply: reply.value, category: category.value});

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-feedback-open]');
    if (!button || submitting) return;
    opener = button;
    notice = button.dataset.feedbackId ? {id: button.dataset.feedbackId, title: button.dataset.feedbackTitle || ''} : null;
    const draft = drafts.get(key());
    message.value = draft?.message || '';
    message.setCustomValidity('');
    reply.value = draft?.reply || '';
    category.value = draft?.category || 'issue';
    context.hidden = !notice;
    context.textContent = notice ? text('관련 공고: ', 'Related notice: ') + notice.title : '';
    status.textContent = '';
    dialog.showModal();
    message.focus();
  });
  close.addEventListener('click', () => dialog.close());
  // 가입 화면의 "문의" 링크(?feedback=1)로 들어오면 의견 창을 바로 연다.
  const search = (typeof location !== 'undefined' && location.search) || '';
  if (/(?:^\?|&)feedback=1(?:&|$)/.test(search)) {
    const rest = search.replace(/^\?/, '').split('&').filter(part => part && part !== 'feedback=1').join('&');
    if (typeof history !== 'undefined' && history.replaceState)
      history.replaceState(history.state, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
    setTimeout(() => document.querySelector('[data-feedback-open]')?.click(), 0);
  }
  dialog.addEventListener('cancel', event => { if (submitting) event.preventDefault(); });
  dialog.addEventListener('close', () => { save(); opener?.focus(); });
  message.addEventListener('input', () => message.setCustomValidity(''));
  function validate() {
    message.setCustomValidity(message.value.trim() ? '' : text('내용을 입력해주세요.', 'Please enter your feedback.'));
    return form.reportValidity();
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submitting || !validate()) return;
    const draftKey = key();
    save();
    const payload = {
      category: category.value,
      message: message.value.trim(),
      reply_email: reply.value.trim(),
      notice_id: draftKey,
    };
    const signature = JSON.stringify(payload);
    const controls = [send, close, message, reply, category];
    submitting = true;
    controls.forEach(control => { control.disabled = true; });
    status.textContent = text('접수 중…', 'Submitting…');
    try {
      let attempt = attempts.get(draftKey);
      if (attempt?.signature !== signature) {
        attempt = {signature, id: window.crypto.randomUUID()};
        attempts.set(draftKey, attempt);
      }
      const {error} = await window.g2bMemberClient.rpc('submit_feedback', {...payload, request_id: attempt.id});
      if (error) throw error;
      attempts.delete(draftKey);
      drafts.delete(draftKey);
      form.reset();
      status.textContent = text('의견을 접수했습니다. 보내주셔서 감사합니다.', 'Your feedback has been received. Thank you.');
    } catch (error) {
      status.textContent = error?.code === 'PT429'
        ? text('지금은 접수량이 많습니다. 잠시 후 다시 보내주세요.', 'Too many submissions right now. Please try again later.')
        : text('의견을 접수하지 못했습니다. 입력 내용은 남아 있으니 다시 시도해 주세요.', 'Could not submit your feedback. Your message is still here. Please try again.');
    } finally {
      submitting = false;
      controls.forEach(control => { control.disabled = false; });
    }
  });
});
