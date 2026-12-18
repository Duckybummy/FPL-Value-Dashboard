// Minimal stand-in for the Claude dashboard runtime, so the same page code runs as a static website.
// Provides: dash.data, dash.calc, dash.draw, dash.onData, dash.params/setParams/resetParams, dash.colors, dash.setLink.
(function () {
  const DATASETS = window.FP_DATASETS || {};
  const DEFAULTS = Object.assign({}, window.FP_PARAM_DEFAULTS || {});
  let params = Object.assign({}, DEFAULTS);
  const loaded = {};   // id -> rows
  const loading = {};  // id -> promise
  const failed = {};
  const calcs = {};
  const draws = [];    // {name, fn | {mount, update, unmount}}
  const listeners = [];
  let version = 0;
  const cache = {};    // id -> {v, result}
  let scheduled = false;
  let started = false;

  function load(id) {
    if (loaded[id] || loading[id] || failed[id]) return;
    loading[id] = fetch(DATASETS[id]).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then((j) => { loaded[id] = Array.isArray(j) ? j : (j.rows || []); })
      .catch(() => { failed[id] = true; })
      .finally(() => { delete loading[id]; version++; schedule(); });
  }

  function data(id) {
    if (calcs[id]) return calcData(id);
    if (!(id in DATASETS)) return {status: 'missing', data: []};
    if (failed[id]) return {status: 'error', data: []};
    if (!loaded[id]) { load(id); return {status: 'loading', data: []}; }
    return {status: 'ok', data: loaded[id]};
  }

  function calcData(id) {
    const c = calcs[id];
    const ins = c.inputs.map(data);
    if (ins.some((d) => d.status === 'error')) return {status: 'error', data: null};
    if (ins.some((d) => d.status !== 'ok')) return {status: 'loading', data: null};
    const key = version;
    if (cache[id] && cache[id].v === key) return cache[id].result;
    let result;
    try { result = {status: 'ok', data: c.fn(...ins.map((d) => d.data))}; }
    catch (e) { console.error('calc ' + id, e); result = {status: 'error', data: null, message: String(e)}; }
    cache[id] = {v: key, result};
    return result;
  }

  function runDraw(d) {
    document.querySelectorAll('[data-draw="' + d.name + '"]').forEach((el) => {
      try {
        if (typeof d.fn === 'function') { d.fn(el); return; }
        if (!el.__made) { el.replaceChildren(); el.__made = d.fn.mount ? d.fn.mount(el) : {}; }
        if (d.fn.update) d.fn.update(el, el.__made);
      } catch (e) { console.error('draw ' + d.name, e); }
    });
  }

  function renderAll() {
    scheduled = false;
    listeners.forEach((fn) => { try { fn(); } catch (e) { console.error(e); } });
    draws.forEach(runDraw);
    document.querySelectorAll('.dash-skeleton').forEach((el) => {
      const srcs = (el.dataset.source || '').split(' ').filter(Boolean);
      if (!srcs.length || srcs.every((s) => data(s).status !== 'loading')) el.classList.remove('dash-skeleton');
    });
  }

  function schedule() {
    if (!started || scheduled) return;
    scheduled = true;
    requestAnimationFrame(renderAll);
  }

  window.dash = {
    data,
    calc(id, spec) { calcs[id] = spec; },
    loader() {},
    draw(name, fn) {
      if (fn === undefined) { const d = draws.find((x) => x.name === name); if (d) runDraw(d); return; }
      draws.push({name, fn});
    },
    onData(fn) { listeners.push(fn); if (started) fn(); },
    params() { return params; },
    setParams(p) { params = Object.assign({}, params, p); for (const k of Object.keys(p)) if (p[k] === null) delete params[k]; version++; schedule(); },
    resetParams() { params = Object.assign({}, DEFAULTS); version++; schedule(); },
    refresh() {},
    setLink() {},
    colors: ['var(--c0)', 'var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)'],
  };

  window.addEventListener('DOMContentLoaded', () => { started = true; renderAll(); });
  let rw = window.innerWidth;
  window.addEventListener('resize', () => { if (Math.abs(window.innerWidth - rw) > 20) { rw = window.innerWidth; schedule(); } });
})();
