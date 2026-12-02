/* Dormly invite page: https://justdormly.com/i/?c=KQBTMR (code-less: https://justdormly.com/i/).

   No network requests, no cookies, no storage, and the page never says whose code it is or whether
   it exists. The code is shown only after the same checks the app makes: SHAPE and DENY must match
   Shared/ReferralCode.swift and the SQL in supabase/migrations/2026-11-26_referrals.sql (the
   referral_codes_code_shape check and the deny list in ensure_referral_code). Change all three
   together. The device class (ios, android, other) only picks which notes show; it is never stored
   or sent anywhere.

   Three pure functions, exported for Node (the checks in docs/WEBSITE-DEPLOY.md), and the two
   buttons. Get Dormly copies the bare invite link inside the tap, because Safari allows clipboard
   writes only during a user gesture, and then lets the tap itself open the App Store. */
(function () {
  'use strict';

  var SHAPE = /^[BCDFGHJKMNPQRSTV]{6}$/;
  var DENY = /(FCK|FKN|FGT|SHT|DCK|CCK|CNT|KKK|NGR|NGG|BTCH|RTRD|PSS|TTS)/;
  var MAX_LENGTH = 64;   /* the server's input cap: anything longer is never a code */

  /* The code in a query string such as "?c=kqbtmr", upper-cased, or null. */
  function inviteCode(search) {
    var raw = '';
    try {
      raw = new URLSearchParams(search || '').get('c') || '';
    } catch (e) {
      return null;
    }
    if (raw.length > MAX_LENGTH) return null;
    var code = raw.trim().toUpperCase();
    return SHAPE.test(code) && !DENY.test(code) ? code : null;
  }

  /* Layout only; never stored or sent anywhere. */
  function platform(ua) {
    if (/iPhone|iPod/.test(ua || '')) return 'ios';
    if (/Android/.test(ua || '')) return 'android';
    return 'other';
  }

  /* The one invite link, the same as InviteLink.url(code:) in the app. */
  function inviteLink(code) {
    return 'https://justdormly.com/i/?c=' + code;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { inviteCode: inviteCode, platform: platform, inviteLink: inviteLink };
  }
  if (typeof document === 'undefined') return;

  var html = document.documentElement;
  html.classList.add(platform(navigator.userAgent));
  var code = inviteCode(location.search);
  if (!code) return;   /* the generic page: no code block, and Get Dormly stays a plain App Store link */
  var link = inviteLink(code);
  html.classList.add('has-code');
  var el = document.getElementById('code');
  el.textContent = code;
  el.setAttribute('aria-label', 'Invite code ' + code.split('').join(' '));

  /* Runs inside the tap. The textarea is read-only (no keyboard) and fixed off screen (no scroll
     jump when it takes focus); its 16px font keeps Safari from zooming. */
  function copySync() {
    var ta = document.createElement('textarea');
    ta.value = link;
    ta.setAttribute('readonly', '');
    ta.className = 'offscreen';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, link.length);
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  /* "Invite copied." appears only after a copy that worked. */
  function done() {
    document.getElementById('status').textContent = 'Invite copied.';
  }

  /* Get Dormly: copy first, then let the tap open the App Store (no preventDefault). */
  document.getElementById('get').addEventListener('click', function () {
    if (copySync()) {
      done();
      return;
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(link).then(done, function () {});
    }
  });

  document.getElementById('copy').addEventListener('click', function () {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(link).then(done, function () {
        if (copySync()) done();
      });
    } else if (copySync()) {
      done();
    }
  });

  /* Never rewrite or strip the query string: the App Clip's invocation URL is this page's URL. */
})();
