(() => {
  'use strict';
  const ui = JSON.parse(document.body.dataset.ui);
  const status = document.querySelector('.toast');
  let timer;
  function notify(text) {
    clearTimeout(timer);
    status.textContent = text;
    timer = setTimeout(() => { status.textContent = ''; }, 3500);
  }

  // One element per play. A late event from an interrupted clip cannot stop its successor.
  let current = null;
  function reset(button) {
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-label', ui.play+' '+button.dataset.label);
    button.querySelectorAll('rect.past').forEach(bar => bar.classList.remove('past'));
  }
  function finish(session = current) {
    if (!session || current !== session) return;
    current = null;
    session.sound.pause();
    cancelAnimationFrame(session.update);
    reset(session.button);
  }
  function toggle(button) {
    const same = current?.button === button;
    finish();
    if (same) return;
    const sound = new Audio(button.dataset.audio);
    const session = {sound, button, update:0};
    current = session;
    const failure = () => {
      if (session !== current) return;
      finish(session);
      notify(ui.retry);
    };
    const bars = [...button.querySelectorAll('.wave rect')];
    let painted = 0;
    const advance = () => {
      if (session !== current) return;
      const progress = sound.duration ? sound.currentTime / sound.duration : 0;
      // A strict i < progress * length comparison paints ceil(progress * length) bars.
      // The generated waveform starts clear; reset() clears it between sessions.
      const next = Math.min(bars.length, Math.max(0, Math.ceil(progress*bars.length) || 0));
      for (let i = Math.min(painted,next), end = Math.max(painted,next); i < end; i++) {
        bars[i].classList.toggle('past', i < next);
      }
      painted = next;
      session.update = requestAnimationFrame(advance);
    };
    sound.addEventListener('ended', () => finish(session), {once:true});
    sound.addEventListener('error', failure, {once:true});
    sound.addEventListener('playing', () => {
      if (session !== current) return;
      button.setAttribute('aria-pressed','true');
      button.setAttribute('aria-label',ui.stop+' '+button.dataset.label);
      advance();
    }, {once:true});
    sound.play().catch(failure);
  }
  document.querySelectorAll('button[data-audio]').forEach(button => {
    button.disabled = false;
    button.addEventListener('click', () => toggle(button));
    const section = button.closest('details');
    section?.addEventListener('toggle', () => {
      if (!section.open && current?.button === button) finish();
    });
  });
  window.addEventListener('pagehide', () => finish());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) finish();
  });

  const reveal = document.querySelector('[data-reveal]');
  if (reveal) {
    const answer = document.getElementById('answer');
    reveal.disabled = false;
    reveal.addEventListener('click', () => {
      answer.hidden = false;
      reveal.setAttribute('aria-expanded','true');
      reveal.hidden = true;
      answer.focus({preventScroll:true});
    });
  }

  const form = document.getElementById('note-form');
  if (form) {
    const notes = JSON.parse(form.dataset.notes);
    const update = () => {
      const fields = new FormData(form);
      const text = notes[fields.get('option0')]?.[fields.get('option1')];
      if (text) document.getElementById('delivery-note').textContent = text;
    };
    form.addEventListener('change', update);
    window.addEventListener('pageshow', update);
    document.querySelector('[data-print]').addEventListener('click', () => {
      finish();
      window.print();
    });
    update();
  }

  async function copy(node) {
    try {
      await navigator.clipboard.writeText(node.textContent);
      notify(ui.copied);
    } catch {
      node.hidden = false;
      const range = document.createRange();
      range.selectNodeContents(node);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      notify(ui.select);
    }
  }
  document.querySelector('[data-copy]')?.addEventListener('click', e => copy(document.getElementById(e.currentTarget.dataset.copy)));
  document.querySelector('[data-share]').addEventListener('click', async () => {
    const address = document.getElementById('page-address');
    if (navigator.share) {
      try {
        await navigator.share({title:document.title, text:ui.share, url:address.textContent});
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    await copy(address);
  });
})();
