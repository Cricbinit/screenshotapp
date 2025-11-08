
import React, { useState, useRef } from 'react';
import Tesseract from 'tesseract.js';
import Vibrant from 'node-vibrant';

const SERVER =  'http://localhost:4000';

export default function App() {
  const [url, setUrl] = useState('https://example.com');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [imgUrl, setImgUrl] = useState(null);
  const [ocrText, setOcrText] = useState('');
  const [colors, setColors] = useState([]);
  const imageRef = useRef(null);

  function validateUrl(value) {
    try { const u = new URL(value); return u.protocol === 'http:' || u.protocol === 'https:'; }
    catch { return false; }
  }

  async function capture() {
    setError('');
    setOcrText('');
    setColors([]);

    if (!validateUrl(url)) { setError('Please enter a valid http:// or https:// URL'); return; }

    setLoading(true);
    try {
      const resp = await fetch(`${SERVER}/screenshot`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });

      if (!resp.ok) {
        const j = await resp.json().catch(() => null);
        throw new Error((j && j.error) || `Server error: ${resp.status}`);
      }

      const blob = await resp.blob();
      const objectUrl = URL.createObjectURL(blob);
      setImgUrl(objectUrl);
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function download() {
    if (!imgUrl) return;
    const a = document.createElement('a');
    a.href = imgUrl;
    a.download = 'screenshot.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  async function analyze() {
    if (!imgUrl) { setError('Capture an image first'); return; }
    setLoading(true);
    setError('');
    setOcrText('');
    setColors([]);

    try {
      // OCR using Tesseract.js
      const { data: { text } } = await Tesseract.recognize(imgUrl, 'eng', { logger: m => console.log(m) });
      setOcrText(text);

      // Get dominant colors using node-vibrant
      const palette = await Vibrant.from(imgUrl).getPalette();
      const swatches = Object.values(palette).filter(Boolean).map(s => s.getHex());
      setColors(swatches.slice(0, 6));
    } catch (err) {
      console.error(err);
      setError('Analysis failed: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: 980, margin: '24px auto', fontFamily: 'Inter, Arial', padding: 16 }}>
      <h1>Screenshot Tool</h1>

      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
        <input
          value={url}
          onChange={e => setUrl(e.target.value)}
          style={{ flex: 1, padding: '10px 12px', borderRadius: 8, border: '1px solid #ddd' }}
          placeholder="https://example.com"
        />
        <button onClick={capture} disabled={loading} style={{ padding: '10px 16px', borderRadius: 8 }}>Capture</button>
        <button onClick={download} disabled={!imgUrl} style={{ padding: '10px 12px', borderRadius: 8 }}>Download</button>
        <button onClick={analyze} disabled={!imgUrl || loading} style={{ padding: '10px 12px', borderRadius: 8 }}>Analyze</button>
      </div>

      {loading && <div style={{ margin: 12 }}>Loading... 🔄</div>}
      {error && <div style={{ color: 'crimson', margin: 8 }}>{error}</div>}

      {imgUrl && (
        <div style={{ marginTop: 12 }}>
          <img ref={imageRef} src={imgUrl} alt="screenshot" style={{ width: '100%', borderRadius: 8, boxShadow: '0 8px 20px rgba(0,0,0,0.08)' }} />
        </div>
      )}

      {ocrText && (
        <div style={{ marginTop: 12 }}>
          <h3>Extracted Text (OCR)</h3>
          <textarea value={ocrText} readOnly rows={8} style={{ width: '100%', padding: 8 }} />
        </div>
      )}

      {colors.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <h3>Dominant Colors</h3>
          <div style={{ display: 'flex', gap: 8 }}>
            {colors.map((c, i) => (
              <div key={i} title={c} style={{ width: 48, height: 48, background: c, borderRadius: 6, boxShadow: '0 2px 6px rgba(0,0,0,0.12)' }} />
            ))}
          </div>
        </div>
      )}

      <footer style={{ marginTop: 28, color: '#666' }}>
        Server: {SERVER} — Puppeteer on the server captures full page. OCR/colors are local (browser).
      </footer>
    </div>
  );
}
