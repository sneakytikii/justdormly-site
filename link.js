/* Dormly link helpers for https://justdormly.com.

   404.html loads this file (with data-forward) to send the short forms of shared links on to
   the real pages:
     /l/<listing id>  ->  /l/?id=<listing id>   the listing page
     /i/<CODE>        ->  /i/?c=<CODE>          the invite page
   GitHub Pages has no file at a short path, so it answers with 404.html there. The query forms
   are the canonical links because the static site answers them with HTTP 200.

   Three pure functions plus that one forward. No network requests, no cookies, no storage, and
   nothing is written into the page. The listing page never shows listing data, so a listing id
   is only checked for its shape here.

   Keep the shapes in step with the app:
     listing id: a UUID, returned in lower case;
     invite code: six letters from BCDFGHJKMNPQRSTV, returned in upper case (the alphabet in
     ReferralCode.swift, the referral SQL and web/invite.js). */
(function (root) {
  'use strict';

  var LISTING_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
  var INVITE_CODE = /^[BCDFGHJKMNPQRSTV]{6}$/;
  var MAX_LENGTH = 64;   /* longer input is refused before any other check */

  /* One query parameter from a search string such as "?id=...", or '' if missing or unreadable. */
  function queryValue(search, name) {
    if (typeof search !== 'string' || search === '') return '';
    try {
      return new URLSearchParams(search).get(name) || '';
    } catch (e) {
      return '';
    }
  }

  /* The single path segment after "/<prefix>/": "/l/abc" and "/l/abc/" both give "abc".
     Anything else, including a deeper path, gives ''. The segment is not decoded, so a
     percent-encoded character can never pass the shape checks below. */
  function pathValue(pathname, prefix) {
    if (typeof pathname !== 'string') return '';
    var head = '/' + prefix + '/';
    if (pathname.indexOf(head) !== 0) return '';
    var rest = pathname.slice(head.length);
    if (rest.charAt(rest.length - 1) === '/') rest = rest.slice(0, -1);
    return rest.indexOf('/') === -1 ? rest : '';
  }

  function trimmed(raw) {
    if (typeof raw !== 'string' || raw.length > MAX_LENGTH) return '';
    return raw.trim();
  }

  /* The listing id from ?id= (preferred) or from /l/<id>, in lower case, or null. */
  function listingId(search, pathname) {
    var id = trimmed(queryValue(search, 'id') || pathValue(pathname, 'l')).toLowerCase();
    return LISTING_ID.test(id) ? id : null;
  }

  /* The invite code from ?c= (preferred) or from /i/<CODE>, in upper case, or null. */
  function inviteCode(search, pathname) {
    var code = trimmed(queryValue(search, 'c') || pathValue(pathname, 'i')).toUpperCase();
    return INVITE_CODE.test(code) ? code : null;
  }

  /* Where a short path should go ('/l/?id=<id>' or '/i/?c=<CODE>'), or null for any other
     path. The targets themselves give null, so a forward can never loop. */
  function forwardTarget(pathname) {
    var id = listingId('', pathname);
    if (id) return '/l/?id=' + id;
    var code = inviteCode('', pathname);
    if (code) return '/i/?c=' + code;
    return null;
  }

  var api = { listingId: listingId, inviteCode: inviteCode, forwardTarget: forwardTarget };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;   /* Node, for the checks in docs/WEBSITE-DEPLOY.md */
    return;
  }
  root.DormlyLink = api;

  /* The forward runs only on a page that asks for it with <script src="/link.js" data-forward>. */
  var script = typeof document !== 'undefined' ? document.currentScript : null;
  if (!script || !script.hasAttribute('data-forward')) return;
  var target = forwardTarget(root.location.pathname);
  if (target) root.location.replace(target);
})(typeof self !== 'undefined' ? self : this);
