/* Footer bersama — dimuat semua halaman. */
(function(){
  var html = `<footer class="site-footer">
      <div class="footer-top-accent" aria-hidden="true"></div>
      <div class="wrap">
        <div class="footer-in">
          <div class="footer-logo">
            <span class="mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 21h16"/></svg></span>
            SetorData
          </div>
          <div class="footer-copy">© 2026 SetorData</div>
        </div>
      </div>
    </footer>`;
  var mount = document.getElementById("footerMount");
  if(mount){ mount.outerHTML = html; }
})();
