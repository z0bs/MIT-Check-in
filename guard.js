// A PIN only works on a phone or computer that its owner has confirmed with their recovery word.
(function(){
  var BASE = 'https://ivltasbqyyndkvbnrrlf.supabase.co/rest/v1/rpc/', KEY = 'sb_publishable_46104Fi6Usuy1zlaIJAEsg_tP_4w3gj';
  var real = window.fetch.bind(window), known = {}, asking = null, skipped = false, dev = null;
  try{ dev = localStorage.getItem('ss-device'); }catch(e){}
  if(!dev){
    dev = Array.from(crypto.getRandomValues(new Uint8Array(16)), function(b){ return b.toString(16).padStart(2,'0'); }).join('');
    try{ localStorage.setItem('ss-device', dev); }catch(e){}
  }
  async function rpc(fn, body){ return (await real(BASE + fn, {method:'POST', headers:{apikey:KEY, 'Content-Type':'application/json'}, body:JSON.stringify(body)})).json(); }
  function ask(pin, setup){
    return new Promise(function(done){
      var box = document.createElement('div');
      box.style.cssText = 'position:fixed;inset:0;z-index:1000;background:#1c1713;display:flex;align-items:center;justify-content:center;padding:20px';
      var field = 'style="display:block;box-sizing:border-box;width:100%;margin:10px 0;padding:13px;border:0;border-radius:8px;background:#ecdab5;color:#1c1713;font:inherit"';
      var button = 'style="border:0;border-radius:8px;padding:11px 18px;margin:6px 8px 0 0;font:inherit;cursor:pointer;';
      box.innerHTML = '<form style="background:#e2cba8;color:#1c1713;border-radius:12px;padding:22px;width:100%;max-width:380px;line-height:1.5">'
        + '<b>' + (setup ? 'Protect your PIN' : 'Is this really you?') + '</b><p style="margin:8px 0 0">PIN ' + pin + '</p><p style="margin:8px 0">'
        + (setup ? 'Enter your school email and choose a recovery word that only you know. You will need it on a new phone or if you forget your PIN.' : 'This device is new for this PIN. Enter your recovery word.') + '</p>'
        + (setup ? '<input name="email" type="email" required placeholder="School email" ' + field + '>' : '')
        + '<input name="word" type="password" required minlength="6" placeholder="Recovery word" ' + field + '>'
        + '<p role="status" style="margin:4px 0;font-weight:600"></p>'
        + '<button ' + button + 'background:#1c1713;color:#f6ecd5">Confirm</button><button type="button" ' + button + 'background:#ecdab5;color:#1c1713">Cancel</button>'
        + '<p style="margin:14px 0 0"><button type="button" data-forget style="border:0;background:none;padding:0;color:inherit;font:inherit;text-decoration:underline;cursor:pointer">This is not my PIN</button></p></form>';
      var form = box.firstChild, msg = form.querySelector('[role=status]');
      form.querySelector('button[type=button]').onclick = function(){ box.remove(); done(false); };
      form.querySelector('[data-forget]').onclick = function(){ window.signOutDevice(); };
      form.onsubmit = async function(e){
        e.preventDefault(); e.stopPropagation();
        try{
          var r = await rpc('device_verify', {p:pin, device:dev, word:form.word.value, email:setup ? form.email.value : null});
          if(r === 'ok'){ box.remove(); done(true); } else msg.textContent = typeof r === 'string' ? r : 'Could not confirm. Try again.';
        }catch(x){ msg.textContent = 'Check your connection and try again.'; }
      };
      document.body.appendChild(box);
    });
  }
  async function confirmPin(pin, quiet){
    if(known[pin]) return;
    if(asking) await asking;
    if(known[pin] || (quiet && skipped)) return;
    asking = (async function(){
      var state = await rpc('device_check', {p:pin, device:dev});
      if(state === 'ok') known[pin] = true;
      else if(state === 'word' || state === 'setup'){ if(await ask(pin, state === 'setup')) known[pin] = true; else skipped = true; }
    })();
    try{ await asking; } finally { asking = null; }
  }
  window.signOutDevice = async function(){
    try{ await rpc('forget_device', {device:dev}); }catch(e){ alert('Check your connection and try again.'); return; }
    try{ ['studyspace-pin-v1','seed-seen','ss-device'].forEach(function(k){ localStorage.removeItem(k); }); }catch(e){}
    location.reload();
  };
  window.fetch = async function(url, opts){
    var m = String(url).indexOf(BASE) === 0 && String(url).slice(BASE.length);
    if(m && opts && opts.body && /^(pin_profile|seed_api|wrap_data|save_push|set_name|checkin_api)$/.test(m)){
      var body = JSON.parse(opts.body);
      var holder = m === 'checkin_api' ? body.req : body, key = m === 'checkin_api' ? 'pin' : 'attempt';
      if(holder.action === 'register' || holder.action === 'forgot') holder.device = dev;
      else if(/^\d{4}$/.test(holder[key] || '')){
        await confirmPin(holder[key], m === 'seed_api');
        holder[key] = holder[key] + ':' + dev;
      }
      opts = Object.assign({}, opts, {body:JSON.stringify(body)});
    }
    return real(url, opts);
  };
})();
