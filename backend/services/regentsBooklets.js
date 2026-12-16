const maxBytes = 2 * 1024 * 1024;
const maxAge = 60 * 60 * 1000;
const booklets = new Map();

async function download(url) {
  const response = await fetch(url, {
    redirect: 'error',
    signal: AbortSignal.timeout(10000),
    headers: { accept: 'application/pdf' },
  });
  const type = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (!response.ok || type !== 'application/pdf' || Number(response.headers.get('content-length')) > maxBytes) {
    await response.body?.cancel();
    throw new Error('Unexpected NYSED booklet response.');
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.byteLength;
    if (size > maxBytes) throw new Error('NYSED booklet exceeded the size limit.');
    chunks.push(chunk);
  }
  const pdf = Buffer.concat(chunks, size);
  if (pdf.toString('ascii', 0, 5) !== '%PDF-') throw new Error('Invalid NYSED booklet.');
  return pdf;
}

// The caller resolves every URL from the three official exam records.
function load(url) {
  const cached = booklets.get(url);
  if (cached && cached.expires > Date.now()) return cached.pdf;
  const pdf = download(url).catch((error) => {
    booklets.delete(url);
    throw error;
  });
  booklets.set(url, { pdf, expires: Date.now() + maxAge });
  return pdf;
}

module.exports = { load };
