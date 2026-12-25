// Browser preview of the 3D campus
import { createElement, forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import html from '../assets/campus3d.js';
export default forwardRef(function Campus3D({ onMessage, style }, ref) {
  const el = useRef(null), ready = useRef(false), queue = useRef([]), cb = useRef(onMessage); cb.current = onMessage;
  const run = m => el.current?.contentWindow.postMessage(JSON.stringify(m), '*');
  useImperativeHandle(ref, () => ({ send: m => ready.current ? run(m) : queue.current.push(m) }), []);
  useEffect(() => { const f = e => { if (e.source !== el.current?.contentWindow) return; let m; try { m = JSON.parse(e.data); } catch { return; } if (m.type === 'ready') { ready.current = true; queue.current.splice(0).forEach(run); } cb.current?.(m); }; addEventListener('message', f); return () => removeEventListener('message', f); }, []);
  return createElement('iframe', { ref: el, srcDoc: html, title: 'Campus map', style: { border: 0, width: '100%', height: '100%', flex: 1, ...style } });
});
