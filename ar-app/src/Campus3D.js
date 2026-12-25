// The 3D campus inside the app. ref.send({type, ...}) talks to it; messages are listed in campus3d/core.js.
// A web view that the phone has shut down cannot be used again, so it reports { type: 'lost' } and the app mounts a new one.
import { forwardRef, useImperativeHandle, useRef } from 'react';
import { WebView } from 'react-native-webview';
import html from '../assets/campus3d.js';
export default forwardRef(function Campus3D({ onMessage, style }, ref) {
  const gone = () => { ready.current = false; onMessage?.({ type: 'lost' }); }, web = useRef(null), ready = useRef(false), queue = useRef([]);
  const run = m => web.current?.injectJavaScript(`window.campus&&window.campus.api(${JSON.stringify(m)});true;`);
  useImperativeHandle(ref, () => ({ send: m => ready.current ? run(m) : queue.current.push(m) }), []);
  return <WebView ref={web} source={{ html }} originWhitelist={['*']} style={[{ flex: 1, backgroundColor: '#dfeaf1' }, style]} scrollEnabled={false} bounces={false} overScrollMode="never" setSupportMultipleWindows={false} androidLayerType="hardware" onContentProcessDidTerminate={gone} onRenderProcessGone={gone} onError={gone}
    onMessage={e => { let m; try { m = JSON.parse(e.nativeEvent.data); } catch { return; } if (m.type === 'ready') { ready.current = true; queue.current.splice(0).forEach(run); } onMessage?.(m); }} />;
});
