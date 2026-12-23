// Add-to-home-screen guide and live class alerts
(function(){
  var URL_ = 'https://ivltasbqyyndkvbnrrlf.supabase.co', KEY = 'sb_publishable_46104Fi6Usuy1zlaIJAEsg_tP_4w3gj';
  var ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua), phone = ios || /Android/.test(ua);
  var installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  var canPush = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  function get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function put(k){ try{ localStorage.setItem(k, '1'); }catch(e){} }
  if(canPush) navigator.serviceWorker.register('sw.js').catch(function(){});
  function show(){
    var pin = get(document.getElementById('nav') ? 'studyspace-session' : 'studyspace-pin-v1'), news = document.getElementById('news');
    var wantInstall = phone && !installed && !get('a2hs2');
    var wantAlerts = canPush && pin && (installed || !phone) && Notification.permission === 'default' && !get('alerts-no');
    var home = !document.getElementById('nav');
    var wantIntro = home && !wantInstall && pin && !get('alerts-intro');
    if(home) wantAlerts = false;
    if(!wantInstall && !wantAlerts && !wantIntro) return;
    if(news && !news.hidden) return setTimeout(show, 3000);
    var box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));max-width:420px;margin:auto;z-index:300;background:#1c1713;color:#f6ecd5;border-radius:10px;padding:18px;font-size:15px;line-height:1.55';
    var steps = ios ? ['Open this page in Safari.', 'Tap the Share button.', 'Tap Add to Home Screen, then Add.', 'Open MIT check-in from your home screen to turn on class alerts.']
                    : ['Open this page in Chrome.', 'Tap the menu (⋮) at the top.', 'Tap Add to Home screen, then confirm.'];
    box.innerHTML = wantInstall ? '<b>Add MIT check-in to your home screen</b><ol style="margin:8px 0;padding-left:20px"><li>' + steps.join('</li><li>') + '</li></ol>'
                                : wantIntro ? '<b>Live class alerts</b><p style="margin:8px 0">Sign up to use StudySpace so you can get a notification when a live class starts. It helps you keep track.</p>'
                                : '<b>Turn on live class alerts</b><p style="margin:8px 0">Get a notification when a live class starts.</p>';
    function btn(text, fn){ var b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.style.cssText = 'border:0;border-radius:8px;padding:9px 16px;margin:4px 8px 0 0;background:#c9a15b;color:#1c1713;font:inherit;cursor:pointer'; b.onclick = fn; box.appendChild(b); }
    if(wantInstall) btn('Got it', function(){ put('a2hs2'); box.remove(); });
    else if(wantIntro){ btn('Open StudySpace', function(){ put('alerts-intro'); location.href = 'studyspace.html'; }); btn('Not now', function(){ put('alerts-intro'); box.remove(); }); }
    else {
      btn('Turn on', function(){ subscribe(pin).then(function(){ box.textContent = 'Class alerts are on.'; setTimeout(function(){ box.remove(); }, 2500); })
        .catch(function(){ box.textContent = 'Could not turn on alerts. Please try again later.'; setTimeout(function(){ box.remove(); }, 4000); }); });
      btn('Not now', function(){ put('alerts-no'); box.remove(); });
    }
    document.body.appendChild(box);
  }
  async function subscribe(pin){
    if(await Notification.requestPermission() !== 'granted') throw new Error('denied');
    var res = await fetch(URL_ + '/functions/v1/class-alerts'); var key = (await res.json()).publicKey;
    var raw = atob(key.replace(/-/g,'+').replace(/_/g,'/')), bytes = Uint8Array.from(raw, function(c){ return c.charCodeAt(0); });
    var reg = await navigator.serviceWorker.ready;
    var sub = await reg.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:bytes});
    var r = await fetch(URL_ + '/rest/v1/rpc/save_push', {method:'POST', headers:{apikey:KEY, 'Content-Type':'application/json'}, body:JSON.stringify({attempt:pin, sub:sub.toJSON()})});
    if(!r.ok || (await r.json()) !== true) throw new Error('not saved');
  }
  setTimeout(show, 2500);
})();
