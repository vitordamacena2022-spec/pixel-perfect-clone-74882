export const PONTO_CSS = `
:root{
  /* --- Palette: neutro corporativo com azul-esverdeado sóbrio --- */
  --bg:#F4F5F7;
  --surface:#FFFFFF;
  --surface2:#F7F8FA;
  --surface3:#EEF0F3;
  --ink:#0F1720;
  --ink-soft:#4B5563;
  --ink-faint:#8A93A0;
  --line:#E3E6EB;
  --line-strong:#C9CED6;

  --nav:#0A0A0A;
  --nav2:#141414;
  --nav-ink:#E0E0E0;
  --nav-soft:#888888;
  --nav-line:#222222;

  --accent:#C5A04C;        /* teal grave, empresarial */
  --accent2:#A07D2F;
  --accent-soft:#F8F3E6;
  --accent-ink:#8A6D2B;
  --accent-glow:rgba(197,160,76,.28);

  --red:#B4342A; --red-tint:#FBEAE7;
  --green:#207A55; --green-tint:#E4F1EA;
  --gold:#8A6D2B;
  --hol:#FBF3DD;
  --dom:#EEF0F3;

  --disp:'Fraunces',Georgia,serif;
  --body:'Inter',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;
  --mono:'JetBrains Mono',ui-monospace,'SF Mono','Cascadia Mono',Consolas,monospace;

  --rad:14px; --rad-s:10px; --rad-xs:7px;
  --shadow-sm:0 1px 2px rgba(15,23,32,.05);
  --shadow:0 1px 2px rgba(15,23,32,.04), 0 12px 28px -14px rgba(15,23,32,.16);
  --shadow-lg:0 22px 48px -18px rgba(15,23,32,.22);
  --bg-a:rgba(244,245,247,.86);
}
*{box-sizing:border-box}
.cp-app{min-height:100vh;background:var(--bg);color:var(--ink);font-family:var(--body);font-size:14px;line-height:1.5;-webkit-font-smoothing:antialiased;font-feature-settings:"ss01","cv11";text-rendering:optimizeLegibility}
.cp-wrap{max-width:1200px;margin:0 auto;padding:40px 22px 90px}

/* ---- SHELL ---- */
.shell{display:grid;grid-template-columns:var(--side-w,260px) 1fr;min-height:100vh;transition:grid-template-columns .22s cubic-bezier(.4,0,.2,1)}
.side{position:sticky;top:0;align-self:start;height:100vh;display:flex;flex-direction:column;padding:18px 14px 16px;background:var(--nav);color:var(--nav-ink);overflow-y:auto;overflow-x:hidden;transition:padding .22s cubic-bezier(.4,0,.2,1);border-right:1px solid rgba(255,255,255,.04)}
.side::-webkit-scrollbar{width:6px}
.side::-webkit-scrollbar-thumb{background:var(--nav2);border-radius:6px}
.brand-txt{overflow:hidden;white-space:nowrap;transition:opacity .16s}
.side.collapsed .brand-txt{opacity:0;width:0;pointer-events:none}

.side-top{display:flex;align-items:center;gap:11px;padding:4px 6px 6px;position:relative}
.logo{width:36px;height:36px;border-radius:10px;background:linear-gradient(140deg,var(--accent),var(--accent2));display:flex;align-items:center;justify-content:center;flex-shrink:0;box-shadow:0 6px 18px -6px var(--accent-glow), inset 0 1px 0 rgba(255,255,255,.15)}
.logo span{font-family:var(--disp);font-weight:700;font-size:19px;color:#fff;line-height:1;letter-spacing:-.5px}
.logo-name{font-family:var(--disp);font-size:18px;font-weight:600;letter-spacing:-.3px;color:#fff}
.side-toggle{margin-left:auto;display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border:none;background:transparent;color:var(--nav-soft);border-radius:8px;cursor:pointer;transition:background .14s,color .14s;flex-shrink:0}
.side-toggle:hover{background:var(--nav2);color:#fff}
.side.collapsed .side-top{justify-content:center}
.side.collapsed .side-toggle{position:absolute;top:44px;left:50%;transform:translateX(-50%);margin:0}
.side.collapsed .logo{margin:0 auto}

.acct{display:flex;align-items:center;gap:10px;width:100%;margin-top:14px;padding:9px 10px;border:1px solid var(--nav-line);border-radius:11px;background:transparent;color:var(--nav-ink);cursor:pointer;transition:background .14s,border-color .14s;font-family:var(--body);text-align:left}
.acct:hover{background:var(--nav2);border-color:transparent}
.acct-badge{width:28px;height:28px;border-radius:8px;background:var(--accent);color:#fff;font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center;flex-shrink:0;letter-spacing:.4px}
.acct-name{font-size:13px;font-weight:600;color:#fff}
.acct-caret{margin-left:auto;opacity:.55}
.side.collapsed .acct{justify-content:center;padding:9px 0;border-color:transparent}

.nav-list{display:flex;flex-direction:column;gap:2px;margin-top:16px;flex:1}
.nav-sector{display:flex;flex-direction:column;gap:2px}
.nav-sector + .nav-sector{margin-top:14px;padding-top:14px;border-top:1px solid var(--nav-line)}
.side.collapsed .nav-sector + .nav-sector{margin-top:10px;padding-top:10px}
.nav-sector-lbl{font-family:var(--mono);font-size:9.5px;letter-spacing:1.6px;text-transform:uppercase;color:var(--nav-soft);padding:4px 12px 6px;font-weight:500}
.side.collapsed .nav-sector-lbl{height:0;padding:0;opacity:0;overflow:hidden}
.nav-item{display:flex;align-items:center;gap:12px;width:100%;text-align:left;font-family:var(--body);font-size:13.5px;font-weight:500;padding:10px 12px;border:none;background:transparent;color:var(--nav-ink);cursor:pointer;border-radius:9px;transition:background .14s,color .14s;position:relative}
.nav-item:hover{background:var(--nav2);color:#fff}
.nav-item.on{background:var(--nav2);color:#fff;font-weight:600}
.nav-item.on::before{content:"";position:absolute;left:0;top:50%;transform:translateY(-50%);width:3px;height:18px;border-radius:3px;background:var(--accent)}
.nav-item svg{flex-shrink:0;opacity:.8}
.nav-item.on svg{opacity:1;color:var(--accent)}
.nav-item.locked{opacity:.42;cursor:not-allowed}
.nav-item.locked:hover{background:transparent;color:var(--nav-ink)}
.nav-item .lockic{margin-left:auto;opacity:.7;flex-shrink:0}
.side.collapsed .nav-item .lockic{display:none}
.side.collapsed .nav-item{justify-content:center;padding:11px 0}
.side.collapsed .nav-item .txt{opacity:0;width:0;position:absolute;overflow:hidden}
.side.collapsed .nav-item.on::before{left:-14px}

.side-foot{margin-top:auto;padding-top:14px;border-top:1px solid var(--nav-line)}
.foot-acct{margin-top:0}
.side.collapsed .foot-acct{padding:9px 0}

/* ---- MAIN ---- */
.main{padding:0 44px 90px;min-width:0}
.main-head{position:sticky;top:0;z-index:20;background:var(--bg-a);backdrop-filter:blur(18px) saturate(1.4);-webkit-backdrop-filter:blur(18px) saturate(1.4);margin:0 -44px 0;padding:28px 44px 20px;display:flex;align-items:flex-end;justify-content:space-between;gap:14px;flex-wrap:wrap;border-bottom:1px solid transparent}
.main-head.stuck{border-bottom-color:var(--line)}
.main-head h2{margin:0;font-family:var(--disp);font-size:30px;font-weight:600;letter-spacing:-.7px;line-height:1.05}
.main-head .sub{margin-top:6px;color:var(--ink-soft);font-size:13.5px}

.lbl{font-family:var(--mono);font-size:10px;letter-spacing:1.4px;text-transform:uppercase;color:var(--ink-faint);font-weight:500}
.card{background:var(--surface);border:1px solid var(--line);border-radius:var(--rad);box-shadow:var(--shadow-sm);padding:24px 26px;margin-top:20px;transition:box-shadow .18s,border-color .18s}
.card:hover{box-shadow:var(--shadow)}
.card h2{margin:0 0 3px;font-family:var(--disp);font-size:20px;font-weight:600;letter-spacing:-.35px;line-height:1.2}
.card > .lbl:first-of-type{margin-bottom:2px}
.hr{border:none;border-top:1px solid var(--line);margin:18px 0}

.btn{display:inline-flex;align-items:center;gap:8px;font-family:var(--body);font-size:13px;font-weight:600;padding:10px 17px;border-radius:10px;border:1px solid var(--accent);background:var(--accent);color:#fff;cursor:pointer;transition:transform .12s,box-shadow .16s,background .16s;letter-spacing:.1px}
.btn:hover{transform:translateY(-1px);box-shadow:0 10px 22px -10px var(--accent-glow);background:var(--accent2)}
.btn:active{transform:translateY(0);box-shadow:none}
.btn:disabled{opacity:.4;cursor:not-allowed;transform:none;box-shadow:none}
.btn.ghost{background:transparent;color:var(--ink);border-color:var(--line)}
.btn.ghost:hover{border-color:var(--ink-soft);background:var(--surface2);box-shadow:none;transform:none}
.btn.red{background:var(--red);border-color:var(--red)}
.btn.red:hover{background:#9a2c22;box-shadow:0 10px 22px -10px rgba(180,52,42,.4)}
.btn.green{background:var(--green);border-color:var(--green)}
.btn.green:hover{background:#1a6547;box-shadow:0 10px 22px -10px rgba(32,122,85,.4)}
.btn.sm{padding:7px 12px;font-size:12px;border-radius:9px}
.btn:focus-visible,.tab:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible,.nav-item:focus-visible{outline:2px solid var(--accent);outline-offset:2px}

.fld{display:flex;flex-direction:column;gap:6px}
.fld input,.fld select,.fld textarea{border:1px solid var(--line);background:var(--surface);border-radius:10px;padding:10px 13px;font-size:14px;color:var(--ink);font-family:inherit;transition:border-color .14s,box-shadow .14s}
.fld input:hover,.fld select:hover{border-color:var(--line-strong)}
.fld input:focus,.fld select:focus,.fld textarea:focus{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
.fld input::placeholder{color:var(--ink-faint)}
.fld input.mono,.tin{font-family:var(--mono);font-variant-numeric:tabular-nums}
.grid{display:grid;gap:16px}
.g2{grid-template-columns:repeat(2,1fr)}.g3{grid-template-columns:repeat(3,1fr)}.g4{grid-template-columns:repeat(4,1fr)}
@media(max-width:1180px){.g4{grid-template-columns:repeat(3,1fr)}}
@media(max-width:960px){.g3,.g4{grid-template-columns:repeat(2,1fr)}}
@media(max-width:560px){.g2,.g3,.g4{grid-template-columns:1fr}}

.stamp{display:inline-flex;align-items:center;gap:7px;font-family:var(--body);font-size:12px;font-weight:600;letter-spacing:.2px;padding:6px 13px;border-radius:999px;border:1px solid var(--red);color:var(--red);background:var(--red-tint)}
.stamp::before{content:"";width:6px;height:6px;border-radius:50%;background:currentColor;box-shadow:0 0 0 3px color-mix(in srgb,currentColor 20%,transparent)}
.stamp.green{border-color:var(--green);color:var(--green);background:var(--green-tint)}
.stamp.big{font-size:13px;padding:9px 17px;animation:pop .3s cubic-bezier(.2,1.5,.4,1)}
@keyframes pop{0%{transform:scale(.85);opacity:0}100%{transform:scale(1);opacity:1}}
@media(prefers-reduced-motion:reduce){.stamp.big{animation:none}}

.ledger{width:100%;border-collapse:collapse;font-size:13px}
.ledger th{font-family:var(--mono);font-size:9.5px;letter-spacing:1.1px;text-transform:uppercase;color:var(--ink-faint);text-align:left;padding:11px 8px;border-bottom:1px solid var(--line);white-space:nowrap;position:sticky;top:0;background:var(--surface2);z-index:1;font-weight:600}
.ledger td{border-bottom:1px solid var(--line);padding:6px 8px;vertical-align:middle}
.ledger tr.dom td{background:var(--dom)}
.ledger tr.hol td{background:var(--hol)}
.ledger tr.inc td{background:var(--red-tint)}
.ledger tr.okc td{background:var(--green-tint)}
.ledger tbody tr:not(.inc):not(.hol):not(.dom):not(.okc):hover td{background:var(--surface2)}
.tin{width:58px;border:1px solid var(--line);background:var(--surface);border-radius:7px;padding:6px 4px;font-size:12.5px;text-align:center;color:var(--ink);transition:border-color .14s,box-shadow .14s}
.tin:focus{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
.tin:disabled{background:var(--surface2);color:var(--ink-faint)}
.num{font-family:var(--mono);font-variant-numeric:tabular-nums;white-space:nowrap}
.pos{color:var(--green);font-weight:600}.neg{color:var(--red);font-weight:600}
.hero-num{font-family:var(--disp);font-variant-numeric:tabular-nums;font-weight:600;letter-spacing:-1.2px;line-height:1}

.chip{display:inline-flex;align-items:center;gap:5px;font-family:var(--mono);font-size:10.5px;letter-spacing:.3px;padding:5px 11px;border-radius:8px;border:1px solid var(--line);color:var(--ink-soft);background:var(--surface2);font-weight:500}
.chip.red{border-color:transparent;color:var(--red);background:var(--red-tint)}
.chip.grn{border-color:transparent;color:var(--green);background:var(--green-tint)}

.banner{display:flex;gap:12px;align-items:flex-start;border:1px solid var(--red);border-left:3px solid var(--red);background:var(--red-tint);border-radius:11px;padding:13px 16px;margin-top:16px;font-size:13.5px;color:var(--ink)}
.banner.grn{border-color:var(--green);border-left-color:var(--green);background:var(--green-tint)}
.banner.info{border-color:var(--accent);border-left-color:var(--accent);background:var(--accent-soft)}
.prog{height:6px;border-radius:999px;background:var(--surface3);margin-top:9px;overflow:hidden;max-width:340px}
.prog-fill{height:100%;background:linear-gradient(90deg,var(--accent),var(--accent2));border-radius:999px;transition:width .3s}

.thumb{width:92px;height:66px;object-fit:cover;border:1px solid var(--line);border-radius:10px;cursor:pointer;transition:transform .14s,box-shadow .14s}
.thumb:hover{transform:scale(1.04);box-shadow:var(--shadow)}
.fotos-view img{width:100%;border:1px solid var(--line);border-radius:11px;margin-top:10px}

.steps{display:flex;gap:8px;margin-top:20px}
.step{flex:1;padding:12px 14px;font-family:var(--body);font-size:11.5px;font-weight:600;color:var(--ink-faint);background:var(--surface);border:1px solid var(--line);border-radius:11px;display:flex;align-items:center;gap:8px;transition:background .2s,color .2s,border-color .2s}
.step .stepn{font-family:var(--mono);font-size:11px;width:20px;height:20px;border-radius:6px;background:var(--surface3);color:var(--ink-soft);display:flex;align-items:center;justify-content:center;flex-shrink:0;font-weight:600}
.step.on{background:var(--accent);color:#fff;border-color:var(--accent)}
.step.on .stepn{background:rgba(255,255,255,.25);color:#fff}
.step.done{background:var(--accent-soft);color:var(--accent-ink);border-color:transparent}
.step.done .stepn{background:var(--accent);color:#fff}
@media(max-width:760px){.steps{flex-wrap:wrap}.step{flex:1 1 40%}}

.empty{padding:48px 20px;text-align:center;color:var(--ink-faint)}
.empty svg{opacity:.4;margin-bottom:10px}
.empty p{margin:6px 0 10px}
.list-row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 4px;border-bottom:1px solid var(--line);flex-wrap:wrap}
.fer-tag{display:inline-flex;align-items:center;gap:7px;border:1px solid var(--line);background:var(--surface2);border-radius:9px;padding:6px 11px;font-size:12.5px}
.mini-x{background:none;border:none;cursor:pointer;color:var(--ink-faint);padding:0;display:inline-flex;transition:color .12s}
.mini-x:hover{color:var(--red)}
.tblwrap{overflow-x:auto;margin-top:16px;max-height:62vh;overflow-y:auto;border:1px solid var(--line);border-radius:var(--rad-s);background:var(--surface)}
.foot{margin-top:52px;padding-top:20px;border-top:1px solid var(--line);font-family:var(--mono);font-size:10px;letter-spacing:1.2px;text-transform:uppercase;color:var(--ink-faint);display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px}

.gav{border:1px solid var(--line);border-radius:var(--rad-s);margin-top:12px;background:var(--surface);overflow:hidden;box-shadow:var(--shadow-sm);transition:box-shadow .18s,border-color .18s}
.gav:hover{box-shadow:var(--shadow);border-color:var(--line-strong)}
.gav-head{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:16px 18px;cursor:pointer;transition:background .14s}
.gav-head:hover{background:var(--surface2)}
.gav-head strong{font-family:var(--disp);font-size:17px;font-weight:600;letter-spacing:-.2px}
.gav-body{padding:16px 18px;border-top:1px solid var(--line);background:var(--surface2)}
.func-row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:13px 2px;border-bottom:1px solid var(--line);flex-wrap:wrap}
.func-row:last-child{border-bottom:none}
.func-row strong{font-weight:600}

.minicalc{margin:12px 0;padding:14px;background:var(--surface2);border:1px solid var(--line);border-radius:var(--rad-s);max-width:290px}
.mc-tela{background:var(--surface);border:1px solid var(--line);border-radius:9px;padding:11px 13px;text-align:right;font-family:var(--mono);font-size:22px;font-weight:600;color:var(--ink);margin-bottom:10px;overflow:hidden;white-space:nowrap}
.mc-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.mc-btn{border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:8px;padding:12px 0;font-size:15px;font-weight:600;cursor:pointer;font-family:var(--body);transition:background .12s,border-color .12s,transform .1s}
.mc-btn:hover{background:var(--surface3)}
.mc-btn:active{background:var(--accent-soft);transform:scale(.97)}
.mc-op{color:var(--accent-ink);border-color:var(--accent-soft)}
.mc-op:hover{background:var(--accent-soft)}
.mc-fn{color:var(--ink-soft)}
.mc-eq{background:var(--accent);color:#fff;border-color:var(--accent);grid-row:span 2}
.mc-eq:hover{background:var(--accent2)}

.searchbar{display:flex;align-items:center;gap:10px;border:1px solid var(--line);border-radius:11px;padding:10px 14px;background:var(--surface);margin-top:14px;transition:border-color .14s,box-shadow .14s}
.searchbar:focus-within{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
.searchbar input{flex:1;border:none;background:transparent;color:var(--ink);font-size:14px;font-family:inherit;outline:none;min-width:0}
.searchbar input::placeholder{color:var(--ink-faint)}

.stat{padding:6px 4px}
.stat .hero-num{font-size:32px;margin-top:8px}
.stat .sub{font-size:12px;color:var(--ink-faint);margin-top:5px}

.modal-bg{position:fixed;inset:0;background:rgba(15,20,26,.55);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;z-index:50;padding:20px;animation:fade .18s ease}
@keyframes fade{from{opacity:0}to{opacity:1}}
.modal{background:var(--surface);border:1px solid var(--line);border-radius:16px;box-shadow:var(--shadow-lg);padding:24px 26px;max-width:460px;width:100%;animation:pop .22s cubic-bezier(.2,1.4,.4,1)}
.modal h3{font-family:var(--disp);font-size:22px;font-weight:600;margin:6px 0 6px;letter-spacing:-.3px}
.modal p{margin:0 0 22px;font-size:14.5px;color:var(--ink-soft);line-height:1.55}

@keyframes spin{to{transform:rotate(360deg)}}

.cp-app.dark{
  --bg:#0A0E14;
  --surface:#121822;
  --surface2:#1A2130;
  --surface3:#232B3B;
  --ink:#EAEEF3;
  --ink-soft:#9AA5B4;
  --ink-faint:#6B7686;
  --line:#242D3E;
  --line-strong:#333D51;
  --nav:#050505;
  --nav2:#0F0F0F;
  --nav-ink:#D0D0D0;
  --nav-soft:#777777;
  --nav-line:#1A1A1A;
  --accent:#D4B96A;
  --accent2:#B89A4A;
  --accent-soft:#2A2412;
  --accent-ink:#E8D8A0;
  --accent-glow:rgba(212,185,106,.4);
  --red:#E56B60;--red-tint:#2F1E1B;
  --green:#3CAA79;--green-tint:#12291E;
  --hol:#2E2919;
  --dom:#151C28;
  --shadow-sm:0 1px 2px rgba(0,0,0,.4);
  --shadow:0 2px 4px rgba(0,0,0,.3),0 14px 34px -12px rgba(0,0,0,.65);
  --shadow-lg:0 26px 60px -18px rgba(0,0,0,.8);
  --bg-a:rgba(10,14,20,.86);
}

/* Auto-collapse sidebar to icon rail on mid widths, without needing React state */
@media(max-width:1180px) and (min-width:841px){
  .shell{grid-template-columns:72px 1fr !important}
  .side{padding:18px 8px 16px}
  .brand-txt,.logo-name{opacity:0;width:0;pointer-events:none;white-space:nowrap;overflow:hidden}
  .side-top{justify-content:center}
  .side-toggle{display:none}
  .acct{justify-content:center;padding:9px 0;border-color:transparent}
  .acct-name,.acct-caret{display:none}
  .nav-sector-lbl{height:0;padding:0;opacity:0;overflow:hidden}
  .nav-sector + .nav-sector{margin-top:10px;padding-top:10px}
  .nav-item{justify-content:center;padding:11px 0}
  .nav-item .txt{opacity:0;width:0;position:absolute;overflow:hidden}
  .nav-item .lockic{display:none}
  .nav-item.on::before{left:-8px}
  .main{padding:0 28px 80px}
  .main-head{margin:0 -28px 0;padding:24px 28px 16px}
  .main-head h2{font-size:26px}
}

@media(max-width:840px){
  .shell{grid-template-columns:1fr !important}
  .side{position:sticky;top:0;height:auto;flex-direction:row;flex-wrap:nowrap;gap:4px;align-items:center;padding:10px 12px;z-index:31;overflow-x:auto;overflow-y:hidden;border-right:none;border-bottom:1px solid var(--nav-line)}
  .side::-webkit-scrollbar{height:0}
  .side-top{padding:0 6px 0 2px;flex-shrink:0}
  .side-top .logo-name,.side-top .side-toggle,.brand-txt{display:none}
  .acct{display:none}
  .nav-list{flex-direction:row;gap:4px;margin:0;flex:1;overflow-x:auto;overflow-y:hidden}
  .nav-list::-webkit-scrollbar{height:0}
  .nav-sector{flex-direction:row;gap:4px}
  .nav-sector + .nav-sector{border-top:none;padding-top:0;margin-top:0;border-left:1px solid var(--nav-line);padding-left:6px;margin-left:2px}
  .nav-sector-lbl{display:none}
  .nav-item{width:auto;padding:9px 12px;white-space:nowrap;flex-shrink:0;font-size:13px}
  .nav-item .txt{position:static;width:auto;opacity:1;overflow:visible}
  .nav-item.on::before{display:none}
  .nav-item .lockic{display:none}
  .side-foot{margin:0 0 0 auto;border-top:none;padding:0;flex-shrink:0;display:none}
  .main{padding:0 16px 80px}
  .main-head{margin:0 -16px 0;padding:18px 16px 12px;gap:10px}
  .main-head h2{font-size:22px}
  .main-head .sub{font-size:12.5px}
  .cp-wrap{padding:24px 14px 80px}
}

@media(max-width:520px){
  .main{padding:0 12px 72px}
  .main-head{margin:0 -12px 0;padding:16px 12px 10px}
  .main-head h2{font-size:20px}
  .card{padding:14px}
  .btn{padding:8px 12px;font-size:13px}
}

/* ---- Accessibility: stronger keyboard focus ---- */
.btn:focus-visible,.tab:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible,
.nav-item:focus-visible,.side-toggle:focus-visible,.acct:focus-visible,.mini-x:focus-visible,
.mc-btn:focus-visible,.thumb:focus-visible,.gav-head:focus-visible{
  outline:2px solid var(--accent);
  outline-offset:2px;
  box-shadow:0 0 0 4px var(--accent-soft);
  border-radius:10px;
}
.side .nav-item:focus-visible,.side .side-toggle:focus-visible,.side .acct:focus-visible{
  outline-color:#fff;
  box-shadow:0 0 0 3px rgba(255,255,255,.18);
}
.nav-item.locked:focus-visible{outline-color:var(--nav-soft);box-shadow:none}
.skip-link{position:absolute;left:-9999px;top:0;background:var(--accent);color:#fff;padding:8px 14px;border-radius:0 0 10px 0;font-weight:600;z-index:100}
.skip-link:focus{left:0}

/* ---- Refined responsive stacking ---- */
@media(max-width:960px){
  .card{padding:20px 22px}
  .hero-num{font-size:28px !important}
  .stat .hero-num{font-size:28px}
  .main-head{align-items:flex-start}
  .main-head h2{font-size:24px}
  .list-row{flex-direction:column;align-items:stretch}
  .list-row > *{width:100%}
  .func-row{flex-direction:column;align-items:stretch}
}
@media(max-width:640px){
  .card{padding:16px;margin-top:14px}
  .card h2{font-size:18px}
  .hero-num,.stat .hero-num{font-size:24px !important}
  .steps{gap:6px}
  .step{flex:1 1 100%;padding:10px 12px;font-size:11px}
  .banner{padding:11px 13px;font-size:13px}
  .searchbar{padding:9px 12px}
  .ledger{font-size:12px}
  .ledger th,.ledger td{padding:8px 6px}
  .main-head h2{font-size:19px;letter-spacing:-.3px}
  .main-head .sub{font-size:12px}
  .main-head{padding-bottom:12px}
  .modal{padding:20px;border-radius:14px}
  .modal h3{font-size:19px}
  .prog{max-width:100%}
  .minicalc{max-width:100%}
}
@media(max-width:420px){
  .main{padding:0 10px 68px}
  .main-head{margin:0 -10px 0;padding:14px 10px 10px}
  .card{padding:14px 12px}
  .btn.sm{padding:6px 10px;font-size:11.5px}
  .chip{font-size:10px;padding:4px 9px}
  .stamp{font-size:11px;padding:5px 10px}
  .fer-tag{font-size:11.5px;padding:5px 9px}
  .tblwrap{max-height:56vh}
}

@media(prefers-reduced-motion:reduce){
  *,*::before,*::after{animation-duration:.001ms !important;transition-duration:.001ms !important}
}
`;
