const decoder = new TextDecoder();
const encoder = new TextEncoder();
const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const parse = s => JSON.parse(decoder.decode(bytes(s)));
export async function googleSubject(token, audience) {
  if (!audience || typeof token !== 'string' || token.length > 8192) throw Error('credential');
  const [header, payload, sig, extra] = token.split('.');
  if (extra !== undefined) throw Error('credential');
  const {alg, kid} = parse(header);
  const claims = parse(payload);
  if (alg !== 'RS256' || claims.aud !== audience || !['accounts.google.com','https://accounts.google.com'].includes(claims.iss)
      || !Number.isFinite(claims.exp) || claims.exp <= Date.now()/1000 || !claims.sub || typeof claims.sub !== 'string') throw Error('credential');
  const response = await fetch('https://www.googleapis.com/oauth2/v3/certs', {cf:{cacheTtl:300,cacheEverything:true}});
  if (!response.ok) throw Error('certs');
  const jwk = (await response.json()).keys.find(k => k.kid === kid && k.kty === 'RSA');
  if (!jwk) throw Error('credential');
  const key = await crypto.subtle.importKey('jwk', jwk, {name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  if (!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,bytes(sig),encoder.encode(header+'.'+payload))) throw Error('credential');
  return claims.sub;
}
export async function digest(s) {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(s)));
  return Array.from(bytes,b => b.toString(16).padStart(2,'0')).join('');
}
