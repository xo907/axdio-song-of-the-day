// Song of the Day: today's song for everyone, with reactions and suggestions for tomorrow.
Axdio.plugin('song-of-the-day', sd => {
  let today = null;
  const cover = s => (s && (sd.song(s.rel) || {}).cover) || '';

  async function load() {
    if (!sd.user()) { today = null; return; }
    try { today = await sd.api('today'); } catch (e) { /* try again later */ }
  }
  load();
  sd.on('signin', load);
  sd.on('signout', () => { today = null; });
  setInterval(load, 15 * 60000);

  sd.homeCard({
    label: 'Song of the Day',
    get title() { return today && today.song ? today.song.title : 'Song of the Day'; },
    get sub() { return today && today.song ? today.song.artist : ''; },
    get image() { return today && today.song ? cover(today.song) : ''; },
    icon: 'spark',
    color: 'linear-gradient(135deg, #9d174d, #db2777 50%, #f59e0b)',
    run: () => sd.go('main'),
    when: () => !!(sd.user() && today && today.song),
  });
  sd.menu({ label: 'Song of the Day', icon: 'spark', run: () => sd.go('main'), when: () => !!sd.user() });

  sd.trackAction({
    label: 'Suggest for Song of the Day',
    icon: 'spark',
    when: songs => !!sd.user() && songs.length === 1 && !String(songs[0].rel || '').startsWith('@') && sd.config.song_of_the_day_suggestions !== false,
    run: async songs => {
      try { today = await sd.api('suggest', { method: 'POST', body: { rel: songs[0].rel } }); sd.toast(`Suggested “${songs[0].title}” for tomorrow`); }
      catch (e) { sd.toast(e.message); }
    },
  });

  sd.page('main', {
    title: 'Song of the Day',
    icon: 'spark',
    async render(el) {
      if (!sd.user()) { el.innerHTML = '<div class="sd"><h1>Song of the Day</h1><p class="sd-dim">Sign in to see today\'s song.</p></div>'; return; }
      el.innerHTML = '<div class="sd"><p class="sd-dim">Loading…</p></div>';
      await load();
      draw();
      function draw() {
        if (!today || !today.song) { el.innerHTML = '<div class="sd"><h1>Song of the Day</h1><p class="sd-dim">There are no songs in the library yet.</p></div>'; return; }
        const s = today.song;
        const when = new Date(today.day + 'T12:00').toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
        el.innerHTML = `
          <div class="sd">
            <p class="sd-day">${sd.esc(when)}</p>
            <div class="sd-art" style="background-image:url('${sd.esc(cover(s))}')"></div>
            <h1 class="sd-title">${sd.esc(s.title)}</h1>
            <p class="sd-dim">${sd.esc(s.artist)}${s.album ? ' · ' + sd.esc(s.album) : ''}${s.year ? ' · ' + sd.esc(s.year) : ''}</p>
            ${today.by ? `<p class="sd-by">Suggested by ${sd.esc(today.by)}</p>` : ''}
            <button class="sd-play">${sd.icon('play')} Play</button>
            <div class="sd-react">${Object.entries(today.reactions).map(([e, n]) => `<button data-e="${e}" class="${today.mine === e ? 'sd-on' : ''}" aria-pressed="${today.mine === e}"><span>${e}</span>${n ? `<b>${n}</b>` : ''}</button>`).join('')}</div>
            ${sd.config.song_of_the_day_suggestions !== false ? `<p class="sd-hint">${today.suggested ? `You suggested <b>${sd.esc(today.suggested.title)}</b> for tomorrow.` : 'Suggest tomorrow\'s song: <b>Suggest for Song of the Day</b> in any song\'s menu.'}</p>` : ''}
            ${today.past.length ? `<h2>Earlier</h2><div class="sd-past">${today.past.map(p => `
              <button class="sd-item" data-rel="${sd.esc(p.rel)}">
                <i style="background-image:url('${sd.esc(cover(p.song))}')"></i>
                <span><b>${sd.esc(p.song.title)}</b><small>${sd.esc(p.song.artist)} · ${sd.esc(new Date(p.day + 'T12:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }))}</small></span>
              </button>`).join('')}</div>` : ''}
          </div>`;
        el.querySelector('.sd-play').onclick = () => sd.play([s.rel]);
        el.querySelectorAll('.sd-react button').forEach(b => {
          b.onclick = async () => {
            try { today = await sd.api('react', { method: 'POST', body: { emoji: b.dataset.e } }); draw(); }
            catch (e) { sd.toast(e.message); }
          };
        });
        el.querySelectorAll('.sd-item').forEach(b => { b.onclick = () => sd.play([b.dataset.rel]); });
      }
    },
  });
});
