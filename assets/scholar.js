// Optional catalogue: only this dedicated section is updated. The editable HTML is never rewritten.
(async () => {
  const status = document.querySelector('#scholar-status');
  const list = document.querySelector('#scholar-records');
  if (!status || !list || location.protocol === 'file:') return;
  try {
    const response = await fetch('../../data/scholar.json');
    if (!response.ok) throw new Error('Catalogue unavailable');
    const data = await response.json();
    if (!Array.isArray(data.articles) || !data.articles.length) return;
    const fragment = document.createDocumentFragment();
    for (const item of data.articles) {
      if (typeof item.title !== 'string') continue;
      const article = document.createElement('article'); article.className = 'record';
      const title = document.createElement('h3'); title.textContent = item.title;
      try { const url = new URL(item.url); if (url.protocol === 'https:' && url.hostname === 'scholar.google.com') { const link = document.createElement('a'); link.href = url.href; link.textContent = item.title; title.replaceChildren(link); } } catch {}
      const meta = document.createElement('p'); meta.textContent = [item.year, item.authors, item.venue].filter(Boolean).join(' · ');
      article.append(title, meta); fragment.append(article);
    }
    list.replaceChildren(fragment);
    const date = new Date(data.updatedAt);
    status.textContent = 'Google Scholar snapshot' + (Number.isFinite(date.getTime()) ? ' · Last refreshed ' + date.toLocaleDateString('en-GB') : '') + '. Records may include preprints and other research outputs.';
  } catch { status.textContent = 'Google Scholar snapshot unavailable. The manually editable bibliography above remains available.'; }
})();
