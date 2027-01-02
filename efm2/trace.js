/* EFM2 · how far, in the title of the home page, of each module and of each part: one bar. html(id, share) gives it. */
window.EFM2TRACE = { html: (id, p) => `<span class="trc" aria-hidden="true"><i style="width:${Math.min(100, Math.max(0, 100 * p)).toFixed(1)}%"></i></span>` };
