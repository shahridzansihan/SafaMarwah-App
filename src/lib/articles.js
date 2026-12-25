let pending;
export const plainText = html => new DOMParser().parseFromString(html, 'text/html').body.textContent || '';
const safeURL = value => /^https?:\/\//i.test(String(value || '').trim()) ? String(value).trim() : '';

export function normalizeFeed(data) {
  if (!Array.isArray(data?.feed?.entry)) return [];
  return data.feed.entry.map((entry, index) => {
    const html = entry.content?.$t || entry.summary?.$t || '';
    const document = new DOMParser().parseFromString(html, 'text/html');
    const image = safeURL(document.querySelector('img')?.getAttribute('src')) || safeURL(entry.media$thumbnail?.url);
    return {id: index, title: entry.title?.$t || 'Artikel', html, date: entry.published?.$t || '', url: safeURL(entry.link?.find(link => link.rel === 'alternate')?.href), pic: image.replace(/\/s\d+(?:-[^/?]+)?\//i, '/s1200/').replace(/\/w\d+-h\d+(?:-[^/?]+)?\//i, '/s1200/'), labels: (entry.category || []).map(category => category.term), author: entry.author?.[0]?.name?.$t || 'SafaMarwah', avatar: safeURL(entry.author?.[0]?.gd$image?.src)};
  });
}
export function fetchArticles() {
  if (pending) return pending;
  // The existing public Blogger feed uses JSONP. No private credentials are used.
  pending = new Promise((resolve, reject) => {
    const callback = 'smBloggerFeedCallback';
    const script = document.createElement('script');
    let done = false;
    const timer = setTimeout(() => finish(Error('Artikel tidak dapat dimuatkan. Semak sambungan internet.')), 12000);
    function finish(error, data) {
      if (done) return; done = true; clearTimeout(timer); script.remove();
      // A late JSONP response is harmless after timeout; the next attempt overwrites this.
      window[callback] = () => {};
      if (error) {pending = null; reject(error);} else resolve(normalizeFeed(data));
    }
    window[callback] = data => finish(null, data);
    script.onerror = () => finish(Error('Artikel tidak dapat dimuatkan. Semak sambungan internet.'));
    script.src = `https://www.safamarwah.my/feeds/posts/default?alt=json-in-script&max-results=100&callback=${callback}`;
    document.head.appendChild(script);
  });
  return pending;
}

export function cleanArticle(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('script,style,iframe,form,object,embed,link,meta,base,svg,math').forEach(node => node.remove());
  doc.querySelectorAll('*').forEach(node => {
    for (const attribute of [...node.attributes]) {
      if (/^on/i.test(attribute.name) || ['srcdoc', 'srcset', 'formaction', 'action'].includes(attribute.name)) node.removeAttribute(attribute.name);
    }
    for (const attribute of ['href', 'src']) {
      const value = node.getAttribute(attribute);
      if (value && !/^(https?:\/\/|mailto:|tel:|#)/i.test(value.trim())) node.removeAttribute(attribute);
    }
    if (node.getAttribute('target') === '_blank') node.setAttribute('rel', 'noopener noreferrer');
    // Blogger spacing should use the app's common article typography.
    for (const property of ['margin-top', 'margin-bottom', 'padding-top', 'padding-bottom', 'line-height']) node.style.removeProperty(property);
  });
  const firstImage = doc.body.querySelector('img');
  const cover = safeURL(firstImage?.getAttribute('src'));
  if (cover) {
    let top = firstImage;
    while (top.parentElement && top.parentElement !== doc.body) top = top.parentElement;
    if (!top.textContent.trim() && top.querySelectorAll('img').length === 1) top.remove(); else firstImage.remove();
  }
  return {html: doc.body.innerHTML, cover};
}

const translationCache = new Map();
async function translateText(text, language, signal) {
  if (language === 'ms' || !text.trim()) return text;
  const key = language + '|' + text;
  if (translationCache.has(key)) return translationCache.get(key);
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ms&tl=${language}&dt=t&q=${encodeURIComponent(text)}`;
  const response = await fetch(url, {signal});
  if (!response.ok) throw Error('Translation unavailable');
  const data = await response.json();
  const result = data?.[0]?.map(part => part?.[0] || '').join('');
  if (!result) throw Error('Translation unavailable');
  translationCache.set(key, result);
  return result;
}
export async function translatePublicArticle(post, language, signal, full = false) {
  if (language === 'ms') return post;
  const title = await translateText(post.title, language, signal);
  if (!full) return {...post, title};
  const doc = new DOMParser().parseFromString(cleanArticle(post.html).html, 'text/html');
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (node.textContent.trim() && !node.parentElement.closest('[lang="ar"],.arabic') && !/[\u0600-\u06ff]/.test(node.textContent)) nodes.push(node);
  }
  let next = 0;
  await Promise.all(Array.from({length: Math.min(3, nodes.length)}, async () => {
    while (next < nodes.length) {
      const node = nodes[next++];
      const chunks = node.textContent.match(/[\s\S]{1,400}/g) || [];
      const translated = [];
      for (const chunk of chunks) translated.push(await translateText(chunk, language, signal));
      node.textContent = translated.join('');
    }
  }));
  return {...post, title, translatedHtml: doc.body.innerHTML};
}
