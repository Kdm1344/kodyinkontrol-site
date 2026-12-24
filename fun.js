(function(){
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js');

  // Scroll progress bar
  var bar = document.querySelector('.scrollbar i');
  if (bar) {
    var tick = false;
    var draw = function(){
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? h.scrollTop / max : 0) + ')';
      tick = false;
    };
    addEventListener('scroll', function(){ if (!tick) { tick = true; requestAnimationFrame(draw); } }, {passive:true});
    draw();
  }

  // Titles arrive a word at a time: the newest word is teal, then turns black when the next one lands
  var titles = function(root){
    root.querySelectorAll('.hero h1,.inside h1,h2').forEach(function(el){
      if (el.closest('#gate') || el.classList.contains('cap')) return;
      var texts = [], walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n, i = 0, last;
      while ((n = walk.nextNode())) texts.push(n);
      texts.forEach(function(t){
        var box = document.createDocumentFragment();
        t.data.split(/(\s+)/).forEach(function(part){
          if (!part.trim()) { if (part) box.appendChild(document.createTextNode(part)); return; }
          last = document.createElement('span'); last.className = 'w'; last.style.setProperty('--i', i++); last.textContent = part; box.appendChild(last);
        });
        t.replaceWith(box);
      });
      if (last && !el.querySelector('em')) last.classList.add('last');
      el.classList.remove('reveal'); el.classList.add('cap');
      if (calm || !('IntersectionObserver' in window)) { el.classList.add('go'); return; }
      see.observe(el);
    });
  };
  var html = document.documentElement;
  var see = !calm && 'IntersectionObserver' in window && new IntersectionObserver(function(es){
    es.forEach(function(e){ if (e.isIntersecting) { see.unobserve(e.target); play(e.target); } });
  }, {rootMargin:'0px 0px -8% 0px', threshold:.2});
  // While the game is up, wait, so the first title plays when the site opens and not behind the game
  var waiting = [], play = function(el){ if (html.classList.contains('locked')) waiting.push(el); else el.classList.add('go'); };
  if ('MutationObserver' in window) new MutationObserver(function(){ if (!html.classList.contains('locked')) { waiting.forEach(function(el){ el.classList.add('go'); }); waiting = []; } }).observe(html, {attributes:true, attributeFilter:['class']});
  titles(document); window.kikTitles = titles;

  // Reveal on scroll
  var items = document.querySelectorAll('.reveal');
  if (!calm && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){ if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, {rootMargin:'0px 0px -8% 0px', threshold:.08});
    items.forEach(function(el){ io.observe(el); });
  } else {
    items.forEach(function(el){ el.classList.add('in'); });
  }

  // Count up numbers like 34K+
  document.querySelectorAll('[data-count]').forEach(function(el){
    var end = +el.getAttribute('data-count'), suf = el.getAttribute('data-suffix') || '';
    if (calm || !('IntersectionObserver' in window)) { el.textContent = end + suf; return; }
    var o = new IntersectionObserver(function(es){
      if (!es[0].isIntersecting) return; o.disconnect();
      var t0 = null;
      var step = function(t){
        if (!t0) t0 = t;
        var p = Math.min(1, (t - t0) / 1100), v = Math.round(end * (1 - Math.pow(1 - p, 3)));
        el.textContent = v + suf;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    o.observe(el);
  });

  // Tap to play: YouTube loads only after a tap
  document.querySelectorAll('.reel[data-yt]').forEach(function(card){
    var btn = card.querySelector('.play');
    if (!btn) return;
    btn.addEventListener('click', function(){
      var id = card.getAttribute('data-yt');
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&playsinline=1&rel=0&modestbranding=1';
      f.title = btn.getAttribute('aria-label') || 'Video';
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      f.loading = 'eager';
      btn.replaceWith(f);
      card.classList.add('playing');
    });
  });

  // Story box: people who lost someone to suicide. Private, and kept apart from the ideas.
  var sf = document.getElementById('storyform');
  if (sf) {
    var story = sf.querySelector('#story'), sname = sf.querySelector('#sname'), scontact = sf.querySelector('#scontact'), scount = sf.querySelector('.count'), sout = sf.querySelector('output'), ssend = sf.querySelector('button[type=submit]');
    var supd = function(){ scount.textContent = story.value.length + ' / 5000'; };
    story.addEventListener('input', supd); supd();
    var smsgs = {
      ok: 'Thank you for telling me about them. It’s with me now, and none of it gets used unless you say yes.',
      need_name: 'What should I call you? A first name is fine.',
      need_contact: 'Add an email or a handle so I can reach you.',
      too_short: 'Tell me a little more about them when you’re ready.',
      too_long: 'That’s more than this box can hold. Can you keep it under 5,000 characters?',
      too_many_links: 'Please send it with one link at most.',
      slow_down: 'I can’t take this in right now. Please try again in a little while.'
    };
    var sbad = function(k, el){ sout.textContent = smsgs[k]; sout.className = 'bad'; if (el) el.focus(); };
    sf.addEventListener('submit', function(ev){
      ev.preventDefault();
      var text = story.value.trim(), who = sname.value.trim(), how = scontact.value.trim();
      if (!who) return sbad('need_name', sname);
      if (how.length < 3) return sbad('need_contact', scontact);
      if (text.length < 20) return sbad('too_short', story);
      ssend.disabled = true; sout.className = ''; sout.textContent = 'Sending…';
      var key = 'sb_publishable_erkj6BYnQ8ZPzB7g413mbw_WmkF9aw2';
      fetch('https://husgkyoreuhllxfjrmlk.supabase.co/rest/v1/rpc/submit_story', {method:'POST', headers:{'apikey':key,'Authorization':'Bearer ' + key,'Content-Type':'application/json'}, body:JSON.stringify({p_story:text, p_name:who, p_contact:how, p_hp:sf.querySelector('#sweb').value || null})})
        .then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function(res){
          if (res === 'ok') { sout.textContent = smsgs.ok; sout.className = 'good'; sf.reset(); supd(); }
          else if (smsgs[res]) sbad(res);
          else throw new Error(res);
        })
        .catch(function(){
          sout.className = 'bad';
          sout.innerHTML = 'That didn’t go through, and your words are still in the box. You can try again, or email me at <a href="mailto:kody@kodyinkontrol.com">kody@kodyinkontrol.com</a>.';
        })
        .then(function(){ ssend.disabled = false; });
    });
  }

  // Idea box
  var form = document.getElementById('ideaform');
  if (form) {
    var URL_ = 'https://husgkyoreuhllxfjrmlk.supabase.co/rest/v1/rpc/submit_idea';
    var KEY = 'sb_publishable_erkj6BYnQ8ZPzB7g413mbw_WmkF9aw2';
    var idea = form.querySelector('#idea'), count = form.querySelector('.count'), out = form.querySelector('output'), send = form.querySelector('button[type=submit]');
    var upd = function(){ count.textContent = idea.value.length + ' / 1000'; };
    idea.addEventListener('input', upd); upd();
    var msgs = {
      ok: 'Got it. Your idea is on its way to me. Thank you!',
      too_short: 'Add a little more so I know what you have in mind.',
      too_long: 'That one runs long. Can you keep it under 1,000 characters?',
      too_many_links: 'Please send it with one link at most.',
      slow_down: 'Lots of ideas are coming in right now. Try again in a little while.'
    };
    form.addEventListener('submit', function(ev){
      ev.preventDefault();
      var text = idea.value.trim();
      if (text.length < 5) { out.textContent = msgs.too_short; out.className = 'bad'; idea.focus(); return; }
      var kind = (form.querySelector('input[name=kind]:checked') || {}).value || 'video';
      var body = {
        p_idea: text,
        p_name: form.querySelector('#iname').value.trim() || null,
        p_contact: form.querySelector('#icontact').value.trim() || null,
        p_kind: kind,
        p_hp: form.querySelector('#iweb').value || null
      };
      send.disabled = true; out.className = ''; out.textContent = 'Sending…';
      fetch(URL_, {method:'POST', headers:{'apikey':KEY,'Authorization':'Bearer ' + KEY,'Content-Type':'application/json'}, body:JSON.stringify(body)})
        .then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function(res){
          out.textContent = msgs[res] || msgs.ok;
          if (res === 'ok' || !msgs[res]) { out.className = 'good'; form.reset(); upd(); form.classList.add('sent'); }
          else out.className = 'bad';
        })
        .catch(function(){
          out.className = 'bad';
          out.innerHTML = 'That didn’t go through. You can try again, or email it to me at <a href="mailto:kody@kodyinkontrol.com">kody@kodyinkontrol.com</a>.';
        })
        .then(function(){ send.disabled = false; });
    });
  }
})();
