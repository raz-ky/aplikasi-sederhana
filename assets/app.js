/* SetorData — logika bersama semua halaman (login kelas demo, data di localStorage). */
(function(){
  "use strict";

  var PAGE = document.body.getAttribute("data-page") || "";
  var PAGES = { login:"index.html", form:"form-member.html", admin:"admin.html" };

  var LS_IDS = "asw_member_ids_v1";
  var LS_SUBS = "asw_submissions_v1";
  var SS_SESSION = "asw_session";
  var SS_FLASH = "asw_flash";

  var ADMIN_USER = "admin";
  var ADMIN_PASS = "admin2026";
  var SESSION_TTL = 30 * 60 * 1000; /* 30 menit */
  var MAX_IMG_BYTES = 1.5 * 1024 * 1024;

  var reduced = false;
  try{ reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches; }catch(e){}
  if(reduced){ document.documentElement.classList.add("no-motion"); }

  function $(s, r){ return (r||document).querySelector(s); }
  function $$(s, r){ return Array.prototype.slice.call((r||document).querySelectorAll(s)); }

  /* ---------- data ---------- */
  function loadJSON(key, fallback){
    try{ var raw = localStorage.getItem(key); if(raw) return JSON.parse(raw); }catch(e){}
    return fallback;
  }
  function saveJSON(key, val){ try{ localStorage.setItem(key, JSON.stringify(val)); }catch(e){} }

  function seedIds(){
    var ids = loadJSON(LS_IDS, null);
    if(!ids){
      ids = [
        { id:"MBR-001", password:"member123", status:"aktif", createdAt:Date.now(), usedAt:null },
        { id:"MBR-002", password:"member123", status:"aktif", createdAt:Date.now(), usedAt:null },
        { id:"MBR-003", password:"member123", status:"aktif", createdAt:Date.now(), usedAt:null }
      ];
      saveJSON(LS_IDS, ids);
    }
    return ids;
  }
  function getIds(){ return loadJSON(LS_IDS, []); }
  function getSubs(){ return loadJSON(LS_SUBS, []); }

  /* ---------- sesi ---------- */
  function setSession(role, id){
    try{ sessionStorage.setItem(SS_SESSION, JSON.stringify({ role:role, id:id, ts:Date.now() })); }catch(e){}
  }
  function clearSession(){ try{ sessionStorage.removeItem(SS_SESSION); }catch(e){} }
  function getSession(){
    try{
      var raw = sessionStorage.getItem(SS_SESSION);
      if(!raw) return null;
      var s = JSON.parse(raw);
      if(!s || !s.ts || (Date.now() - s.ts > SESSION_TTL)) return null;
      return s;
    }catch(e){ return null; }
  }
  function sessionExpired(){
    try{
      var raw = sessionStorage.getItem(SS_SESSION);
      if(!raw) return false;
      var s = JSON.parse(raw);
      return !s || !s.ts || (Date.now() - s.ts > SESSION_TTL);
    }catch(e){ return false; }
  }
  function flash(msg){ try{ sessionStorage.setItem(SS_FLASH, msg); }catch(e){} }
  function takeFlash(){
    try{
      var m = sessionStorage.getItem(SS_FLASH);
      if(m) sessionStorage.removeItem(SS_FLASH);
      return m;
    }catch(e){ return null; }
  }
  function goLogin(msg){
    clearSession();
    if(msg) flash(msg);
    location.href = PAGES.login;
  }
  function logout(){ goLogin(null); }

  /* ---------- toast ---------- */
  var toastTimer = null;
  function toast(msg){
    var t = $("#toast");
    if(!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){ t.classList.remove("show"); }, 3200);
  }

  /* ---------- util ---------- */
  function esc(s){
    return String(s == null ? "" : s)
      .replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")
      .replace(/"/g,"&quot;").replace(/'/g,"&#39;");
  }
  function normalizeWa(v){
    var d = String(v||"").replace(/\D/g,"");
    if(d.indexOf("62") === 0) return d;
    if(d.indexOf("0") === 0) return "62" + d.slice(1);
    if(d.indexOf("8") === 0) return "62" + d;
    return d;
  }
  function validWa(v){
    var d = normalizeWa(v);
    return /^628\d{7,13}$/.test(d);
  }
  function fmtDate(ts){
    try{
      return new Date(ts).toLocaleString("id-ID", { day:"numeric", month:"short", year:"numeric", hour:"2-digit", minute:"2-digit" });
    }catch(e){ return ""; }
  }
  function fmtBytes(n){
    if(n < 1024) return n + " B";
    if(n < 1024*1024) return (n/1024).toFixed(0) + " KB";
    return (n/(1024*1024)).toFixed(1) + " MB";
  }
  function fieldError(id, bad){
    var f = $("#" + id);
    if(f) f.classList.toggle("invalid", !!bad);
    return !bad;
  }
  function showMsg(el, text, kind){
    if(!el) return;
    el.textContent = text || "";
    el.className = "form-msg" + (text ? " show " + (kind || "err") : "");
  }

  /* ---------- reveal on scroll ---------- */
  function observeReveals(){
    var els = $$(".rv:not(.in)");
    if(reduced || !("IntersectionObserver" in window)){
      els.forEach(function(el){ el.classList.add("in"); });
      return;
    }
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if(en.isIntersecting){ en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    els.forEach(function(el){ io.observe(el); });
  }

  /* ---------- parallax halaman login ---------- */
  function initAuthParallax(){
    if(reduced) return;
    var orbs = $$("[data-auth-orb]");
    if(!orbs.length) return;
    var ticking = false;
    function apply(){
      ticking = false;
      var y = window.scrollY || 0;
      orbs.forEach(function(el){
        var f = parseFloat(el.getAttribute("data-auth-orb")) || 0;
        el.style.transform = "translateY(" + (y * f) + "px)";
      });
    }
    window.addEventListener("scroll", function(){
      if(!ticking){ ticking = true; requestAnimationFrame(apply); }
    }, { passive:true });
    apply();
  }

  /* ---------- cek sesi berkala ---------- */
  function startSessionWatch(){
    setInterval(function(){
      if(PAGE === "login") return;
      if(sessionExpired()){
        goLogin("Sesi berakhir. Silakan masuk lagi.");
      }
    }, 15000);
  }

  /* =====================================================
     HALAMAN LOGIN (index.html)
     ===================================================== */
  function initLogin(){
    var s = getSession();
    if(s){
      location.href = (s.role === "admin") ? PAGES.admin : PAGES.form;
      return;
    }

    var msgEl = $("#loginMsg");
    var f = takeFlash();
    if(f) showMsg(msgEl, f, "err");

    var role = "member";
    var tabMember = $("#tabMember"), tabAdmin = $("#tabAdmin");
    var idLabel = $("#loginIdLabel"), idInput = $("#loginId");
    var passInput = $("#loginPass");

    function setRole(r){
      role = r;
      tabMember.classList.toggle("active", r === "member");
      tabAdmin.classList.toggle("active", r === "admin");
      tabMember.setAttribute("aria-selected", r === "member" ? "true" : "false");
      tabAdmin.setAttribute("aria-selected", r === "admin" ? "true" : "false");
      idLabel.textContent = (r === "admin") ? "Username" : "User ID";
      idInput.placeholder = (r === "admin") ? "Username admin" : "cth. MBR-001";
      showMsg(msgEl, "");
      fieldError("f-login-id", false);
      fieldError("f-login-pass", false);
    }
    tabMember.addEventListener("click", function(){ setRole("member"); });
    tabAdmin.addEventListener("click", function(){ setRole("admin"); });

    $("#loginForm").addEventListener("submit", function(e){
      e.preventDefault();
      var id = idInput.value.trim();
      var pass = passInput.value;
      var ok = true;
      ok = fieldError("f-login-id", !id) && ok;
      ok = fieldError("f-login-pass", !pass) && ok;
      if(!ok) return;

      if(role === "admin"){
        if(id.toLowerCase() === ADMIN_USER && pass === ADMIN_PASS){
          setSession("admin", ADMIN_USER);
          location.href = PAGES.admin;
        }else{
          showMsg(msgEl, "Username atau kata sandi salah.", "err");
        }
        return;
      }

      var ids = getIds();
      var found = null;
      for(var i=0;i<ids.length;i++){
        if(ids[i].id.toUpperCase() === id.toUpperCase()){ found = ids[i]; break; }
      }
      if(!found || found.password !== pass){
        showMsg(msgEl, "User ID atau kata sandi salah.", "err");
        return;
      }
      if(found.status === "terpakai"){
        showMsg(msgEl, "User ID ini sudah pernah dipakai dan tidak dapat digunakan lagi.", "err");
        return;
      }
      setSession("member", found.id);
      location.href = PAGES.form;
    });

    initAuthParallax();
  }

  /* =====================================================
     HALAMAN FORM MEMBER (form-member.html)
     ===================================================== */
  function initForm(){
    var s = getSession();
    if(!s || s.role !== "member"){
      goLogin(sessionExpired() ? "Sesi berakhir. Silakan masuk lagi." : "Silakan masuk terlebih dahulu.");
      return;
    }

    var memberId = s.id;
    var idEl = $("#memberIdLabel");
    if(idEl) idEl.textContent = memberId;

    /* hitung mundur sesi */
    var chip = $("#sessionLeft");
    function tickChip(){
      if(!chip) return;
      var left = SESSION_TTL - (Date.now() - s.ts);
      if(left < 0) left = 0;
      var m = Math.floor(left / 60000), sec = Math.floor((left % 60000) / 1000);
      chip.textContent = "Sesi: " + m + ":" + (sec < 10 ? "0" : "") + sec;
    }
    tickChip();
    setInterval(tickChip, 1000);

    $$("[data-logout]").forEach(function(b){
      b.addEventListener("click", logout);
    });

    /* upload gambar */
    var fileInput = $("#imgInput");
    var dropBox = $("#uploadBox");
    var preview = $("#uploadPreview");
    var previewImg = $("#previewImg");
    var fileName = $("#fileName");
    var imgDataUrl = null;

    function resetUpload(){
      imgDataUrl = null;
      fileInput.value = "";
      preview.classList.remove("show");
      previewImg.removeAttribute("src");
      fileName.textContent = "";
    }
    dropBox.addEventListener("click", function(){ fileInput.click(); });
    dropBox.addEventListener("keydown", function(e){
      if(e.key === "Enter" || e.key === " "){ e.preventDefault(); fileInput.click(); }
    });
    $("#btnRemoveImg").addEventListener("click", function(e){
      e.stopPropagation();
      resetUpload();
      fieldError("f-gambar", false);
    });
    fileInput.addEventListener("change", function(){
      var file = fileInput.files && fileInput.files[0];
      if(!file) return;
      if(file.type.indexOf("image/") !== 0){
        fieldError("f-gambar", true);
        $("#gambarErr").textContent = "File harus berupa gambar.";
        resetUpload();
        return;
      }
      if(file.size > MAX_IMG_BYTES){
        fieldError("f-gambar", true);
        $("#gambarErr").textContent = "Ukuran gambar maksimal 1,5 MB. File ini " + fmtBytes(file.size) + ".";
        resetUpload();
        return;
      }
      var reader = new FileReader();
      reader.onload = function(){
        imgDataUrl = String(reader.result || "");
        previewImg.src = imgDataUrl;
        fileName.textContent = file.name + " · " + fmtBytes(file.size);
        preview.classList.add("show");
        fieldError("f-gambar", false);
      };
      reader.onerror = function(){
        fieldError("f-gambar", true);
        $("#gambarErr").textContent = "Gambar gagal dibaca. Coba file lain.";
      };
      reader.readAsDataURL(file);
    });

    /* kirim form */
    $("#memberForm").addEventListener("submit", function(e){
      e.preventDefault();
      var nama = $("#fNama").value.trim();
      var wa = $("#fWa").value.trim();
      var ket = $("#fKeterangan").value.trim();

      var ok = true;
      ok = fieldError("f-nama", !nama) && ok;
      ok = fieldError("f-wa", !validWa(wa)) && ok;
      if(!imgDataUrl){
        fieldError("f-gambar", true);
        $("#gambarErr").textContent = "Gambar wajib diunggah.";
        ok = false;
      }
      if(!ok) return;

      var subs = getSubs();
      subs.unshift({
        memberId: memberId,
        nama: nama,
        wa: normalizeWa(wa),
        keterangan: ket,
        gambar: imgDataUrl,
        createdAt: Date.now()
      });
      saveJSON(LS_SUBS, subs);

      var ids = getIds();
      for(var i=0;i<ids.length;i++){
        if(ids[i].id.toUpperCase() === memberId.toUpperCase()){
          ids[i].status = "terpakai";
          ids[i].usedAt = Date.now();
        }
      }
      saveJSON(LS_IDS, ids);

      clearSession();
      $("#formCard").style.display = "none";
      var okBox = $("#successBox");
      okBox.style.display = "block";
      okBox.classList.add("in");
      window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
      setTimeout(function(){ location.href = PAGES.login; }, 3500);
    });
  }

  /* =====================================================
     PANEL ADMIN (admin.html)
     ===================================================== */
  function initAdmin(){
    var s = getSession();
    if(!s || s.role !== "admin"){
      goLogin(sessionExpired() ? "Sesi berakhir. Silakan masuk lagi." : "Silakan masuk terlebih dahulu.");
      return;
    }

    $$("[data-logout]").forEach(function(b){
      b.addEventListener("click", logout);
    });

    /* tab panel */
    var tabData = $("#tabData"), tabIds = $("#tabIds");
    var panelData = $("#panelData"), panelIds = $("#panelIds");
    function setPanel(which){
      var isData = which === "data";
      tabData.classList.toggle("active", isData);
      tabIds.classList.toggle("active", !isData);
      panelData.classList.toggle("on", isData);
      panelIds.classList.toggle("on", !isData);
      $$(".tabbar button[data-panel], nav.mainnav button[data-panel]").forEach(function(b){
        b.classList.toggle("active", b.getAttribute("data-panel") === which);
      });
    }
    tabData.addEventListener("click", function(){ setPanel("data"); });
    tabIds.addEventListener("click", function(){ setPanel("ids"); });
    $$("[data-panel]").forEach(function(b){
      b.addEventListener("click", function(){ setPanel(b.getAttribute("data-panel")); });
    });

    function renderStats(){
      var subs = getSubs(), ids = getIds();
      var aktif = ids.filter(function(x){ return x.status === "aktif"; }).length;
      var terpakai = ids.filter(function(x){ return x.status === "terpakai"; }).length;
      $("#statData").textContent = subs.length;
      $("#statAktif").textContent = aktif;
      $("#statTerpakai").textContent = terpakai;
    }

    function renderSubs(){
      var subs = getSubs();
      var list = $("#subList");
      if(!subs.length){
        list.innerHTML = '<div class="empty">Belum ada data masuk.</div>';
        return;
      }
      list.innerHTML = subs.map(function(x){
        var waNum = x.wa || "";
        var waDisp = waNum ? ("+" + waNum) : "-";
        var img = x.gambar
          ? '<img class="thumb" src="' + x.gambar + '" alt="Gambar dari ' + esc(x.nama) + '" />'
          : '<div class="noimg">Tanpa gambar</div>';
        return '<article class="sub-item">' + img +
          '<div>' +
            '<h3>' + esc(x.nama) + '</h3>' +
            '<p class="meta">' + esc(x.memberId) + ' · ' + esc(fmtDate(x.createdAt)) + '</p>' +
            (x.keterangan ? '<p class="ket">' + esc(x.keterangan) + '</p>' : '') +
            (waNum ? '<a class="wa-link" href="https://wa.me/' + esc(waNum) + '" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2a9.9 9.9 0 0 0-8.4 15.2L2.1 22l4.9-1.5A10 10 0 1 0 12.04 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.18-2.9.9.94-2.83-.2-.31a8.2 8.2 0 1 1 6.68 3.62z"/></svg>' + esc(waDisp) + '</a>' : '') +
          '</div>' +
        '</article>';
      }).join("");
    }

    function renderIds(){
      var ids = getIds();
      var body = $("#idTableBody");
      if(!ids.length){
        body.innerHTML = '<tr><td colspan="4" style="text-align:center;color:var(--ink-3)">Belum ada User ID.</td></tr>';
        return;
      }
      body.innerHTML = ids.map(function(x){
        var chip = x.status === "aktif"
          ? '<span class="chip aktif">Aktif</span>'
          : '<span class="chip terpakai">Terpakai</span>';
        return '<tr>' +
          '<td class="mono">' + esc(x.id) + '</td>' +
          '<td class="mono">' + esc(x.password) + '</td>' +
          '<td>' + chip + '</td>' +
          '<td>' + esc(fmtDate(x.createdAt)) + '</td>' +
        '</tr>';
      }).join("");
    }

    function nextId(){
      var ids = getIds(), max = 0;
      ids.forEach(function(x){
        var m = /^MBR-(\d+)$/i.exec(x.id || "");
        if(m){ var n = parseInt(m[1], 10); if(n > max) max = n; }
      });
      var n = max + 1;
      return "MBR-" + (n < 10 ? "00" : n < 100 ? "0" : "") + n;
    }
    function randomPass(){
      var chars = "abcdefghjkmnpqrstuvwxyz23456789";
      var out = "";
      for(var i=0;i<8;i++){ out += chars.charAt(Math.floor(Math.random() * chars.length)); }
      return out;
    }

    var newIdInput = $("#newId"), newPassInput = $("#newPass");
    function refreshSuggest(){
      newIdInput.value = nextId();
      if(!newPassInput.value) newPassInput.value = randomPass();
    }
    refreshSuggest();
    $("#btnRandomPass").addEventListener("click", function(){ newPassInput.value = randomPass(); });

    var lastCred = null;
    $("#createIdForm").addEventListener("submit", function(e){
      e.preventDefault();
      var id = newIdInput.value.trim().toUpperCase();
      var pass = newPassInput.value.trim();
      var msg = $("#createMsg");
      var ok = true;
      ok = fieldError("f-newid", !id) && ok;
      ok = fieldError("f-newpass", pass.length < 6) && ok;
      if(!ok) return;

      var ids = getIds();
      var dup = ids.some(function(x){ return x.id.toUpperCase() === id; });
      if(dup){
        showMsg(msg, "User ID " + id + " sudah ada. Gunakan ID lain.", "err");
        return;
      }
      ids.push({ id:id, password:pass, status:"aktif", createdAt:Date.now(), usedAt:null });
      saveJSON(LS_IDS, ids);

      lastCred = { id:id, password:pass };
      $("#credText").textContent = "User ID: " + id + " · Kata Sandi: " + pass;
      $("#credBox").classList.add("show");
      showMsg(msg, "", "");
      toast("User ID " + id + " dibuat.");
      newPassInput.value = "";
      refreshSuggest();
      renderIds();
      renderStats();
    });

    $("#btnCopyCred").addEventListener("click", function(){
      if(!lastCred) return;
      var text = "User ID: " + lastCred.id + "\nKata Sandi: " + lastCred.password;
      function done(){ toast("Kredensial disalin."); }
      if(navigator.clipboard && navigator.clipboard.writeText){
        navigator.clipboard.writeText(text).then(done, function(){ fallbackCopy(text); done(); });
      }else{
        fallbackCopy(text); done();
      }
    });
    function fallbackCopy(text){
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try{ document.execCommand("copy"); }catch(e){}
      document.body.removeChild(ta);
    }

    renderStats();
    renderSubs();
    renderIds();
    observeReveals();
  }

  /* ---------- inisialisasi ---------- */
  seedIds();
  if(PAGE === "login") initLogin();
  else if(PAGE === "form") initForm();
  else if(PAGE === "admin") initAdmin();
  startSessionWatch();
  observeReveals();
})();
