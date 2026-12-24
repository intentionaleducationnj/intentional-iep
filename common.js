// Shared sign-in helpers for The Intentional IEP. The course API checks identity and license on every request.
window.IEP = (function () {
  var API = 'https://buenxfjjdecauhespzqa.supabase.co/functions/v1/iep';
  var AUTH = 'iep-auth';
  function auth() { try { return JSON.parse(localStorage.getItem(AUTH)); } catch (e) { return null; } }
  function save(s) { localStorage.setItem(AUTH, JSON.stringify(s)); }
  function signOut() { localStorage.removeItem(AUTH); localStorage.removeItem('intentional-iep:v1'); location.reload(); }
  async function token() {
    var a = auth(); if (!a) return null;
    if (a.expires_at * 1000 > Date.now() + 60000) return a.access_token;
    var r = await fetch(API + '/api/public/refresh', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ refresh_token: a.refresh_token }) });
    if (!r.ok) { localStorage.removeItem(AUTH); return null; }
    var j = await r.json(); save(j.session); return j.session.access_token;
  }
  async function call(path, opts) {
    opts = opts || {};
    var t = await token(); if (!t) return { status: 401, data: { error: 'signed_out' } };
    var headers = { authorization: 'Bearer ' + t };
    if (opts.body) headers['content-type'] = 'application/json';
    var r = await fetch(API + path, { method: opts.method || 'GET', headers: headers, body: opts.body ? JSON.stringify(opts.body) : undefined });
    var data = opts.raw ? await r.text() : await r.json().catch(function () { return {}; });
    return { status: r.status, data: data };
  }
  async function signIn(email, key) {
    var r = await fetch(API + '/api/public/signin', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: email, key: key }) });
    var j = await r.json().catch(function () { return {}; });
    if (r.ok && j.session) { save(j.session); return { ok: true, role: j.role }; }
    return { ok: false, error: j.error || 'server_error' };
  }
  var ERR = {
    bad_email: 'Please check the email address.',
    bad_key: 'Please check your course key.',
    no_match: 'That email and key do not match. Use the email you purchased with, or the email your school enrolled.',
    access_revoked: 'This license is no longer active. Please write to info@intentionaleducation.us.',
    too_many_attempts: 'Too many tries. Please wait 15 minutes and try again.',
    not_configured: 'Sign-in with a Payhip key is not open yet. Please write to info@intentionaleducation.us.',
    server_error: 'Something went wrong. Please try again in a minute.'
  };
  return { API: API, auth: auth, signOut: signOut, call: call, signIn: signIn, token: token, ERR: ERR };
})();
