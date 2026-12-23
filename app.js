// Add-to-home-screen guide and live class alerts
(function(){
  var URL_ = 'https://ivltasbqyyndkvbnrrlf.supabase.co', KEY = 'sb_publishable_46104Fi6Usuy1zlaIJAEsg_tP_4w3gj';
  var ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua), phone = ios || /Android/.test(ua);
  var installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  var canPush = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  var home = !document.getElementById('nav');
  function get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function put(k){ try{ localStorage.setItem(k, '1'); }catch(e){} }
  var btnCss = 'border:0;border-radius:8px;padding:10px 16px;margin:6px 10px 0 0;font:inherit;cursor:pointer;';
  function button(parent, text, fn, style){ var b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.style.cssText = btnCss + (style || 'background:#c9a15b;color:#1c1713'); b.onclick = fn; parent.appendChild(b); return b; }
  function card(html){
    var box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));max-width:420px;margin:auto;z-index:300;background:#1c1713;color:#f6ecd5;border-radius:10px;padding:18px;font-size:15px;line-height:1.55';
    box.innerHTML = html; document.body.appendChild(box); return box;
  }

  async function subscription(){ var reg = await navigator.serviceWorker.ready; return reg.pushManager.getSubscription(); }
  async function save(sub){
    var r = await fetch(URL_ + '/rest/v1/rpc/save_push', {method:'POST', headers:{apikey:KEY, 'Content-Type':'application/json'}, body:JSON.stringify({attempt:get('studyspace-session') || '', sub:sub.toJSON()})});
    if(!r.ok || (await r.json()) !== true) throw new Error('Please sign out, sign in again and retry.');
  }
  async function turnOn(){
    if(await Notification.requestPermission() !== 'granted') throw new Error('Notifications are blocked. Allow them for this app in your phone settings.');
    var res = await fetch(URL_ + '/functions/v1/class-alerts'); var key = (await res.json()).publicKey;
    var raw = atob(key.replace(/-/g,'+').replace(/_/g,'/')), bytes = Uint8Array.from(raw, function(c){ return c.charCodeAt(0); });
    var reg = await navigator.serviceWorker.ready;
    var sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:bytes});
    await save(sub);
  }

  // The alert panel shown at the top of Today and Classes
  window.alertsBox = async function(view, name){
    if(name !== 'today' && name !== 'classes') return;
    var box = document.createElement('div');
    box.className = 'alerts-box';
    box.style.cssText = 'margin:0 var(--gx,24px) 18px;font-size:15px';
    var head = view.firstElementChild; if(head) head.insertAdjacentElement('afterend', box); else view.prepend(box);
    function say(text){ box.textContent = text + ' '; }
    var plain = 'background:#1c1713;color:#f6ecd5';
    if(!canPush) return say(ios && !installed ? 'To get notifications on an iPhone, add this site to your home screen and open it from there.' : 'This browser cannot show notifications.');
    if(Notification.permission === 'denied') return say('Notifications are blocked. Allow them for this app in your phone settings.');
    var sub = Notification.permission === 'granted' ? await subscription() : null;
    if(sub){ try{ await save(sub); }catch(e){ sub = null; } }
    box.textContent = '';
    if(!sub){
      button(box, 'Turn on notifications', function(){ say('Turning on…'); turnOn().then(function(){ box.remove(); window.alertsBox(view, name); }).catch(function(e){ say(e.message); }); }, plain);
      return;
    }
    say('Notifications are on.');
    button(box, 'Send a test', function(){
      say('Sending…');
      fetch(URL_ + '/functions/v1/class-alerts', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({test:sub.endpoint})})
        .then(function(r){ return r.json(); }).then(function(d){ say(d.sent ? 'Test sent. It should appear in a few seconds.' : 'The test could not be sent. Please try again.'); })
        .catch(function(){ say('Check your connection and try again.'); });
    }, plain);
  };

  if(canPush) navigator.serviceWorker.register('sw.js').catch(function(){});

  function guide(){
    var news = document.getElementById('news');
    var wantInstall = phone && !installed && !get('a2hs2');
    var wantIntro = home && !wantInstall && installed && !get('alerts-intro');
    if(!wantInstall && !wantIntro) return;
    if(news && !news.hidden) return setTimeout(guide, 3000);
    var steps = ios ? ['Open this page in Safari.', 'Tap the Share button.', 'Tap Add to Home Screen, then Add.', 'Open MIT check-in from your home screen, go to StudySpace and turn on notifications.']
                    : ['Open this page in Chrome.', 'Tap the menu (⋮) at the top.', 'Tap Add to Home screen, then confirm.'];
    var box = card(wantInstall ? '<b>Add MIT check-in to your home screen</b><ol style="margin:8px 0;padding-left:20px"><li>' + steps.join('</li><li>') + '</li></ol>'
      : '<b>Notifications</b><p style="margin:8px 0">Sign up to use StudySpace so you can get a notification when a live class starts or there is news. It helps you keep track.</p>');
    if(wantInstall) button(box, 'Got it', function(){ put('a2hs2'); box.remove(); });
    else { button(box, 'Open StudySpace', function(){ put('alerts-intro'); location.href = 'studyspace.html'; }); button(box, 'Not now', function(){ put('alerts-intro'); box.remove(); }); }
  }
  setTimeout(guide, 2500);
  if(!home && typeof currentView !== 'undefined') window.alertsBox(document.getElementById('view'), currentView);
})();
