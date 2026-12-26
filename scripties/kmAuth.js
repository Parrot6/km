// KM Cloud — Google Sign-In (plain-JS port of shared/game-data/src/api/auth.ts).
// Same site OAuth client, same session endpoints, same storage key as the
// arcade / TD / Recipe Hero, so one sign-in on this origin covers every app.
(function () {
    var SESSION_KEY = 'recipeHeroSession';
    var GOOGLE_TOKEN_KEY = 'googleToken';
    var PROFILE_KEY = 'kmAuthProfile';
    var GOOGLE_CLIENT_ID = '762291863187-eh963rkpa1h7k12nmj3treua8q8u9sb0.apps.googleusercontent.com';
    var AUTH_BASE = 'https://parrot6.com/RecipeHero';

    // Redirect-mode Google sign-in on iPhone/iPad (every iOS browser is
    // Safari underneath), where popup mode's window.opener handoff can
    // strand after Google login and hang sign-in. Redirect mode posts the
    // credential to googleRedirect, which returns to this app
    // (?signin=ok) with the shared session cookie set; the button state
    // names the app (km vs kmtest by path) for that return.
    // localStorage parrot6.gsiRedirect = '1'/'0' forces either mode.
    function gsiUseRedirect() {
        try {
            var force = localStorage.getItem('parrot6.gsiRedirect');
            if (force === '1') return true;
            if (force === '0') return false;
        } catch (e) { /* private mode */ }
        return /iPad|iPhone|iPod/.test(navigator.userAgent)
            || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    }

    function gsiButtonState() {
        return window.location.pathname.indexOf('/kmtest') === 0 ? 'app:kmtest' : 'app:km';
    }

    // Consume a redirect sign-in return (?signin=ok|failed) once. Failure
    // is stashed so the account panel can say so instead of hanging.
    var SIGN_IN_FAILED_KEY = 'parrot6.signinFailed';
    function consumeSignInReturn() {
        try {
            var url = new URL(window.location.href);
            var flag = url.searchParams.get('signin');
            if (flag !== 'ok' && flag !== 'failed') return null;
            url.searchParams.delete('signin');
            window.history.replaceState(null, '', url.pathname + url.search + url.hash);
            if (flag === 'failed') sessionStorage.setItem(SIGN_IN_FAILED_KEY, '1');
            return flag;
        } catch (e) {
            return null;
        }
    }

    var listeners = [];
    var gsiLoadPromise = null;
    var profile = null;
    try {
        var cached = localStorage.getItem(PROFILE_KEY);
        if (cached) profile = JSON.parse(cached);
    } catch (e) { /* ignore */ }

    function getToken() {
        try {
            var token = localStorage.getItem(SESSION_KEY);
            return token && token.length > 0 ? token : null;
        } catch (e) {
            return null;
        }
    }

    function storeProfile(p) {
        profile = p;
        try {
            if (p) localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
            else localStorage.removeItem(PROFILE_KEY);
        } catch (e) { /* ignore */ }
    }

    function fireChange() {
        listeners.slice().forEach(function (fn) {
            try { fn(); } catch (e) { console.error(e); }
        });
    }

    function onChange(fn) {
        listeners.push(fn);
        return function () {
            var i = listeners.indexOf(fn);
            if (i >= 0) listeners.splice(i, 1);
        };
    }

    function isSignedIn() {
        return getToken() != null;
    }

    function getProfile() {
        return profile;
    }

    function getEmail() {
        return profile && profile.email ? profile.email : null;
    }

    function clearSession() {
        try {
            localStorage.removeItem(SESSION_KEY);
            localStorage.removeItem(GOOGLE_TOKEN_KEY);
        } catch (e) { /* ignore */ }
        storeProfile(null);
    }

    // Sign-out clears the shared session + sync display state only.
    // It NEVER touches local app data (roster, settings, any km data keys).
    function signOut() {
        clearSession();
        fireChange();
    }

    // Tri-state verify. The server's answers are exact: a good token gets
    // HTTP 200 {"valid":true,email,...}; a rejected token gets HTTP 401
    // {"valid":false}. EVERYTHING else — the host bot-check answering with
    // an HTML splash page, a network failure, a 5xx — is NOT an answer
    // about the token, so it resolves 'unknown' and callers must keep the
    // stored session. (The pre-fix version collapsed all three into null
    // and refreshProfile cleared the session on any null, so one splashed
    // verify on app load signed the user out of a year-long session.)
    function verifySession(sessionToken) {
        return fetch(AUTH_BASE + '/verifySession', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ session_token: sessionToken })
        }).then(function (res) {
            return res.text().then(function (text) {
                var trimmed = (text || '').trim();
                var data = null;
                if (trimmed && trimmed.charAt(0) !== '<') {
                    try { data = JSON.parse(trimmed); } catch (e) { data = null; }
                }
                if (data && data.valid === true && data.email) {
                    // Redirect sign-in arrives cookie-only; verifySession
                    // hands the token back so it can be stored exactly as
                    // the popup flow's createSession response lets us.
                    if (data.session_token) {
                        try { localStorage.setItem(SESSION_KEY, data.session_token); } catch (e) { /* ignore */ }
                    }
                    return { outcome: 'valid', profile: { email: data.email, name: data.name || data.email } };
                }
                if (data && data.valid === false) {
                    return { outcome: 'invalid' };
                }
                return { outcome: 'unknown' };
            });
        }).catch(function () {
            return { outcome: 'unknown' };
        });
    }

    function exchangeIdToken(idToken, displayName) {
        return fetch(AUTH_BASE + '/createSession', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ id_token: idToken, name: displayName || '' })
        }).then(function (res) {
            if (!res.ok) throw new Error('Failed to create session');
            return res.json();
        }).then(function (data) {
            if (!data || !data.session_token) throw new Error('Session not issued');
            try {
                localStorage.setItem(SESSION_KEY, data.session_token);
                localStorage.removeItem(GOOGLE_TOKEN_KEY);
            } catch (e) { /* ignore */ }
            // createSession already returns the verified email/name, so the
            // caller can build the profile even if a follow-up verify is
            // transiently unavailable.
            return { token: data.session_token, email: data.email || null, name: data.name || data.email || null };
        });
    }

    var refreshRetryTimer = null;

    // Silent re-validation on app load. The stored session token is good
    // for a year server-side; the ONLY outcome that clears it is the
    // server definitively rejecting it ('invalid'). A transient verify
    // failure ('unknown' — bot-check splash, offline, 5xx) keeps the
    // token and the cached profile untouched, and schedules one delayed
    // re-check so the profile still refreshes once the network behaves.
    function refreshProfile() {
        consumeSignInReturn();
        var token = getToken();
        if (!token) {
            // No local token: the shared session cookie may hold one
            // (redirect sign-in, or signed in from a sibling app).
            // verifySession('') falls back to the cookie server-side; a
            // definitive 'invalid' (no cookie session) just stays signed
            // out, and 'unknown' must not clear anything either.
            return verifySession('').then(function (result) {
                if (result.outcome === 'valid') {
                    storeProfile(result.profile);
                    fireChange();
                    return result.profile;
                }
                storeProfile(null);
                return null;
            });
        }
        return verifySession(token).then(function (result) {
            if (result.outcome === 'valid') {
                storeProfile(result.profile);
                fireChange();
                return result.profile;
            }
            if (result.outcome === 'invalid') {
                clearSession();
                fireChange();
                return null;
            }
            // unknown: stay signed in on the stored token; retry once.
            if (!refreshRetryTimer) {
                refreshRetryTimer = setTimeout(function () {
                    refreshRetryTimer = null;
                    if (getToken()) refreshProfile();
                }, 15000);
            }
            return profile;
        });
    }

    function loadGoogleIdentityScript() {
        if (gsiLoadPromise) return gsiLoadPromise;
        gsiLoadPromise = new Promise(function (resolve, reject) {
            if (window.google && window.google.accounts && window.google.accounts.id) {
                resolve();
                return;
            }
            var existing = document.querySelector('script[src*="accounts.google.com/gsi/client"]');
            if (existing) {
                existing.addEventListener('load', function () { resolve(); });
                existing.addEventListener('error', function () { reject(new Error('GIS load failed')); });
                return;
            }
            var script = document.createElement('script');
            script.src = 'https://accounts.google.com/gsi/client';
            script.async = true;
            script.defer = true;
            script.onload = function () { resolve(); };
            script.onerror = function () { reject(new Error('GIS load failed')); };
            document.head.appendChild(script);
        });
        return gsiLoadPromise;
    }

    // Fixed button width: the host element is sized to match and centered
    // with auto margins (see app.css), so alignment never depends on GIS
    // measuring a possibly-hidden container.
    var BUTTON_WIDTH = 300;
    var gsiInitialized = false;
    var pendingCallbacks = null;

    function mountButton(host, onSignedIn, onError) {
        return loadGoogleIdentityScript().then(function () {
            if (!window.google || !window.google.accounts || !window.google.accounts.id) {
                onError('Google Sign-In unavailable');
                return;
            }
            host.innerHTML = '';
            pendingCallbacks = { onSignedIn: onSignedIn, onError: onError };
            if (!gsiInitialized) {
                gsiInitialized = true;
                var init = {
                    client_id: GOOGLE_CLIENT_ID,
                    itp_support: true,
                    callback: function (response) {
                        var cb = pendingCallbacks || {};
                        exchangeIdToken(response.credential).then(function (session) {
                            return verifySession(session.token).then(function (result) {
                                if (result.outcome === 'valid') return result.profile;
                                if (result.outcome === 'invalid') return null;
                                // Verify transiently unavailable: the token
                                // was just issued and createSession already
                                // returned the verified identity — trust it.
                                return session.email ? { email: session.email, name: session.name || session.email } : null;
                            });
                        }).then(function (p) {
                            if (!p) {
                                if (cb.onError) cb.onError('Could not verify session');
                                return;
                            }
                            storeProfile(p);
                            fireChange();
                            if (cb.onSignedIn) cb.onSignedIn(p);
                        }).catch(function () {
                            if (cb.onError) cb.onError('Sign-in failed');
                        });
                    }
                };
                if (gsiUseRedirect()) {
                    init.ux_mode = 'redirect';
                    init.login_uri = AUTH_BASE + '/googleRedirect';
                } else {
                    init.ux_mode = 'popup';
                }
                window.google.accounts.id.initialize(init);
            }
            window.google.accounts.id.renderButton(host, { theme: 'outline', size: 'large', width: BUTTON_WIDTH, state: gsiButtonState() });
        }).catch(function () {
            onError('Google Sign-In unavailable');
        });
    }

    window.kmAuth = {
        getToken: getToken,
        getEmail: getEmail,
        getProfile: getProfile,
        isSignedIn: isSignedIn,
        signOut: signOut,
        onChange: onChange,
        mountButton: mountButton,
        refreshProfile: refreshProfile
    };
})();
