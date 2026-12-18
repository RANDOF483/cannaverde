(() => {
  'use strict';

  const $ = selector => document.querySelector(selector);
  const el = id => document.getElementById(id);
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
  const status = (text, state = '') => {
    el('status').textContent = text;
    el('status').dataset.state = state;
  };
  function message(text = '') {
    el('message').hidden = !text;
    el('message').textContent = text;
    if (text) window.scrollTo(0, 0);
  }

  if (!Array.isArray(window.CATALOG?.products)) {
    message('The catalog could not be opened. Check that catalog.js is in the same folder as editor.html.');
    $('header').inert = $('aside').inert = true;
    return;
  }

  const catalog = structuredClone(window.CATALOG);
  const products = catalog.products;
  let baseline = JSON.stringify(catalog);
  let selected = null;
  let photo = 0;
  let dirty = false;
  let busy = false;
  let folder;
  const previews = new WeakMap();

  function changed() {
    dirty = true;
    status('Unsaved changes', 'dirty');
    message();
  }

  function lock(locked) {
    busy = locked;
    for (const selector of ['header', '.layout', '#save-dialog']) $(selector).inert = locked;
  }

  window.addEventListener('beforeunload', event => {
    if (dirty || busy) {
      event.preventDefault();
      event.returnValue = true;
    }
  });

  const paths = {
    plus: 'M4 12h16M12 4v16',
    up: 'M5 14l7-7 7 7',
    down: 'M5 10l7 7 7-7',
    left: 'M14 5l-7 7 7 7',
    right: 'M10 5l7 7-7 7',
    photo: 'M3 3h18v18H3zM3 17l6-6 4 4 3-3 5 5M15 8h1'
  };
  const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
  const tool = (action, label, glyph, disabled = false) =>
    `<button data-action="${action}" title="${label}" aria-label="${label}" ${disabled ? 'disabled' : ''}>${icon(glyph)}</button>`;

  // The editor only displays images supplied with the site or selected from disk.
  function localImage(src) {
    return typeof src === 'string' && (
      /^data:image\/(?:png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(src) ||
      /^(?:\.\/)?[\w./ ()'-]+\.(?:jpe?g|png|webp|avif)$/i.test(src) && !src.startsWith('/') && !src.includes('..')
    );
  }
  const picture = (src, alt = '') => localImage(src)
    ? `<img src="${escape(src)}" alt="${escape(alt)}">`
    : `<span class="empty">${icon('photo')}</span>`;

  function renderList() {
    const query = el('search').value.toLowerCase().trim();
    const list = el('products');
    el('count').textContent = products.length;
    $('.settings').setAttribute('aria-current', String(!selected));
    list.innerHTML = products.map((p, index) => {
      if (![p.brand, p.name, p.format, p.formatEn, p.variant, p.id].join(' ').toLowerCase().includes(query)) return '';
      return `<button class="product" data-action="select" data-index="${index}" aria-current="${selected === p}">
        ${picture(p.images[0]?.src)}
        <span><strong>${escape(p.name || 'Untitled product')}</strong><small>${escape(p.brand || p.formatEn || p.format || 'New product')}</small></span>
        ${p.hidden ? '<span class="flag">Hidden</span>' : ''}
      </button>`;
    }).join('') || `<p class="hint">${query ? 'No matches. Try another search.' : 'Choose Add to create your first product.'}</p>`;
  }

  function field(key, label, options = {}) {
    const { owner = selected || catalog, rows, wide, attrs = '', target = 'item' } = options;
    const value = escape(owner[key]);
    const attr = `data-field="${key}" data-target="${target}" ${attrs}`;
    const input = rows
      ? `<textarea rows="${rows}" ${attr}>${value}</textarea>`
      : `<input value="${value}" ${attr}>`;
    return `<label class="${wide ? 'wide' : ''}">${label}${input}</label>`;
  }

  function settingsView() {
    return `<div class="heading">
      <h1>Site settings</h1>
      <p class="hint">Italian is the default. Leave an English field blank to use the Italian text.</p>
    </div>
    <div class="columns">
      <div class="stack">
        <section class="card">
          <h2>Business details</h2>
          <div class="fields">
            ${field('name', 'Business name', { attrs: 'required' })}
            ${field('category', 'Category for all products', { attrs: 'required' })}
            ${field('email', 'Contact email', { wide: true, attrs: 'type="email" placeholder="Optional"' })}
            ${field('currency', 'Currency code', { attrs: 'maxlength="3" placeholder="EUR" required' })}
            ${field('accent', 'Accent color', { attrs: 'type="color"' })}
            ${field('about', 'About us · Italian', { wide: true, rows: 3 })}
            ${field('aboutEn', 'About us · English', { wide: true, rows: 3 })}
          </div>
        </section>
      </div>
      <section class="card">
        <h2>Homepage banner</h2>
        ${catalog.heroImage
          ? `<div class="photo">${picture(catalog.heroImage, 'Banner photo')}</div>
             <div class="photo-actions">
               <button data-action="hero" class="small">Replace photo</button>
               <button data-action="reset-hero" class="small">Use default</button>
             </div>`
          : `<p class="hint">The default artwork is active. Choose a photo to use your own banner.</p>
             <button data-action="hero">${icon('plus')} Choose banner photo</button>`}
        ${field('heroTitle', 'Headline · Italian')}
        ${field('heroTitleEn', 'Headline · English')}
        ${field('heroText', 'Banner text · Italian', { rows: 3 })}
        ${field('heroTextEn', 'Banner text · English', { rows: 3 })}
      </section>
    </div>`;
  }

  function photoView() {
    const { images } = selected;
    const current = images[photo];
    const count = images.length;
    return `<div class="row">
      <h2>Photos</h2>
      ${current ? `<div class="tools">
        <small>${photo === 0 ? 'Cover' : `${photo + 1} of ${count}`}</small>
        ${tool('photo-left', 'Move photo earlier', 'left', !photo)}
        ${tool('photo-right', 'Move photo later', 'right', photo === count - 1)}
      </div>` : ''}
    </div>
    ${current ? `
      <div class="photo">${picture(current.src, current.altEn || current.alt)}</div>
      <div class="gallery">
        ${images.map((image, index) => `<button data-action="photo" aria-pressed="${photo === index}" data-index="${index}" aria-label="Show photo ${index + 1}">${picture(image.src)}</button>`).join('')}
        <button class="add" data-action="add-photos" aria-label="Add photos" title="Add photos">${icon('plus')}</button>
      </div>
      <div class="photo-actions">
        <button class="small" data-action="replace">Replace</button>
        ${photo ? '<button class="small" data-action="cover">Make cover</button>' : ''}
        <button class="small danger" data-action="remove-photo">Remove</button>
      </div>
      ${field('alt', 'Photo description · Italian', { owner: current, rows: 2, target: 'photo' })}
      ${field('altEn', 'Photo description · English', { owner: current, rows: 2, target: 'photo' })}
    ` : `<button class="photo placeholder" data-action="add-photos">${icon('plus')} Add photos</button>`}
    <p class="hint">The first photo is the cover. Choose JPG, PNG or WebP files. New images are saved inside catalog.js.</p>`;
  }

  function productView() {
    const i = products.indexOf(selected);
    return `<div class="heading row">
      <h1 id="item-name">${escape(selected.name || 'Untitled product')}</h1>
      <div class="tools">
        <small>Position ${i + 1} of ${products.length}</small>
        ${tool('earlier', 'Move product up', 'up', !i)}
        ${tool('later', 'Move product down', 'down', i === products.length - 1)}
      </div>
    </div>
    <div class="columns">
      <section class="card">
        <div class="row">
          <h2>Product details</h2>
          <label class="check"><input id="visibility" type="checkbox" ${selected.hidden ? '' : 'checked'}>Show on site</label>
        </div>
        <div class="fields">
          ${field('name', 'Product name')}
          ${field('brand', 'Brand')}
          ${field('format', 'Format · Italian')}
          ${field('formatEn', 'Format · English')}
          ${field('variant', 'Variant')}
          ${field('price', `Price (${escape(catalog.currency)})`, { attrs: 'inputmode="decimal" placeholder="Optional"' })}
          ${field('description', 'Description · Italian', { rows: 4, wide: true })}
          ${field('descriptionEn', 'Description · English', { rows: 4, wide: true })}
          ${field('id', 'Product link ID', { wide: true, attrs: 'spellcheck="false"' })}
        </div>
        <p class="hint">Changing the ID breaks links to this product. Use letters, numbers and hyphens.</p>
      </section>
      <section id="photos" class="card">${photoView()}</section>
    </div>
    <div class="bottom row">
      <p class="hint">Hidden items stay in the catalog file. Anyone with the file can read them.</p>
      <button class="small danger" data-action="remove">Remove product</button>
    </div>`;
  }

  function browse(open) {
    $('aside').classList.toggle('open', open);
    $('[data-action=browse]').setAttribute('aria-expanded', String(open));
  }

  function render() {
    renderList();
    el('view').innerHTML = selected ? productView() : settingsView();
    const active = $('#products [aria-current=true]');
    if (active) {
      const list = el('products');
      const row = active.getBoundingClientRect();
      const bounds = list.getBoundingClientRect();
      if (row.top < bounds.top) list.scrollTop += row.top - bounds.top;
      if (row.bottom > bounds.bottom) list.scrollTop += row.bottom - bounds.bottom;
    }
  }

  function select(item) {
    selected = item;
    photo = 0;
    browse(false);
    render();
    message();
    window.scrollTo(0, 0);
  }

  el('search').addEventListener('input', renderList);
  el('view').addEventListener('input', event => {
    const input = event.target;
    const key = input.dataset.field;
    if (input.id === 'visibility') {
      selected.hidden = !input.checked;
      renderList();
    } else if (key) {
      const owner = input.dataset.target === 'photo' ? selected.images[photo] : selected || catalog;
      let value = input.value;
      if (key === 'price') {
        const numeric = value.trim().replace(',', '.');
        if (!numeric) value = null;
        else if (/^(?:\d+|\d*\.\d{1,2})$/.test(numeric)) value = Number(numeric);
      }
      if (key === 'currency') value = input.value = value.toUpperCase();
      owner[key] = value;
      if (selected && key === 'name') el('item-name').textContent = value || 'Untitled product';
      if (selected && ['name','brand','id','format','formatEn','variant'].includes(key)) renderList();
    } else return;
    changed();
  });

  function addProduct() {
    const item = {
      id: 'product-' + crypto.randomUUID().slice(0, 8), name: '', brand: '', format: '', formatEn: '',
      variant: '', price: null, description: '', descriptionEn: '', hidden: true, images: []
    };
    products.unshift(item);
    el('search').value = '';
    changed();
    select(item);
    $('[data-field=name]').focus();
  }

  function confirmRemoval(title, text, remove) {
    const dialog = el('confirm-dialog');
    el('confirm-title').textContent = title;
    el('confirm-text').textContent = text;
    dialog.returnValue = '';
    dialog.onclose = () => {
      if (dialog.returnValue === 'remove') {
        changed();
        remove();
      }
    };
    dialog.showModal();
  }

  function move(list, from, to) {
    if (to < 0 || to >= list.length) return;
    list.splice(to, 0, list.splice(from, 1)[0]);
    if (list === products) el('search').value = '';
    else photo = to;
    changed();
    render();
  }

  function readPhoto(file) {
    return new Promise((resolve, reject) => {
      const error = () => reject(new Error(`Cannot open “${file.name}”. Choose a valid JPG, PNG or WebP image.`));
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return error();
      const reader = new FileReader();
      reader.onerror = error;
      reader.onload = () => {
        const img = new Image();
        img.onerror = error;
        img.onload = () => resolve(reader.result);
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function upload(mode) {
    const input = el('upload');
    input.value = '';
    input.multiple = mode === 'add-photos';
    input.onchange = async () => {
      if (!input.files.length) return;
      lock(true);
      try {
        const data = await Promise.all(Array.from(input.files, readPhoto));
        if (mode === 'hero') catalog.heroImage = data[0];
        else if (mode === 'replace') selected.images[photo].src = data[0];
        else {
          photo = selected.images.length;
          for (const src of data) selected.images.push({ src, alt: '', altEn: '' });
        }
        changed();
        render();
      } catch (e) {
        message(e.message);
      } finally {
        lock(false);
      }
    };
    input.click();
  }

  function invalid(item, key, reason) {
    el('search').value = '';
    select(item);
    message(reason);
    $(`[data-field="${key}"]`)?.focus({ preventScroll: true });
    return false;
  }

  function validate() {
    message();
    if (!catalog.name.trim()) return invalid(null, 'name', 'Enter a business name.');
    if (!catalog.category.trim()) return invalid(null, 'category', 'Enter the product category.');
    const email = document.createElement('input');
    email.type = 'email';
    email.value = catalog.email;
    if (!email.checkValidity()) return invalid(null, 'email', 'Check the contact email or leave it blank.');
    if (!/^[A-Z]{3}$/.test(catalog.currency) ||
        (Intl.supportedValuesOf && !Intl.supportedValuesOf('currency').includes(catalog.currency))) {
      return invalid(null, 'currency', 'Enter a currency code such as EUR, GBP or USD.');
    }
    if (selected && products.some(p => p !== selected && p.id === selected.id)) {
      return invalid(selected, 'id', 'Each product needs a unique link ID.');
    }
    const ids = new Set();
    for (const p of products) {
      if (!/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/i.test(p.id)) {
        return invalid(p, 'id', 'Enter a product ID using letters, numbers and single hyphens.');
      }
      if (ids.has(p.id)) return invalid(p, 'id', 'Each product needs a unique link ID.');
      ids.add(p.id);
      if (p.price !== null && (!Number.isFinite(p.price) || p.price < 0)) {
        return invalid(p, 'price', 'Leave the price blank or enter an amount such as 25 or 25,50.');
      }
      if (!p.hidden && !p.name.trim()) return invalid(p, 'name', 'Enter a product name or hide this item.');
      if (!p.hidden && !p.images.length) return invalid(p, '', 'Add a product photo or hide this item.');
    }
    return true;
  }

  // Only answer a preview opened from this editor. Local file origins are opaque.
  window.addEventListener('message', event => {
    if (event.data !== 'preview-ready' || !previews.has(event.source)) return;
    const local = location.protocol === 'file:';
    if (local ? !['null', 'file://'].includes(event.origin) : event.origin !== location.origin) return;
    event.source.postMessage(
      { type: 'preview-data', catalog: previews.get(event.source) },
      local ? '*' : location.origin
    );
  });

  function preview() {
    if (!validate()) return;
    const tab = window.open('index.html?preview=1', '_blank');
    if (tab) previews.set(tab, structuredClone(catalog));
    else message('Allow pop-ups for this local editor to open the preview.');
  }

  const serialized = () => 'window.CATALOG = ' + JSON.stringify(catalog, null, 2) + ';\n';
  const dialog = el('save-dialog');
  dialog.addEventListener('cancel', e => { if (busy) e.preventDefault(); });

  function save() {
    if (!validate()) return;
    const supported = 'showDirectoryPicker' in window;
    el('save-instructions').hidden = !supported;
    el('save-error').hidden = true;
    const write = $('[data-action=write]');
    write.hidden = !supported;
    write.textContent = folder ? 'Save in ' + folder.name : 'Choose website folder';
    dialog.showModal();
  }

  async function write() {
    let reason = 'Folder access is unavailable here. Download the catalog instead.';
    lock(true);
    try {
      const directory = folder || await window.showDirectoryPicker({ mode: 'readwrite', id: 'site-folder' });
      // Never create a new target. Check that this is the right folder and
      // another editing session hasn't changed the file since we loaded it.
      reason = 'Select the folder with index.html, editor.html and catalog.js together.';
      await directory.getFileHandle('index.html');
      await directory.getFileHandle('editor.html');
      const handle = await directory.getFileHandle('catalog.js');
      const file = await handle.getFile();
      reason = 'This catalog differs from the one you opened. Choose the original folder or download a copy to keep your edits.';
      const match = (await file.text()).match(/^\s*(?:\/\/[^\n]*\n\s*)*window\.CATALOG\s*=\s*(\{[\s\S]*\})\s*;?\s*$/);
      if (!match || JSON.stringify(JSON.parse(match[1])) !== baseline) throw new Error(reason);
      reason = 'The browser could not write catalog.js. Download it and replace the file manually.';
      const writer = await handle.createWritable();
      await writer.write(serialized());
      await writer.close();
      baseline = JSON.stringify(catalog);
      folder = directory;
      dirty = false;
      status('Changes saved', 'saved');
      dialog.close();
    } catch (e) {
      folder = null;
      if (e.name !== 'AbortError') {
        el('save-error').textContent = reason;
        el('save-error').hidden = false;
        $('[data-action=write]').textContent = 'Choose website folder';
      }
    } finally {
      lock(false);
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([serialized()], { type: 'text/javascript;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'catalog.js';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    dialog.close();
    status('Replace catalog.js', 'dirty');
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button || busy) return;
    const { action, index } = button.dataset;
    const i = products.indexOf(selected);
    switch (action) {
      case 'settings': select(null); break;
      case 'browse': browse(!$('aside').classList.contains('open')); break;
      case 'select': select(products[Number(index)]); break;
      case 'add': addProduct(); break;
      case 'earlier': move(products, i, i - 1); break;
      case 'later': move(products, i, i + 1); break;
      case 'remove':
        confirmRemoval('Remove this product?', 'This removes the entry from your catalog. Original photo files stay on disk.', () => {
          products.splice(i, 1);
          select(null);
        });
        break;
      case 'photo':
        photo = Number(index);
        el('photos').innerHTML = photoView();
        break;
      case 'photo-left': move(selected.images, photo, photo - 1); break;
      case 'photo-right': move(selected.images, photo, photo + 1); break;
      case 'cover': move(selected.images, photo, 0); break;
      case 'remove-photo':
        confirmRemoval('Remove this photo?', 'Only the selected photo and its descriptions will be removed from this product.', () => {
          selected.images.splice(photo, 1);
          photo = Math.max(0, photo - 1);
          render();
        });
        break;
      case 'reset-hero':
        catalog.heroImage = '';
        changed();
        render();
        break;
      case 'hero':
      case 'add-photos':
      case 'replace': upload(action); break;
      case 'preview': preview(); break;
      case 'save': save(); break;
      case 'write': write(); break;
      case 'download': download(); break;
      case 'cancel': dialog.close(); break;
    }
  });

  render();
})();
