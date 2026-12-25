/* Pregunta algo al juego abierto en el emulador, por el puerto de depuración del WebView. Uso: node mira.js "expresión"
   Antes: adb forward tcp:9222 localabstract:webview_devtools_remote_<pid> */
(async () => {
  const [pag] = (await (await fetch('http://127.0.0.1:9222/json')).json()).filter((p) => p.type === 'page');
  const w = new WebSocket(pag.webSocketDebuggerUrl); setTimeout(() => { console.log('sin respuesta'); process.exit(1); }, 60000);
  w.onopen = () => w.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: process.argv[2], returnByValue: true, awaitPromise: true } }));
  w.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id !== 1) return; const r = d.result; console.log(r.exceptionDetails ? 'ERROR ' + JSON.stringify(r.exceptionDetails) : typeof r.result.value === 'object' ? JSON.stringify(r.result.value) : r.result.value); process.exit(r.exceptionDetails ? 1 : 0); };
  w.onerror = (e) => { console.log('ERROR', e.message); process.exit(1); };
})().catch((e) => { console.log('ERROR', e.message); process.exit(1); });
