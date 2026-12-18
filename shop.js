'use strict';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const encode = encodeURIComponent;
const decode = s => {try {return decodeURIComponent(s)} catch {return ''}};
const preview = new URLSearchParams(location.search).has('preview');
const panel = $('#panel');
const main = $('main');
const storeKey = 'cv-local-1';
let state = {saved:[], compare:[], cart:{}, recent:[], nick:''};
try {if(!preview) Object.assign(state, JSON.parse(localStorage.getItem(storeKey)))} catch {}
let en = false, slide = 0, page, param, catalog, products, brands, formats, current, galleryIndex = 0;
let notifyTimer;
const t = (it,eng) => en ? eng : it;
const localized = (obj,key) => (en && obj[key+'En']) || obj[key] || '';
const get = id => products.find(p=>p.id===id);
const label = p => esc(p.brand+' '+p.name);
const photo = p => p.images[0];
const fmt = p => esc(localized(p,'format'));
const cost = price => price == null ? t('Prezzo da confermare','Price to be confirmed') : new Intl.NumberFormat(t('it-IT','en-IE'),{style:'currency',currency:catalog.currency}).format(price);
const link = p => '#product/'+encode(p.id);
const unique = arr => [...new Set(arr.filter(Boolean))];
const newCount = 7;
const normalize = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’']/g,'');
const section = name => '#catalog?'+new URLSearchParams({format:name});
const brandLink = name => '#catalog?'+new URLSearchParams({brand:name});
const titles = () => ({
  home: 'Home', catalog:t('Tutti i prodotti','All products'), newest:t('Novità','New arrivals'), brands:t('Marchi','Brands'),
  favorites:t('Preferiti','Wishlist'), compare:t('Confronta','Compare'), cart:t('Carrello','Cart'), account:t('Profilo','Profile'),
  guides:t('Guide','Guides'), about:t('Chi siamo','About us'), help:t('Assistenza','Help center'),
  privacy:t('Privacy e cookie','Privacy & cookies'), terms:t('Condizioni di utilizzo','Terms of use'), sitemap:t('Mappa del sito','Site map')
});
function save() {
  if(preview) return;
  try {localStorage.setItem(storeKey,JSON.stringify(state))} catch {notify(t('Dati salvati solo per questa visita.','Saved for this visit only.'))}
}
function notify(text) {
  clearTimeout(notifyTimer);
  $('#message').textContent = text;
  $('#message').classList.add('show');
  notifyTimer=setTimeout(()=>$('#message').classList.remove('show'),2300);
}
function start(data) {
  catalog=data;
  products=data.products.filter(p=>!p.hidden);
  brands=unique(products.map(p=>p.brand)).sort((a,b)=>a.localeCompare(b));
  formats=unique(products.map(p=>p.format));
  for(const key of ['recent','saved','compare']) state[key]=state[key].filter(get);
  state.cart=Object.fromEntries(Object.entries(state.cart).filter(([id,q])=>get(id)?.price!=null&&Number.isInteger(q)&&q>0&&q<=99));
  document.documentElement.style.setProperty('--green',/^#[\da-f]{6}$/i.test(data.accent)? data.accent : '#096040');
  render();
}
function button(action,key,title,cls='',size=20,value=''){
  return `<button class="${cls}" data-action="${action}" data-value="${esc(value)}" title="${title}" aria-label="${title}">${icon(key,size)}</button>`;
}
function navItem(id,key,extra=''){
  return `<a href="#${id}">${key?icon(key,18):''}${titles()[id]}${extra}</a>`;
}
function logo(){
  return `<a href="#home" class="logo"><img src="assets/leaf.svg" alt="">${esc(catalog.name)}</a>`;
}
function formatName(f){
  if(f==='Vaporizzatore') return t('Vaporizzatori','Vaporizers');
  return fmt(products.find(p=>p.format===f));
}
const formatLinks = () => formats.map(f=>`<a href="${esc(section(f))}">${formatName(f)}</a>`).join('');
const brandLinks = () => brands.map(b=>`<a href="${esc(brandLink(b))}">${esc(b)}</a>`).join('');
const countCart = () => Object.values(state.cart).reduce((a,b)=>a+b,0);
function header() {
  const txt=titles();
  const searchHint=t('Cerca prodotti, marchi e varianti…','Search products, brands and variants…');
  const langSwitch=`<div class="pop-wrap"><button data-action="drop" aria-expanded="false" aria-label="${t('Lingua','Language')}"><i class="flag ${en?'gb':'it'}"></i>${t('Italiano','English')} ${icon('down',14)}</button>
    <div class="popup languages" hidden><button lang="it" data-action="it"><i class="flag it"></i>Italiano</button><button lang="en" data-action="en"><i class="flag gb"></i>English</button></div></div>`;
  $('header').innerHTML=`<a class="skip" href="#main">${t('Vai ai contenuti','Skip to content')}</a>
    <div class="top"><div class="wrap"><span class="notice">${icon('shield',16)} ${t('Sito riservato ai maggiorenni','For adults only')}</span>
    ${navItem('compare','compare','<span data-count="compare"></span>')} ${navItem('help','support')} ${langSwitch}</div></div>
    <div class="wrap mast">
    ${button('mobile','menu','Menu','mobile',24)}${logo()}
    <form id="search" role="search"><input type="search" placeholder="${searchHint}" name="q" aria-label="${searchHint}" autocomplete="off" maxlength="100">
    <button type="submit" aria-label="${t('Cerca','Search')}">${icon('search',23)}</button><div id="suggestions" class="popup" hidden></div></form>
    <div class="tools">${[['favorites','heart'],['account','user'],['cart','cart']].map(([id,key])=>`<a href="#${id}" aria-label="${txt[id]}"><span>${icon(key,25)}<b data-count="${id}"></b></span><small>${txt[id]}</small></a>`).join('')}</div></div>
    <nav class="nav"><div class="wrap">
      <div class="pop-wrap"><button data-action="drop" aria-expanded="false">${icon('menu')} ${txt.catalog} ${icon('down',15)}</button><div class="popup" hidden><a href="#catalog">${esc(catalog.category)} ${icon('arrow',16)}</a>${formatLinks()}${navItem('brands')}</div></div>
      ${navItem('newest','flame')}<a href="#catalog">${esc(catalog.category)}</a>${formats.slice(0,3).map(f=>`<a href="${esc(section(f))}">${formatName(f)}</a>`).join('')}
      <div class="pop-wrap"><button data-action="drop" aria-expanded="false">${txt.brands} ${icon('down',15)}</button><div class="popup brand-pop" hidden>${navItem('brands','grid')}${brandLinks()}</div></div>
      ${navItem('about')}${navItem('guides','book')}
    </div></nav>`;
  updateCounts();
}
function updateCounts(){
  const sizes={favorites:state.saved.length,compare:state.compare.length,cart:countCart()};
  $$('[data-count]').forEach(el=>{
    const k=el.dataset.count,n=sizes[k];
    el.textContent = k==='compare'&&n?'('+n+')':n||k==='cart'?n:'';
  });
}
function footer(){
  $('footer').innerHTML=`<div class="wrap foot">
   <div>${logo()}<p>${t('Catalogo di prodotti alla cannabis per adulti.','Cannabis product catalog for adults.')}</p></div>
   <div><b>${t('Catalogo','Catalog')}</b>${navItem('catalog')}${navItem('newest')}${navItem('brands')}${navItem('compare')}</div>
   <div><b>${t('Informazioni','Information')}</b>${navItem('about')}${navItem('guides')}${navItem('help')}${navItem('sitemap')}</div>
   <div><b>${t('Area personale','Personal area')}</b>${navItem('account')}${navItem('favorites')}${navItem('cart')}</div>
   </div><div class="wrap legal"><span>© ${new Date().getFullYear()} ${esc(catalog.name)}</span>${navItem('privacy')}${navItem('terms')}</div>`;
}
function render(keepScroll=false){
  if(panel.open) panel.close();
  document.documentElement.lang=t('it','en');
  const [route,query] = location.hash.slice(1).split('?');
  [page,param]=route.split('/');
  param=decode(param||'');
  page ||= 'home';
  current=page==='product'&&get(param);
  galleryIndex=0;
  const title=current?current.brand+' '+current.name:titles()[page]||'';
  document.title=(page==='home'?catalog.name+' | '+catalog.category:title+' | '+catalog.name);
  header();
  footer();
  let body='';
  switch(page){
    case 'home': body=home();break;
    case 'catalog':case 'newest':body=listing(new URLSearchParams(query));break;
    case 'brands':body=`<div class="brands list">${brandLinks()}</div>`;break;
    case 'product':body=current?detail(current):empty('search',t('Prodotto non trovato','Product not found'));break;
    case 'favorites':body=state.saved.length?grid(state.saved.map(get)):empty('heart',t('Non hai ancora prodotti preferiti. Seleziona il cuore su un prodotto per salvarlo.','Your wishlist is empty. Select the heart on a product to save it.'));break;
    case 'compare':body=comparison();break;
    case 'account':body=profile();break;
    case 'cart':body=cart();break;
    default:body=info();
  }
  main.innerHTML=page==='home'?body:`<div class="wrap inside">
   <div class="crumbs"><a href="#home">Home</a> ${icon('next',13)} ${current?`<a href="#catalog">${esc(catalog.category)}</a>${icon('next',13)}`:''}${esc(title)}</div>
   ${current||page==='catalog'||page==='newest'?'':`<h1>${esc(title)}</h1>`}${body}</div>`;
  if(!keepScroll) window.scrollTo({top:0,behavior:'instant'});
}

function img(im,cls='',lazy=true) {
  if(!im) return '';
  return `<img class="${cls}" src="${esc(im.src)}" alt="${esc(localized(im,'alt'))}" ${lazy?'loading="lazy"':''}>`;
}
function empty(key,msg) {
  return `<section class="empty">${icon(key,40)}<h2>${msg}</h2><a class="btn" href="#catalog">${titles().catalog} ${icon('arrow',18)}</a></section>`;
}
function toggleBtn(p,key,text=false){
  const fav=key==='saved', active=state[key].includes(p.id);
  let name=fav?(active?t('Rimuovi dai preferiti','Remove from wishlist'):t('Aggiungi ai preferiti','Save to wishlist')):
    (active?t('Rimuovi dal confronto','Remove from comparison'):t('Confronta','Compare'));
  return `<button class="toggle ${fav?'fav':'vs'} ${text?'with-text':''}" data-action="${key}" data-value="${esc(p.id)}" title="${name}" aria-label="${name} · ${label(p)}" aria-pressed="${active}">${icon(fav?'heart':'compare',19)}${text?name:''}</button>`;
}
function card(p){
  const isNew=products.indexOf(p)<newCount;
  return `<article class="card"><div class="cover">
     <a href="${link(p)}" aria-label="${label(p)}">${img(photo(p))}</a>
     ${isNew?`<span class="new">${titles().newest}</span>`:''}${toggleBtn(p,'saved')}
    </div><div class="card-copy">
     <a class="kicker" href="${esc(brandLink(p.brand))}">${esc(p.brand)}</a>
     <h3><a href="${link(p)}">${esc(p.name)}</a></h3>
     <span class="meta">${fmt(p)}${p.variant?' · '+esc(p.variant):''}</span>
     <div class="price"><strong>${cost(p.price)}</strong>${toggleBtn(p,'compare')}</div>
     <a class="btn outline" href="${link(p)}">${t('Vai al prodotto','View product')} ${icon('arrow',17)}</a>
    </div></article>`;
}
const grid = ps => `<div class="grid">${ps.map(card).join('')}</div>`;
const arrowPair=(action)=>`<div class="arrows">${button(action,'prev',t('Precedente','Previous'),'circle',17,-1)}${button(action,'next',t('Successivo','Next'),'circle',17,1)}</div>`;
function rail(heading,items,viewMore='#catalog'){
  if(!items.length) return '';
  return `<section class="rail"><div class="section-title"><h2>${heading}</h2><a class="more" href="${viewMore}">${t('Vedi tutti','View all')} ${icon('arrow',17)}</a>
  ${items.length>1?arrowPair('scroll'):''}</div><div class="track">${items.map(card).join('')}</div></section>`;
}
// The original photos supply the hero silhouettes. Replacing a source disables
// its custom crop, leaving a regular product photograph on its own slide.
const crops = {
  'images/raw-garden-cereal-milk.jpg':'raw',
  'images/muha-meds-dual-flavor.jpg':'muha',
  'images/fade-berry-lover-trio.jpg':'fade'
};
function featured(){
  return products.filter(p=>photo(p)).slice(0,3);
}
function hero(){
  const picks=featured();
  slide=slide%(picks.length+1);
  const p=picks[slide-1];
  const title=p?p.brand:localized(catalog,'heroTitle');
  const description=p?[p.name,p.variant].filter(Boolean).join(' · '):localized(catalog,'heroText');
  const custom=!p&&catalog.heroImage;
  const art=p?[p]:picks.filter(item=>crops[photo(item).src]);
  const artwork=custom?'':art.map(item=>{
    const view=crops[photo(item).src];
    return view?`<div class="device ${view}">${img(photo(item),'',false)}</div>`:img(photo(item),'hero-photo',false);
  }).join('');
  return `<div class="slide ${p?'single':''} ${custom?'custom':''}">
    <img class="backdrop" src="${custom?esc(catalog.heroImage):'assets/foliage.png'}" alt="">
    <div class="art ${art.length===1?'solo':''}" aria-hidden="true">${artwork}</div>
    <div class="hero-copy"><span class="eyebrow"><i></i>${esc(p?catalog.category:t('In evidenza','Featured'))}</span>
    <h1 class="${title.length>23?'long':''}">${esc(title)}</h1>${description?`<p>${esc(description)}</p>`:''}
    <a class="btn bright" href="${p?link(p):'#catalog'}">${p?t('Vai al prodotto','View product'):t('Esplora il catalogo','Explore the catalog')} ${icon('arrow',19)}</a></div>
    </div>${picks.length?arrowPair('slide')+`<div class="dots">${[null,...picks].map((item,i)=>`<button aria-label="${item?label(item):titles().catalog}" aria-current="${i===slide}" data-action="dot" data-value="${i}"></button>`).join('')}</div>`:''}`;
}
function home(){
  const guide=guides();
  return `<div class="wrap">
    <section class="hero" aria-label="${t('In evidenza','Featured')}">${hero()}</section>
    ${rail(t('Novità in catalogo','New arrivals'),products.slice(0,newCount),'#newest')}
    <section class="features">
    ${[
      ['camera', t('Foto originali','Original photos'),t('Dispositivi e confezioni','Devices and packaging'),'about'],
      ['tag',t('Tutti i marchi','All brands'),t('Sfoglia dalla A alla Z','Browse from A to Z'),'brands'],
      ['compare',t('Confronta prodotti','Compare products'),t('Fino a quattro modelli','Up to four models'),'compare'],
      ['support',t('Assistenza','Help center'),t('Domande frequenti','Frequently asked questions'),'help']
    ].map(([k,a,b,url])=>`<a href="#${url}">${icon(k,28)}<span><b>${a}</b>${b}</span></a>`).join('')}</section>
    ${rail(t('Altri prodotti da scoprire','More to explore'),products.slice(newCount))}
    <section class="brand-section"><div class="section-title"><h2>${t('Marchi in evidenza','Featured brands')}</h2>${navItem('brands','grid')}</div><div class="brands">${brands.slice(0,6).map(b=>`<a href="${esc(brandLink(b))}">${esc(b)}</a>`).join('')}</div></section>
    <section class="learn"><h2>${t('Guide e approfondimenti','Guides and articles')}</h2><div class="articles">${guide.map(([title,copy],i)=>`<a href="#guides/${i}">${icon(['box','camera','compare'][i],26)}<h3>${title}</h3>${icon('arrow')}</a>`).join('')}</div></section>
    <section class="intro"><h2>${esc(catalog.name)}</h2><p>${esc(localized(catalog,'about'))}</p></section>
    </div>`;
}
function matches(p,q){
  const haystack=normalize([p.name,p.brand,p.variant,p.format,p.formatEn,p.description,p.descriptionEn,catalog.category].join(' '));
  return normalize(q).split(/\s+/).every(word=>haystack.includes(word));
}
function listing(params) {
  const q=params.get('q')||'',f=params.get('format'),b=params.get('brand'),order=params.get('sort');
  const items=(page==='newest'?products.slice(0,newCount):products).filter(p=>(!b||p.brand===b)&&(!f||p.format===f)&&matches(p,q));
  const title=q?t('Risultati per','Results for')+' “'+esc(q)+'”':page==='newest'?titles().newest:esc(b)||(formats.includes(f)?formatName(f):esc(catalog.category));
  if(order==='name') items.sort((a,b)=>a.name.localeCompare(b.name));
  if(['asc','desc'].includes(order)) items.sort((a,b)=>a.price==null?1:b.price==null?-1:(a.price-b.price)*(order==='asc'?1:-1));
  const select=(key,name,choices)=>`<select aria-label="${name}" name="${key}"><option value="">${name}</option>${choices.map(([v,l])=>`<option value="${esc(v)}" ${v===params.get(key)?'selected':''}>${l}</option>`).join('')}</select>`;
  $('#search input').value=q;
  const available=page==='newest'?products.slice(0,newCount):products;
  const typeOptions=unique(available.map(p=>p.format));
  const brandOptions=unique(available.map(p=>p.brand)).sort((a,b)=>a.localeCompare(b));
  return `<h1>${title} <small>(${items.length})</small></h1><div class="filters">
  ${select('format',t('Tutti i formati','All formats'),typeOptions.map(f=>[f,formatName(f)]))}
  ${select('brand',t('Tutti i marchi','All brands'),brandOptions.map(b=>[b,esc(b)]))}
  ${q||f||b||order?`<a href="#catalog">${icon('close',15)} ${t('Azzera','Reset')}</a>`:''}
  ${select('sort',t('Ordina per','Sort by'),[['name',t('Nome','Name')+' A–Z'],['asc',t('Prezzo crescente','Lowest price')],['desc',t('Prezzo decrescente','Highest price')]])}
  </div>${items.length?grid(items):empty('search',t('Nessun risultato. Prova un altro nome o formato.','No results. Try another name or format.'))}`;
}

function gallery(p,full=false) {
  const im=p.images[galleryIndex];
  return `<div class="stage">${img(im,'',false)}${full?'':button('zoom','zoom',t('Ingrandisci','Enlarge'),'circle')}${p.images.length>1?arrowPair('gallery'):''}</div>
  <p class="caption">${esc(localized(im,'alt'))}</p>
  ${p.images.length>1?`<div class="thumbs">${p.images.map((im,i)=>`<button data-action="photo" data-value="${i}" aria-current="${galleryIndex===i}">${img(im)}</button>`).join('')}</div>`:''}`;
}
function detail(p){
  state.recent=unique([p.id,...state.recent]).slice(0,10);
  save();
  return `<div class="detail"><section id="gallery">${gallery(p)}</section><section>
  <a class="kicker" href="${esc(brandLink(p.brand))}">${esc(p.brand)}</a>
  <h1>${esc(p.name)}</h1><span class="amount">${cost(p.price)}</span>
  <p>${esc(localized(p,'description'))}</p>
  <dl>${[[t('Categoria','Category'),esc(catalog.category)],[t('Formato','Format'),fmt(p)],[t('Variante','Variant'),esc(p.variant)]].filter(([,v])=>v).map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
  ${p.price!=null?`<button class="btn add" data-action="add" data-value="${esc(p.id)}">${icon('cart')} ${t('Aggiungi al carrello','Add to cart')}</button>`:''}
  <div class="actions">${toggleBtn(p,'saved',true)} ${toggleBtn(p,'compare',true)}</div>
  <details><summary>${t('Informazioni sulle immagini','About the photos')}</summary><p>${t('Le immagini mostrano i prodotti e le confezioni fotografati. Le diciture in etichetta non costituiscono una verifica indipendente del contenuto.','The photos show the products and their packaging. Label text is not independent verification of the contents.')}</p></details>
  </section></div>${rail(t('Potrebbero interessarti','Related products'),products.filter(x=>x!==p&&x.format===p.format).slice(0,7))}`;
}
function comparison(){
  const items=state.compare.map(get);
  if(!items.length) return empty('compare',t('Usa le due frecce sulle schede per confrontare fino a quattro prodotti.','Use the two arrows on product cards to compare up to four products.'));
  return `<div class="table-wrap"><table><thead><tr><th>${t('Prodotto','Product')}</th>${items.map(p=>`<td><a href="${link(p)}">${img(photo(p))}${label(p)}</a>${toggleBtn(p,'compare',true)}</td>`).join('')}</tr></thead><tbody>
    ${[[t('Prezzo','Price'),p=>cost(p.price)],[t('Marchio','Brand'),p=>esc(p.brand)],[t('Formato','Format'),fmt],[t('Variante','Variant'),p=>esc(p.variant)||'—'],[t('Descrizione','Description'),p=>esc(localized(p,'description'))]].map(([k,v])=>`<tr><th>${k}</th>${items.map(p=>`<td>${v(p)}</td>`).join('')}</tr>`).join('')}
    </tbody></table></div><a href="#catalog" class="btn">${titles().catalog} ${icon('arrow')}</a>`;
}
function profile(){
  return `<div class="profile"><h2>${state.nick?t('Ciao, ','Hello, ')+esc(state.nick):t('Il tuo spazio','Your space')}</h2>
  <p>${t('Il nome, i preferiti e la cronologia restano in questo browser.','Your name, wishlist and history stay in this browser.')}</p>
  <form id="profile"><input name="nick" aria-label="${t('Nome','Name')}" placeholder="${t('Nome','Name')}" maxlength="40" value="${esc(state.nick)}"><button class="btn">${t('Salva','Save')}</button></form>
  <div class="actions">${navItem('favorites','heart')} ${navItem('compare','compare')} ${navItem('cart','cart')}</div>
  <button data-action="clear" class="muted">${t('Cancella i dati locali','Clear local data')}</button></div>
  ${rail(t('Visti di recente','Recently viewed'),state.recent.map(get))}`;
}
function cart(){
  const rows=Object.entries(state.cart);
  if(!rows.length) return empty('cart',t('Il tuo carrello è vuoto.','Your cart is empty.'));
  const sum=rows.reduce((total,[id,q])=>total+get(id).price*q,0);
  return `<div class="cart-view"><div>${rows.map(([id,q])=>{
    const p=get(id);
    return `<div class="line"><a href="${link(p)}">${img(photo(p))}<span>${label(p)}<small>${cost(p.price)}</small></span></a><div class="qty">
      ${button('minus','minus',t('Riduci','Decrease'),'qty-btn',16,id)}${q}${button('plus','plus',t('Aumenta','Increase'),'qty-btn',16,id)}</div>
      <strong>${cost(p.price*q)}</strong>${button('remove','bin',t('Rimuovi','Remove'),'remove',19,id)}</div>`;
  }).join('')}</div><aside><h2>${t('Riepilogo','Summary')}</h2><div class="price">${t('Totale','Total')} <strong>${cost(sum)}</strong></div>
   <p>${t('Il carrello è salvato su questo dispositivo. Ordini e pagamenti online non sono attivi.','Your cart is saved on this device. Online orders and payments are unavailable.')}</p>
   <a href="#catalog" class="btn">${t('Torna al catalogo','Back to catalog')} ${icon('arrow',16)}</a></aside></div>`;
}
function guides(){
  return [
    [t('Vaporizzatori, kit e pre-roll','Vaporizers, kits and pre-rolls'),
     t('Nel catalogo Cannabis, il formato distingue i dispositivi singoli dai kit e dai pre-roll. Un kit mostra più elementi insieme. Per esempio, la serie Donuts di Fryd include nelle foto sia il dispositivo sia un pre-roll. Seleziona un formato nel catalogo per vedere solo i prodotti di quel tipo.','In the Cannabis catalog, format distinguishes individual devices from kits and pre-rolls. A kit groups several items together. For example, the Fryd Donuts photos show both the device and a pre-roll. Choose a format in the catalog to see only products of that type.')],
    [t('Come leggere le etichette','Reading product labels'),
     t('Il marchio è il nome che trovi sopra il titolo della scheda. La variante identifica la versione fotografata. Quando è indicato un peso, il valore si riferisce a quanto riportato sulla confezione. Ingrandisci la foto per leggere le diciture originali. Le foto da sole non confermano composizione o provenienza.','The brand appears above the product name. The variant identifies the version in the photo. A listed weight comes from the packaging. Enlarge each photo to read the original label. Photos alone cannot confirm composition or origin.')],
    [t('Confrontare i modelli','Comparing models'),
     t('Seleziona le due frecce accanto al prezzo su due o più schede. Apri Confronta per vedere marchio, prezzo, formato e variante affiancati. Puoi tenere fino a quattro modelli nel confronto e salvare gli altri fra i preferiti con il cuore.','Select the two arrows beside the price on two or more cards. Open Compare to see the brands, prices, formats and variants side by side. Compare up to four models and use the heart to keep others on your wishlist.')]
  ];
}
function info(){
  const faq=[
    [t('Dove trovo le altre foto?','Where are the other photos?'), t('Apri la scheda prodotto e scegli una miniatura sotto la foto principale. L’icona nell’angolo apre la foto a schermo intero.','Open a product and choose a thumbnail below the main image. The corner icon opens the full photo.')],
    [t('Come cambio lingua?','How can I change the language?'),t('Apri il menu con la bandiera in alto a destra e scegli Italiano o English.','Select the flag at the top right and choose Italiano or English.')],
    [t('Dove vengono salvati i miei preferiti?','Where is my wishlist saved?'), t('Restano nel browser su questo dispositivo. Puoi cancellarli dalla pagina Profilo.','They stay in this browser on this device. You can clear them from Profile.')],
    [t('Posso ordinare online?','Can I order online?'),t('Il catalogo permette di consultare e confrontare i prodotti. Il carrello calcola il totale sul dispositivo e non invia ordini.','You can browse and compare products. The cart calculates a local total. It does not submit orders.')]
  ];
  const entries={
    about:esc(localized(catalog,'about')),
    privacy:t('Il sito salva in questo browser il nome facoltativo, il carrello, gli ultimi prodotti consultati, i preferiti e i confronti. Puoi cancellare questi dati dal Profilo. Il catalogo non utilizza cookie di profilazione o servizi di analisi.','This site stores your optional name, cart, recent products, wishlist and comparisons in this browser. Clear this data from your profile. The catalog uses no tracking cookies or analytics services.'),
    terms:t('Catalogo informativo riservato a un pubblico adulto. Marchi e nomi servono a identificare i prodotti in foto. Le immagini e le descrizioni non certificano il contenuto delle confezioni. Il carrello non genera ordini o pagamenti.','This informational catalog is for adults. Names and brands identify the products pictured. Photographs and descriptions do not certify package contents. The cart does not place orders or process payments.')
  };
  const contact=catalog.email?`<a class="btn" href="mailto:${esc(catalog.email)}">${esc(catalog.email)}</a>`:'';
  if(page==='sitemap')return `<div class="brands list">${Object.keys(titles()).filter(k=>k!=='sitemap').map(k=>navItem(k)).join('')}</div>`;
  if(page==='help'||page==='guides') return `<div class="text-page">${(page==='help'?faq:guides()).map(([h,b],i)=>`<details ${i===Number(param||0)?'open':''}><summary>${h}</summary><p>${b}</p></details>`).join('')}
  ${page==='help'?contact:`<a class="btn" href="#catalog">${titles().catalog} ${icon('arrow')}</a>`}</div>`;
  return Object.hasOwn(entries,page)?`<div class="text-page"><p>${entries[page]}</p>${page==='about'?contact:''}<div class="actions">${navItem('help','support')}${navItem('account','user')}</div></div>`:empty('search',t('Pagina non trovata','Page not found'));
}

function closePopups(except=null){
  $$('.popup').forEach(pop=>{
    if(pop===except)return;
    pop.hidden=true;
    if(pop.previousElementSibling?.matches('[data-action="drop"]')) pop.previousElementSibling.setAttribute('aria-expanded','false');
  });
}
function dialog(content,cls,title){
  panel.className=cls;
  panel.setAttribute('aria-label',title);
  panel.innerHTML=button('close','close',t('Chiudi','Close'),'circle dismiss')+content;
  panel.showModal();
}
function changePhoto(i){
  if(!current)return;
  galleryIndex=(i+current.images.length)%current.images.length;
  const zoom=panel.open&&panel.className==='zoom';
  $(zoom?'#expanded':'#gallery').innerHTML=gallery(current,zoom);
}
function adjustCart(id,q){
  if(!get(id)||get(id).price==null) return;
  if(q<=0) delete state.cart[id];
  else state.cart[id]=Math.min(q,99);
  save(); updateCounts();
  if(page==='cart')render(true);
}
function toggle(key,id){
  const list=state[key], on=list.includes(id);
  if(!on&&key==='compare'&&list.length>=4){
    notify(t('Puoi confrontare fino a quattro prodotti.','Compare up to four products.'));
    return;
  }
  state[key]=on?list.filter(x=>x!==id):[id,...list];
  save();
  if(page==='favorites'||page==='compare') render(true);
  else {
    updateCounts();
    $$('.toggle').filter(el=>el.dataset.value===id&&el.dataset.action===key).forEach(el=>{
      el.outerHTML=toggleBtn(get(id),key,el.classList.contains('with-text'));
    });
  }
  notify(on?t('Prodotto rimosso','Product removed'):key==='saved'?t('Aggiunto ai preferiti','Saved to wishlist'):t('Aggiunto al confronto','Added to comparison'));
}
function moveSlide(i){
  const len=featured().length+1;
  slide=(i+len)%len;
  $('.hero').innerHTML=hero();
}
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-action]'),a=el?.dataset.action,v=el?.dataset.value;
  if(e.target===panel||e.target.closest('a')) panel.close();
  if(e.target.closest('.skip')){e.preventDefault();main.tabIndex=-1;main.focus();return}
  if(!e.target.closest('#search'))closePopups(a==='drop'?el.nextElementSibling:null);
  if(!el) return;
  switch(a){
    case 'drop':{
      const menu=el.nextElementSibling;
      menu.hidden=!menu.hidden;
      el.setAttribute('aria-expanded',String(!menu.hidden));break;
    }
    case 'mobile':
      dialog(`<div class="mobile-links">${logo()}${navItem('catalog','grid')}${navItem('newest','flame')}${formatLinks()}${navItem('brands','tag')}${navItem('compare','compare')}${navItem('account','user')}${navItem('guides','book')}${navItem('about','leaf')}${navItem('help','support')}</div>`,'drawer','Menu');break;
    case 'en':case 'it':en=a==='en';render(true);break;
    case 'slide':moveSlide(slide+Number(v));break;
    case 'dot':moveSlide(Number(v));break;
    case 'scroll':{
      const track=el.closest('.rail').querySelector('.track');
      const end=track.scrollWidth-track.clientWidth;
      const distance=(track.children[1].offsetLeft-track.children[0].offsetLeft);
      const pos=v==='1'&&track.scrollLeft>=end-2?0:v==='-1'&&track.scrollLeft<2?end:track.scrollLeft+Number(v)*distance;
      track.scrollTo({left:pos,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});break;
    }
    case 'saved':case 'compare': toggle(a,v);break;
    case 'photo':changePhoto(Number(v));break;
    case 'zoom':dialog(`<div id="expanded">${gallery(current,true)}</div>`,'zoom',current.name);break;
    case 'gallery':changePhoto(galleryIndex+Number(v));break;
    case 'close':panel.close();break;
    case 'remove':adjustCart(v,0);break;
    case 'plus':case 'minus':adjustCart(v,state.cart[v]+(a==='plus'?1:-1));break;
    case 'add':
      adjustCart(v,(state.cart[v]||0)+1);
      dialog(`<h2>${t('Il tuo carrello','Your cart')}</h2><div class="cart-confirm">${img(photo(get(v)))}<strong>${label(get(v))}<small>${state.cart[v]} × ${cost(get(v).price)}</small></strong></div>
      <a href="#cart" class="btn">${t('Vedi carrello','View cart')} ${icon('arrow')}</a>
      <button class="btn outline" data-action="close">${t('Continua a esplorare','Keep browsing')}</button>`,'added',titles().cart);break;
    case 'clear':
      dialog(`<h2>${t('Vuoi eliminare tutti i dati locali?','Clear all local data?')}</h2><p>${t('Eliminerai profilo, preferiti, confronti, cronologia e carrello da questo browser.','This removes your profile, wishlist, comparisons, history and cart from this browser.')}</p>
      <button class="btn" data-action="confirm-clear">${t('Elimina','Delete')}</button><button class="btn outline" data-action="close">${t('Annulla','Cancel')}</button>`,'added',titles().account);break;
    case 'confirm-clear':state={saved:[],compare:[],nick:'',recent:[],cart:{}}; save();render();break;
  }
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')closePopups();
  if(e.target.matches('input,select'))return;
  const delta=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
  if(!delta)return;
  if(page==='home'&&e.target.closest('.hero'))moveSlide(slide+delta);
  else if(current&&(!panel.open||panel.className==='zoom'))changePhoto(galleryIndex+delta);
});
document.addEventListener('input',e=>{
  if(!e.target.matches('#search input'))return;
  closePopups();
  const q=e.target.value.trim();
  if(!q)return;
  const found=products.filter(p=>matches(p,q));
  const pop=$('#suggestions');
  pop.innerHTML=found.length?found.slice(0,5).map(p=>`<a href="${link(p)}">${img(photo(p))}<span>${label(p)}</span><strong>${cost(p.price)}</strong></a>`).join('')+
    `<button type="submit">${t('Tutti i risultati','All results')} (${found.length}) ${icon('arrow',16)}</button>`:`<p>${t('Nessun risultato','No results')}</p>`;
  pop.hidden=false;
});
document.addEventListener('submit',e=>{
  e.preventDefault();
  if(e.target.id==='search'){
    closePopups();
    const q=e.target.elements.q.value.trim();
    location.hash=q?'catalog?'+new URLSearchParams({q}):'catalog';
  } else if(e.target.id==='profile'){
    state.nick=e.target.elements.nick.value.trim();
    save();render(true);notify(t('Profilo salvato','Profile saved'));
  }
});
document.addEventListener('change',e=>{
  if(!e.target.matches('.filters select'))return;
  const params=new URLSearchParams(location.hash.split('?')[1]);
  if(e.target.value)params.set(e.target.name,e.target.value);else params.delete(e.target.name);
  location.hash=page+(params.size?'?'+params:'');
});
window.addEventListener('hashchange',()=>render());
if(preview && window.opener){
  const local=location.protocol==='file:';
  window.addEventListener('message',event=>{
    if(event.source!==window.opener||event.data?.type!=='preview-data')return;
    if(local?!['null','file://'].includes(event.origin):event.origin!==location.origin)return;
    start(event.data.catalog);
  });
  window.opener.postMessage('preview-ready',local?'*':location.origin);
}
start(window.CATALOG);
