import express from 'express';
import sharp from 'sharp';

const app = express();
const PORT = process.env.PORT || 3000;

const SIZE = 512;

const ALLOWED_HOSTS = [
  'static.wikia.nocookie.net',
  'wikia.nocookie.net',
  'cdn.discordapp.com',
  'cdn.lura.blue',
  'mobynotifier.com',
];

function isAllowedUrl(url) {
  try {
    const u = new URL(url);

    return ALLOWED_HOSTS.some(
      (h) => u.hostname === h || u.hostname.endsWith('.' + h)
    );
  } catch {
    return false;
  }
}

async function handleImageProxy(req, res) {
  const url = req.query.url;

  if (!url || typeof url !== 'string') {
    return res.status(400).send('Missing url query');
  }

  if (!isAllowedUrl(url)) {
    return res.status(403).send('URL not allowed');
  }

  try {
    const resp = await fetch(url, {
      headers: {
        'User-Agent': 'MeowlNotifier (image stuff)',
      },
      redirect: 'follow',
    });

    if (!resp.ok) {
      return res.status(resp.status).send('Upstream fetch failed');
    }

    const buf = Buffer.from(await resp.arrayBuffer());

    const out = await sharp(buf)
      .resize(SIZE, SIZE, {
        fit: 'contain',
        background: {
          r: 0,
          g: 0,
          b: 0,
          alpha: 0,
        },
      })
      .png()
      .toBuffer();

    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=86400');

    res.send(out);
  } catch (e) {
    console.error('Image proxy error:', e?.message || e);

    res.status(500).send('Image processing failed');
  }
}

/*
  ACTUAL ROUTE URL
  Example:
  http://localhost:3000/image-proxy?url=https://cdn.discordapp.com/file.png
*/
app.get('/image-proxy', handleImageProxy);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(
    `Example URL: http://localhost:${PORT}/image-proxy?url=https://cdn.discordapp.com/file.png`
  );
});
