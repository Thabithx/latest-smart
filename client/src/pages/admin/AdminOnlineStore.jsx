import React, { useEffect, useState } from 'react';
import { ExternalLink, FileText, Globe, Navigation as NavIcon, Palette, Plus, Tag, Upload } from 'lucide-react';
import api from '../../services/api';
import {
   ActionDeleteButton,
   ShopifyBadge,
   ShopifyCard,
   ShopifyEmptyState,
   ShopifyModal,
   ShopifyPageHeader
} from '../../components/admin/EnterprisePrimitives';

export default function AdminOnlineStore({ mode = 'themes' }) {
   const [themes, setThemes] = useState([]);
   const [pages, setPages] = useState([]);
   const [menus, setMenus] = useState([]);
   const [posts, setPosts] = useState([]);
   const [files, setFiles] = useState([]);
   const [redirects, setRedirects] = useState([]);
   const [domains, setDomains] = useState([]);
   const [settings, setSettings] = useState({});
   const [modalOpen, setModalOpen] = useState(false);
   const [draft, setDraft] = useState({});

   const [reloadNonce, setReloadNonce] = useState(0);
   const reload = () => setReloadNonce((n) => n + 1);

   useEffect(() => {
      let active = true;
      Promise.all([
         api.get('/enterprise/themes').catch(() => ({ data: { data: [] } })),
         api.get('/enterprise/cms-pages').catch(() => ({ data: { data: [] } })),
         api.get('/enterprise/nav-menus').catch(() => ({ data: { data: [] } })),
         api.get('/enterprise/blog-posts').catch(() => ({ data: { data: [] } })),
         api.get('/enterprise/media-files').catch(() => ({ data: { data: [] } })),
         api.get('/enterprise/redirects').catch(() => ({ data: { data: [] } })),
         api.get('/enterprise/domains').catch(() => ({ data: { data: [] } })),
         api.get('/settings').catch(() => ({ data: { data: {} } }))
      ])
         .then(([t, p, m, b, f, r, d, s]) => {
            if (!active) return;
            setThemes(t.data?.data || []);
            setPages(p.data?.data || []);
            setMenus(m.data?.data || []);
            setPosts(b.data?.data || []);
            setFiles(f.data?.data || []);
            setRedirects(r.data?.data || []);
            setDomains(d.data?.data || []);
            setSettings(s.data?.data || {});
         })
         .catch((err) => console.error(err));
      return () => { active = false; };
   }, [mode, reloadNonce]);

   const handleCreate = async (e) => {
      e.preventDefault();
      try {
         if (mode === 'pages') {
            await api.post('/enterprise/cms-pages', { ...draft, slug: (draft.slug || draft.title || 'page').toLowerCase().replace(/[^a-z0-9-]+/g, '-'), published: true });
         } else if (mode === 'blog') {
            await api.post('/enterprise/blog-posts', { ...draft, slug: (draft.slug || draft.title || 'post').toLowerCase().replace(/[^a-z0-9-]+/g, '-'), published: true, author: 'Latest Smart Editorial' });
         } else if (mode === 'navigation') {
            await api.post('/enterprise/nav-menus', {
               title: draft.title || 'Menu',
               handle: draft.handle || 'custom-menu',
               items: String(draft.linksText || 'Home|/').split('\n').filter(Boolean).map((line) => {
                  const [label, url] = line.split('|');
                  return { label: label?.trim() || 'Link', url: url?.trim() || '/' };
               })
            });
         } else if (mode === 'seo') {
            await api.post('/enterprise/redirects', draft);
         } else if (mode === 'domains') {
            await api.post('/enterprise/domains', { domain: draft.domain, isPrimary: Boolean(draft.isPrimary), sslStatus: 'active', verificationStatus: 'verified' });
         }
         setModalOpen(false);
         setDraft({});
         reload();
      } catch (err) {
         alert('Save failed: ' + (err.response?.data?.message || err.message));
      }
   };

   const handleMediaUpload = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const fd = new FormData();
      fd.append('images', file);
      try {
         const up = await api.post('/upload', fd);
         const url = up.data?.files?.[0]?.url || up.data?.urls?.[0] || up.data?.url;
         if (url) {
            await api.post('/enterprise/media-files', { filename: file.name, url, mimeType: file.type, size: file.size });
            reload();
         }
      } catch (err) {
         alert('Upload failed: ' + (err.response?.data?.message || err.message));
      }
   };

   const saveStoreSeo = async () => {
      try {
         await api.put('/settings', { seoTitle: settings.seoTitle, seoDescription: settings.seoDescription });
         alert('Global Storefront SEO updated cleanly.');
      } catch (err) {
         console.error(err);
      }
   };

   const titles = {
      themes: { title: 'Online Store Themes', subtitle: 'Customize active storefront palette, announcements, and layout presets.', action: null },
      pages: { title: 'Storefront Pages', subtitle: 'Publish custom informational & campaign landing pages at /pages/<slug>.', action: 'Create Page' },
      navigation: { title: 'Navigation Menus', subtitle: 'Edit header and footer menu link trees rendered on the storefront.', action: 'Create Menu' },
      blog: { title: 'Blog & Journal', subtitle: 'Publish lookbook editorials and style stories at /journal.', action: 'Publish Article' },
      files: { title: 'Files & Media Library', subtitle: 'Upload lookbook imagery, banners, and copy CDN URLs.', action: null },
      seo: { title: 'Search Engine Optimization & Redirects', subtitle: 'Configure default meta tags, robots visibility, and 301 URL redirects.', action: 'Add Redirect' },
      domains: { title: 'Domains & SSL', subtitle: 'Connect custom apex/www domains and inspect SSL certificate status.', action: 'Connect Domain' }
   }[mode] || { title: 'Online Store', subtitle: '' };

   return (
      <div className="space-y-5 pb-16">
         <ShopifyPageHeader
            title={titles.title}
            subtitle={titles.subtitle}
            actions={(
               <>
                  {mode === 'files' && (
                     <label className="px-3.5 py-2 rounded-lg bg-[#008060] text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5">
                        <Upload size={14} /> Upload Image
                        <input type="file" accept="image/*" className="hidden" onChange={handleMediaUpload} />
                     </label>
                  )}
                  {titles.action && (
                     <button type="button" onClick={() => { setDraft({}); setModalOpen(true); }} className="px-3.5 py-2 rounded-lg bg-[#008060] text-white text-xs font-semibold inline-flex items-center gap-1.5">
                        <Plus size={14} /> {titles.action}
                     </button>
                  )}
               </>
            )}
         />

         {mode === 'themes' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               {themes.map((t) => (
                  <ShopifyCard
                     key={t._id}
                     title={t.name}
                     subtitle={`Version ${t.version || '2.0'} · ${t.preset || 'Monochrome Editorial'}`}
                     actions={(
                        <div className="flex items-center gap-2">
                           <ShopifyBadge tone={t.isActive ? 'success' : 'neutral'}>{t.isActive ? 'Live Theme' : 'Standby'}</ShopifyBadge>
                           {!t.isActive && (
                              <button type="button" onClick={async () => {
                                 await Promise.all(themes.map((x) => api.put(`/enterprise/themes/${x._id}`, { isActive: x._id === t._id })));
                                 reload();
                              }} className="px-2.5 py-1 rounded bg-[#1A1A1A] text-white text-xs">
                                 Activate
                              </button>
                           )}
                        </div>
                     )}
                  >
                     <div className="flex items-center justify-between text-xs text-[#616161]">
                        <span className="flex items-center gap-1.5"><Palette size={14} /> Accent: {t.accentColor || '#D71920'}</span>
                        <a href="/" target="_blank" rel="noopener noreferrer" className="text-[#008060] hover:underline inline-flex items-center gap-1">
                           Preview Storefront <ExternalLink size={12} />
                        </a>
                     </div>
                  </ShopifyCard>
               ))}
            </div>
         )}

         {mode === 'pages' && (
            <ShopifyCard bodyClassName="p-0 overflow-hidden">
               {pages.length === 0 ? <ShopifyEmptyState title="No custom pages yet" /> : (
                  <div className="divide-y divide-[#EFEFEF]">
                     {pages.map((p) => (
                        <div key={p._id} className="p-4 flex items-center justify-between text-xs">
                           <div>
                              <p className="font-semibold text-[#1A1A1A] flex items-center gap-2"><FileText size={14} /> {p.title}</p>
                              <p className="font-mono text-[11px] text-[#616161] mt-0.5">/pages/{p.slug}</p>
                           </div>
                           <div className="flex items-center gap-2">
                              <a href={`/pages/${p.slug}`} target="_blank" rel="noopener noreferrer" className="px-2.5 py-1 rounded border hover:bg-[#F5F5F5]">View Live</a>
                              <ActionDeleteButton onClick={async () => { await api.delete(`/enterprise/cms-pages/${p._id}`); reload(); }} />
                           </div>
                        </div>
                     ))}
                  </div>
               )}
            </ShopifyCard>
         )}

         {mode === 'navigation' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               {menus.map((m) => (
                  <ShopifyCard key={m._id} title={m.title} subtitle={`Handle: ${m.handle}`} actions={<ActionDeleteButton onClick={async () => { await api.delete(`/enterprise/nav-menus/${m._id}`); reload(); }} />}>
                     <div className="space-y-1.5 text-xs">
                        {(m.items || []).map((it, idx) => (
                           <div key={idx} className="flex justify-between px-3 py-1.5 bg-[#F7F7F7] rounded">
                              <span className="font-medium flex items-center gap-1.5"><NavIcon size={12} /> {it.label}</span>
                              <span className="font-mono text-[#616161]">{it.url}</span>
                           </div>
                        ))}
                     </div>
                  </ShopifyCard>
               ))}
            </div>
         )}

         {mode === 'blog' && (
            <ShopifyCard bodyClassName="p-0 overflow-hidden">
               {posts.length === 0 ? <ShopifyEmptyState title="No journal posts" /> : (
                  <div className="divide-y divide-[#EFEFEF]">
                     {posts.map((post) => (
                        <div key={post._id} className="p-4 flex items-center justify-between text-xs">
                           <div>
                              <p className="font-semibold text-[#1A1A1A]">{post.title}</p>
                              <p className="text-[#616161] mt-0.5">/journal/{post.slug} · {post.author}</p>
                           </div>
                           <div className="flex items-center gap-2">
                              <a href="/journal" target="_blank" rel="noopener noreferrer" className="px-2.5 py-1 rounded border hover:bg-[#F5F5F5]">View Journal</a>
                              <ActionDeleteButton onClick={async () => { await api.delete(`/enterprise/blog-posts/${post._id}`); reload(); }} />
                           </div>
                        </div>
                     ))}
                  </div>
               )}
            </ShopifyCard>
         )}

         {mode === 'files' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
               {files.map((f) => (
                  <ShopifyCard key={f._id} bodyClassName="p-2.5">
                     <img src={f.url} alt={f.filename} className="w-full h-36 object-cover rounded border bg-[#FAFAFA]" />
                     <p className="text-xs font-medium mt-2 truncate">{f.filename}</p>
                     <div className="flex items-center justify-between mt-1.5">
                        <button type="button" onClick={() => { navigator.clipboard?.writeText(f.url); alert('Image URL copied.'); }} className="text-[11px] font-semibold text-[#008060] hover:underline">Copy URL</button>
                        <ActionDeleteButton onClick={async () => { await api.delete(`/enterprise/media-files/${f._id}`); reload(); }} />
                     </div>
                  </ShopifyCard>
               ))}
            </div>
         )}

         {mode === 'seo' && (
            <div className="space-y-4">
               <ShopifyCard title="Global Storefront Meta Tags">
                  <div className="space-y-3 text-xs">
                     <div><label className="block font-medium mb-1">Homepage SEO Title</label><input type="text" value={settings.seoTitle || ''} onChange={(e) => setSettings({ ...settings, seoTitle: e.target.value })} className="w-full px-3 py-2 border rounded-lg" placeholder="Latest Smart | Monochrome Technical Apparel Sri Lanka" /></div>
                     <div><label className="block font-medium mb-1">Meta Description</label><textarea rows={2} value={settings.seoDescription || ''} onChange={(e) => setSettings({ ...settings, seoDescription: e.target.value })} className="w-full p-2.5 border rounded-lg" /></div>
                     <button type="button" onClick={saveStoreSeo} className="px-4 py-2 rounded-lg bg-[#008060] text-white font-semibold">Save Store SEO</button>
                  </div>
               </ShopifyCard>
               <ShopifyCard title="URL Redirects (301)">
                  <div className="divide-y text-xs">
                     {redirects.map((r) => (
                        <div key={r._id} className="py-2 flex items-center justify-between">
                           <span className="font-mono"><Tag size={12} className="inline mr-1" /> {r.sourcePath} → {r.targetPath}</span>
                           <ActionDeleteButton onClick={async () => { await api.delete(`/enterprise/redirects/${r._id}`); reload(); }} />
                        </div>
                     ))}
                  </div>
               </ShopifyCard>
            </div>
         )}

         {mode === 'domains' && (
            <ShopifyCard bodyClassName="p-0 overflow-hidden">
               <div className="divide-y divide-[#EFEFEF]">
                  {domains.map((d) => (
                     <div key={d._id} className="p-4 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2.5">
                           <Globe size={16} className="text-[#008060]" />
                           <div>
                              <p className="font-semibold text-[#1A1A1A]">{d.domain}</p>
                              <p className="text-[11px] text-[#616161]">SSL: {d.sslStatus || 'active'} · DNS: {d.verificationStatus || 'verified'}</p>
                           </div>
                        </div>
                        <div className="flex items-center gap-2">
                           {d.isPrimary && <ShopifyBadge tone="success">Primary Domain</ShopifyBadge>}
                           {!d.isPrimary && <ActionDeleteButton onClick={async () => { await api.delete(`/enterprise/domains/${d._id}`); reload(); }} />}
                        </div>
                     </div>
                  ))}
               </div>
            </ShopifyCard>
         )}

         <ShopifyModal open={modalOpen} onClose={() => setModalOpen(false)} title={titles.action || 'New Record'} footer={(
            <>
               <button type="button" onClick={() => setModalOpen(false)} className="px-3.5 py-2 rounded-lg border text-xs">Cancel</button>
               <button type="button" onClick={handleCreate} className="px-4 py-2 rounded-lg bg-[#008060] text-white text-xs font-semibold">Save</button>
            </>
         )}>
            <div className="space-y-3">
               {(mode === 'pages' || mode === 'blog') && (
                  <>
                     <div><label className="block text-xs font-medium mb-1">Title</label><input type="text" value={draft.title || ''} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
                     <div><label className="block text-xs font-medium mb-1">URL Slug</label><input type="text" value={draft.slug || ''} onChange={(e) => setDraft({ ...draft, slug: e.target.value })} className="w-full px-3 py-2 border rounded-lg font-mono" placeholder="about-anuradhapura-atelier" /></div>
                     <div><label className="block text-xs font-medium mb-1">Content (HTML or Plain Text)</label><textarea rows={5} value={draft.content || ''} onChange={(e) => setDraft({ ...draft, content: e.target.value })} className="w-full p-2.5 border rounded-lg" /></div>
                  </>
               )}
               {mode === 'navigation' && (
                  <>
                     <div><label className="block text-xs font-medium mb-1">Menu Title</label><input type="text" value={draft.title || ''} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
                     <div><label className="block text-xs font-medium mb-1">Handle</label><input type="text" value={draft.handle || ''} onChange={(e) => setDraft({ ...draft, handle: e.target.value })} className="w-full px-3 py-2 border rounded-lg font-mono" placeholder="main-header" /></div>
                     <div><label className="block text-xs font-medium mb-1">Links (one per line: Label|/path)</label><textarea rows={4} value={draft.linksText || ''} onChange={(e) => setDraft({ ...draft, linksText: e.target.value })} className="w-full p-2.5 border rounded-lg font-mono" placeholder={'Shop All|/products\nJournal|/journal'} /></div>
                  </>
               )}
               {mode === 'seo' && (
                  <>
                     <div><label className="block text-xs font-medium mb-1">Old Source Path</label><input type="text" value={draft.sourcePath || ''} onChange={(e) => setDraft({ ...draft, sourcePath: e.target.value })} className="w-full px-3 py-2 border rounded-lg font-mono" placeholder="/old-collection" /></div>
                     <div><label className="block text-xs font-medium mb-1">Target Redirect Path</label><input type="text" value={draft.targetPath || ''} onChange={(e) => setDraft({ ...draft, targetPath: e.target.value })} className="w-full px-3 py-2 border rounded-lg font-mono" placeholder="/products" /></div>
                  </>
               )}
               {mode === 'domains' && (
                  <div><label className="block text-xs font-medium mb-1">Domain Hostname</label><input type="text" value={draft.domain || ''} onChange={(e) => setDraft({ ...draft, domain: e.target.value })} className="w-full px-3 py-2 border rounded-lg font-mono" placeholder="shop.latestsmartclothing.com" /></div>
               )}
            </div>
         </ShopifyModal>
      </div>
   );
}
