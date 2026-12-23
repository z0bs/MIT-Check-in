// Add-to-home-screen guide and live class alerts
(function(){
  var URL_ = 'https://ivltasbqyyndkvbnrrlf.supabase.co', KEY = 'sb_publishable_46104Fi6Usuy1zlaIJAEsg_tP_4w3gj';
  var ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua), phone = ios || /Android/.test(ua);
  var installed = matchMedia('(display-mode: standalone)').matches || !!navigator.standalone;
  var canPush = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  var home = !document.getElementById('nav');
  function get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function put(k){ try{ localStorage.setItem(k, '1'); }catch(e){} }
  function session(){ return get('studyspace-session') || ''; }
  var btnCss = 'border:0;border-radius:8px;padding:10px 16px;margin:6px 10px 0 0;font:inherit;cursor:pointer;';
  function button(parent, text, fn, style){
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.style.cssText = btnCss + (style || 'background:#c9a15b;color:#1c1713');
    b.onclick = fn;
    parent.appendChild(b);
    return b;
  }
  function linkBtn(parent, text, fn){
    var a = document.createElement('button');
    a.type = 'button';
    a.textContent = text;
    a.style.cssText = 'border:0;background:none;padding:0;margin-left:10px;font:inherit;font-size:14px;color:inherit;cursor:pointer;text-decoration:underline;text-decoration-color:#c9a15b;text-decoration-thickness:2px;text-underline-offset:4px;opacity:.9';
    a.onclick = fn;
    parent.appendChild(a);
    return a;
  }
  function card(html){
    var box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));max-width:420px;margin:auto;z-index:300;background:#1c1713;color:#f6ecd5;border-radius:10px;padding:18px;font-size:15px;line-height:1.55';
    box.innerHTML = html;
    document.body.appendChild(box);
    return box;
  }

  function urlBase64ToUint8Array(base64String){
    var padding = '='.repeat((4 - base64String.length % 4) % 4);
    var base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    var raw = atob(base64);
    var out = new Uint8Array(raw.length);
    for(var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  async function ensureSW(){
    if(!('serviceWorker' in navigator)) throw new Error('This browser has no service worker support.');
    var reg = await navigator.serviceWorker.getRegistration();
    if(!reg) reg = await navigator.serviceWorker.register('sw.js', { scope: './' });
    await navigator.serviceWorker.ready;
    // Wait briefly if SW is still installing
    if(reg.installing){
      await new Promise(function(resolve){
        reg.installing.addEventListener('statechange', function(){
          if(this.state === 'activated' || this.state === 'redundant') resolve();
        });
        setTimeout(resolve, 3000);
      });
    }
    return navigator.serviceWorker.ready;
  }

  async function subscription(){
    var reg = await ensureSW();
    return reg.pushManager.getSubscription();
  }

  async function save(sub){
    var tok = session();
    if(!tok) throw new Error('Sign in to StudySpace first, then turn on notifications.');
    var r = await fetch(URL_ + '/rest/v1/rpc/save_push', {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ attempt: tok, sub: sub.toJSON() })
    });
    var d = null;
    try{ d = await r.json(); }catch(e){}
    if(!r.ok || d !== true){
      if(r.status === 401 || r.status === 403)
        throw new Error('Your session expired. Sign out, sign in again, then retry.');
      throw new Error('Could not save your notification setup. Sign out, sign in again and retry.');
    }
  }

  async function turnOn(){
    // iOS only allows web push from a home-screen app
    if(ios && !installed)
      throw new Error('On iPhone, open StudySpace from the home-screen icon (not Safari), then try again.');

    if(!canPush)
      throw new Error(ios
        ? 'Push is not available here. Open the app from the home screen on iOS 16.4 or later.'
        : 'This browser cannot show notifications.');

    var perm = Notification.permission;
    if(perm === 'denied')
      throw new Error('Notifications are blocked. Allow them for this app in your phone settings, then reload.');
    if(perm !== 'granted'){
      perm = await Notification.requestPermission();
      if(perm !== 'granted')
        throw new Error('Permission was not granted. Tap Allow when asked, or enable notifications in Settings.');
    }

    var reg = await ensureSW();
    if(!reg.pushManager)
      throw new Error('Push is not available in this browser mode. Open from the home-screen icon.');

    var res = await fetch(URL_ + '/functions/v1/class-alerts');
    if(!res.ok) throw new Error('Could not reach the alert service. Check your connection.');
    var data = await res.json();
    var key = data && data.publicKey;
    if(!key) throw new Error('Alert service returned no key. Try again later.');

    var sub = await reg.pushManager.getSubscription();
    if(!sub){
      try{
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(key)
        });
      }catch(e){
        var msg = (e && e.message) || '';
        if(/permission|denied|not allowed/i.test(msg))
          throw new Error('Notifications are blocked. Allow them in your phone settings.');
        if(/push service|abort|network/i.test(msg))
          throw new Error('Could not reach the push service. Check your connection and try again.');
        throw new Error('Could not subscribe: ' + (msg || 'unknown error') + '. Try closing the app fully and opening it again from the home screen.');
      }
    }
    await save(sub);
    return sub;
  }

  // Alerts panel — only on Today
  window.alertsBox = async function(view, name){
    if(name !== 'today') return;
    var existing = view.querySelector('.alerts-box');
    if(existing) existing.remove();

    var box = document.createElement('div');
    box.className = 'alerts-box';
    box.style.cssText = 'margin:0 var(--gx,24px) 28px;font-size:15px;line-height:1.5;color:var(--ink,#1c1713)';
    var head = view.firstElementChild;
    if(head) head.insertAdjacentElement('afterend', box);
    else view.prepend(box);

    function say(text){ box.textContent = ''; box.appendChild(document.createTextNode(text + ' ')); }
    var plain = 'background:#1c1713;color:#f6ecd5';

    // Not signed in
    if(!session()){
      say('Sign in to StudySpace to turn on class notifications.');
      return;
    }

    // Browser cannot do push at all
    if(!canPush){
      if(ios && !installed)
        return say('To get notifications on an iPhone: add this site to your home screen, then open it from that icon and turn notifications on.');
      return say('This browser cannot show notifications.');
    }

    // iOS in Safari tab (not home-screen app)
    if(ios && !installed){
      say('On iPhone, notifications only work when you open the app from the home-screen icon.');
      return;
    }

    if(Notification.permission === 'denied'){
      say('Notifications are blocked. Allow them for this app in your phone settings, then reload.');
      return;
    }

    var sub = null;
    try{
      if(Notification.permission === 'granted') sub = await subscription();
      if(sub) await save(sub);
    }catch(e){
      sub = null;
    }

    box.textContent = '';
    if(!sub){
      button(box, 'Turn on notifications', function(){
        say('Turning on…');
        turnOn().then(function(){
          box.remove();
          window.alertsBox(view, name);
        }).catch(function(e){ say(e.message || 'Could not turn on notifications.'); });
      }, plain);
      return;
    }

    say('Notifications are on.');
    linkBtn(box, 'Send a test', function(){
      say('Sending test…');
      fetch(URL_ + '/functions/v1/class-alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ test: sub.endpoint })
      })
        .then(function(r){ return r.json().then(function(d){ return { ok: r.ok, d: d }; }); })
        .then(function(x){
          if(x.d && x.d.sent){
            say('Test sent. It should appear in a few seconds.');
            setTimeout(function(){ window.alertsBox(view, name); }, 3000);
          } else {
            say('Test could not be delivered. Tap Turn on notifications again after signing out and back in.');
            setTimeout(function(){ window.alertsBox(view, name); }, 4000);
          }
        })
        .catch(function(){
          say('Check your connection and try again.');
          setTimeout(function(){ window.alertsBox(view, name); }, 3000);
        });
    });
  };

  // Register SW early (helps iOS + Android)
  if(canPush){
    navigator.serviceWorker.register('sw.js', { scope: './' }).catch(function(){});
  }

  function guide(){
    var news = document.getElementById('news');
    var wantInstall = phone && !installed && !get('a2hs2');
    var wantIntro = home && !wantInstall && installed && !get('alerts-intro');
    if(!wantInstall && !wantIntro) return;
    if(news && !news.hidden) return setTimeout(guide, 3000);
    var steps = ios
      ? ['Open this page in Safari.', 'Tap the Share button.', 'Tap Add to Home Screen, then Add.', 'Open the app from your home screen (not from Safari), go to StudySpace → Today, and turn on notifications.']
      : ['Open this page in Chrome.', 'Tap the menu (⋮) at the top.', 'Tap Add to Home screen, then confirm.'];
    var box = card(wantInstall
      ? '<b>Add MIT check-in to your home screen</b><ol style="margin:8px 0;padding-left:20px"><li>' + steps.join('</li><li>') + '</li></ol>'
      : '<b>Notifications</b><p style="margin:8px 0">Sign in to StudySpace so you can get a notification when a live class starts or there is news.</p>');
    if(wantInstall) button(box, 'Got it', function(){ put('a2hs2'); box.remove(); });
    else {
      button(box, 'Open StudySpace', function(){ put('alerts-intro'); location.href = 'studyspace.html'; });
      button(box, 'Not now', function(){ put('alerts-intro'); box.remove(); });
    }
  }
  setTimeout(guide, 2500);
  if(!home && typeof currentView !== 'undefined') window.alertsBox(document.getElementById('view'), currentView);
})();
