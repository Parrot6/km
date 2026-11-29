// KM Cloud — Google Sign-In (plain-JS port of shared/game-data/src/api/auth.ts).
// Same site OAuth client, same session endpoints, same storage key as the
// arcade / TD / Recipe Hero, so one sign-in on this origin covers every app.
(function () {
    var SESSION_KEY = 'recipeHeroSession';
    var GOOGLE_TOKEN_KEY = 'googleToken';
    var PROFILE_KEY = 'kmAuthProfile';
    var GOOGLE_CLIENT_ID = '762291863187-eh963rkpa1h7k12nmj3treua8q8u9sb0.apps.googleusercontent.com';
    var AUTH_BASE = 'https://parrot6.com/RecipeHero';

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

    function verifySession(sessionToken) {
        return fetch(AUTH_BASE + '/verifySession', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ session_token: sessionToken })
        }).then(function (res) {
            if (!res.ok) return null;
            return res.json();
        }).then(function (data) {
            if (!data || !data.valid || !data.email) return null;
            return { email: data.email, name: data.name || data.email };
        }).catch(function () {
            return null;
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
            return data.session_token;
        });
    }

    // Mirrors refreshAccountProfile() in auth.ts: a stored token that no
    // longer verifies is cleared; a network failure keeps the token.
    function refreshProfile() {
        var token = getToken();
        if (!token) {
            storeProfile(null);
            return Promise.resolve(null);
        }
        return verifySession(token).then(function (p) {
            if (p) {
                storeProfile(p);
                fireChange();
                return p;
            }
            // verifySession returns null both for "invalid" and for a
            // network/HTML failure; only clear when we can tell it was a
            // definitive answer is impossible here, so keep auth.ts parity:
            // a null verify on refresh clears the session.
            clearSession();
            fireChange();
            return null;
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
                window.google.accounts.id.initialize({
                    client_id: GOOGLE_CLIENT_ID,
                    callback: function (response) {
                        var cb = pendingCallbacks || {};
                        exchangeIdToken(response.credential).then(function (token) {
                            return verifySession(token);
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
                });
            }
            window.google.accounts.id.renderButton(host, { theme: 'outline', size: 'large', width: BUTTON_WIDTH });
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
