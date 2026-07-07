export const PONTO_CSS = `
:root{
  --bg:#EDEAE1;
  --bg-tex:radial-gradient(1200px 800px at 10% -10%, #F2EFE6 0%, transparent 60%),
           radial-gradient(900px 700px at 100% 0%, #E6E2D6 0%, transparent 55%),
           #EDEAE1;
  --surface:#FDFCF8;
  --surface2:#F4F1E8;
  --ink:#1B1E24;
  --ink-soft:#6B6E64;
  --line:#D4CFC0;
  --line-strong:#B8B2A0;
  --red:#A8321F;
  --red-tint:#F6E7E2;
  --green:#2C6349;
  --green-tint:#E6EEE8;
  --gold:#8A6D2B;
  --hol:#F1E8CC;
  --dom:#EAE6D8;
  --sans:'Inter',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;
  --serif:'Instrument Serif',ui-serif,Georgia,'Times New Roman',serif;
  --mono:'JetBrains Mono',ui-monospace,'SF Mono','Cascadia Mono',Consolas,monospace;
  --rad:14px;--rad-s:10px;
  --shadow:0 1px 0 rgba(28,32,40,.02), 0 1px 2px rgba(28,32,40,.04), 0 10px 30px -18px rgba(28,32,40,.18);
  --shadow-lift:0 2px 4px rgba(28,32,40,.05), 0 20px 40px -22px rgba(28,32,40,.25);
  --bg-a:rgba(237,234,225,.82);
}
.cp-app *{box-sizing:border-box}
.cp-app{min-height:100vh;background:var(--bg);background-image:var(--bg-tex);color:var(--ink);font-family:var(--sans);font-size:14px;line-height:1.5;font-feature-settings:"ss01","cv11";-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
.cp-wrap{max-width:1200px;margin:0 auto;padding:0 24px 96px}

.cp-top{position:sticky;top:0;z-index:30;background:var(--bg-a);backdrop-filter:blur(14px) saturate(1.2);-webkit-backdrop-filter:blur(14px) saturate(1.2);border-bottom:1px solid var(--line-strong);margin:0 -24px;padding:22px 24px 18px;display:flex;align-items:flex-end;justify-content:space-between;gap:20px;flex-wrap:wrap}
.cp-brand{display:flex;flex-direction:column;gap:4px}
.cp-brand h1{margin:0;font-family:var(--serif);font-size:34px;font-weight:400;letter-spacing:-0.5px;line-height:1;font-style:italic}
.cp-app .lbl{font-family:var(--mono);font-size:10px;letter-spacing:1.8px;text-transform:uppercase;color:var(--ink-soft);font-weight:500}

.cp-app .tabs{display:flex;gap:2px;background:var(--surface2);border:1px solid var(--line);border-radius:12px;padding:4px;align-items:center;box-shadow:inset 0 1px 0 rgba(255,255,255,.5)}
.cp-app .tab{font-family:var(--mono);font-size:11px;letter-spacing:1.2px;text-transform:uppercase;padding:9px 15px;border:1px solid transparent;background:transparent;color:var(--ink-soft);cursor:pointer;border-radius:9px;transition:color .15s,background .15s;font-weight:500}
.cp-app .tab:hover{color:var(--ink)}
.cp-app .tab.on{background:var(--ink);color:var(--surface);border-color:var(--ink);box-shadow:0 1px 2px rgba(0,0,0,.15)}

.cp-app .card{background:var(--surface);border:1px solid var(--line);border-radius:var(--rad);box-shadow:var(--shadow);padding:26px 28px;margin-top:22px;transition:box-shadow .2s,border-color .2s}
.cp-app .card:hover{box-shadow:var(--shadow-lift)}
.cp-app .card h2{margin:0 0 6px;font-family:var(--serif);font-size:24px;font-weight:400;letter-spacing:-0.3px;line-height:1.15}
.cp-app .hr{border:none;border-top:1px solid var(--line);margin:18px 0}

.cp-app .btn{display:inline-flex;align-items:center;gap:8px;font-family:var(--mono);font-size:11px;letter-spacing:1.1px;text-transform:uppercase;padding:11px 18px;border-radius:9px;border:1px solid var(--ink);background:var(--ink);color:var(--surface);cursor:pointer;transition:transform .12s,box-shadow .15s,opacity .12s,background .15s;font-weight:500}
.cp-app .btn:hover{transform:translateY(-1px);box-shadow:0 6px 16px -6px rgba(0,0,0,.3)}
.cp-app .btn:active{transform:translateY(0);box-shadow:none}
.cp-app .btn:disabled{opacity:.38;cursor:not-allowed;transform:none;box-shadow:none}
.cp-app .btn.ghost{background:transparent;color:var(--ink)}
.cp-app .btn.ghost:hover{background:var(--surface2)}
.cp-app .btn.red{background:var(--red);border-color:var(--red)}
.cp-app .btn.green{background:var(--green);border-color:var(--green)}
.cp-app .btn.sm{padding:7px 11px;font-size:10px;letter-spacing:.9px}
.cp-app .btn:focus-visible,.cp-app .tab:focus-visible,.cp-app input:focus-visible,.cp-app select:focus-visible{outline:2px solid var(--ink);outline-offset:2px}

.cp-app .fld{display:flex;flex-direction:column;gap:6px}
.cp-app .fld input,.cp-app .fld select{border:1px solid var(--line);background:var(--surface);border-radius:9px;padding:10px 12px;font-size:14px;color:var(--ink);font-family:inherit;transition:border-color .15s,box-shadow .15s}
.cp-app .fld input:hover,.cp-app .fld select:hover{border-color:var(--line-strong)}
.cp-app .fld input:focus,.cp-app .fld select:focus{border-color:var(--ink);box-shadow:0 0 0 3px rgba(27,30,36,.08)}
.cp-app .fld input.mono,.cp-app .tin{font-family:var(--mono);font-variant-numeric:tabular-nums}

.cp-app .grid{display:grid;gap:16px}
.cp-app .g2{grid-template-columns:repeat(2,1fr)}.cp-app .g3{grid-template-columns:repeat(3,1fr)}.cp-app .g4{grid-template-columns:repeat(4,1fr)}
@media(max-width:760px){.cp-app .g2,.cp-app .g3,.cp-app .g4{grid-template-columns:1fr 1fr}}

.cp-app .stamp{display:inline-block;font-family:var(--mono);font-size:11px;letter-spacing:2.2px;text-transform:uppercase;padding:8px 15px;border:2.5px double var(--red);color:var(--red);border-radius:4px;transform:rotate(-2deg);background:transparent;font-weight:600}
.cp-app .stamp.green{border-color:var(--green);color:var(--green)}
.cp-app .stamp.big{font-size:15px;padding:13px 24px;animation:carimbar .32s cubic-bezier(.2,1.6,.4,1)}
@keyframes carimbar{0%{transform:rotate(-2deg) scale(2.2);opacity:0}100%{transform:rotate(-2deg) scale(1);opacity:1}}
@media(prefers-reduced-motion:reduce){.cp-app .stamp.big{animation:none}}

.cp-app .ledger{width:100%;border-collapse:collapse;font-size:13px}
.cp-app .ledger th{font-family:var(--mono);font-size:9.5px;letter-spacing:1.4px;text-transform:uppercase;color:var(--ink-soft);text-align:left;padding:10px 8px;border-bottom:2px solid var(--ink);white-space:nowrap;position:sticky;top:0;background:var(--surface);font-weight:500}
.cp-app .ledger td{border-bottom:1px solid var(--line);padding:6px 8px;vertical-align:middle}
.cp-app .ledger tr.dom td{background:var(--dom)}
.cp-app .ledger tr.hol td{background:var(--hol)}
.cp-app .ledger tr.inc td{background:var(--red-tint)}
.cp-app .ledger tr.okc td{background:var(--green-tint)}
.cp-app .ledger tbody tr:not(.inc):not(.hol):not(.dom):not(.okc):hover td{background:var(--surface2)}

.cp-app .tin{width:60px;border:1px solid var(--line);background:var(--surface);border-radius:7px;padding:6px 4px;font-size:12.5px;text-align:center;color:var(--ink);transition:border-color .12s,box-shadow .12s}
.cp-app .tin:focus{border-color:var(--ink);box-shadow:0 0 0 2px rgba(27,30,36,.1)}
.cp-app .tin:disabled{background:var(--surface2);color:var(--ink-soft)}
.cp-app .num{font-family:var(--mono);font-variant-numeric:tabular-nums;white-space:nowrap}
.cp-app .pos{color:var(--green);font-weight:600}.cp-app .neg{color:var(--red);font-weight:600}

.cp-app .chip{display:inline-block;font-family:var(--mono);font-size:10px;letter-spacing:.7px;padding:4px 11px;border-radius:999px;border:1px solid var(--line);color:var(--ink-soft);background:var(--surface);font-weight:500}
.cp-app .chip.red{border-color:var(--red);color:var(--red);background:var(--red-tint)}
.cp-app .chip.grn{border-color:var(--green);color:var(--green);background:var(--green-tint)}

.cp-app .banner{display:flex;gap:12px;align-items:flex-start;border:1px solid var(--red);background:var(--red-tint);border-left:3px solid var(--red);border-radius:6px;padding:14px 16px;margin-top:16px}
.cp-app .banner.grn{border-color:var(--green);background:var(--green-tint);border-left-color:var(--green)}

.cp-app .thumb{width:92px;height:68px;object-fit:cover;border:1px solid var(--line);border-radius:8px;cursor:pointer;transition:transform .15s,box-shadow .15s}
.cp-app .thumb:hover{transform:scale(1.03);box-shadow:0 4px 12px rgba(0,0,0,.12)}
.cp-app .fotos-view img{width:100%;border:1px solid var(--line);border-radius:6px;margin-top:12px}

.cp-app .steps{display:flex;gap:0;margin-top:18px;border:1px solid var(--line);border-radius:var(--rad-s);overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.04)}
.cp-app .step{flex:1;padding:11px 14px;font-family:var(--mono);font-size:10px;letter-spacing:1.2px;text-transform:uppercase;color:var(--ink-soft);background:var(--surface2);border-right:1px solid var(--line);font-weight:500;position:relative}
.cp-app .step:last-child{border-right:none}
.cp-app .step.on{background:var(--ink);color:var(--surface)}
.cp-app .step.done{background:var(--green-tint);color:var(--green)}

.cp-app .empty{padding:44px 20px;text-align:center;color:var(--ink-soft)}
.cp-app .empty p{font-family:var(--serif);font-size:18px;font-style:italic;margin-top:10px}

.cp-app .list-row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 6px;border-bottom:1px solid var(--line);flex-wrap:wrap}
.cp-app .fer-tag{display:inline-flex;align-items:center;gap:7px;border:1px solid var(--line);background:var(--surface2);border-radius:8px;padding:5px 10px;font-size:12.5px}
.cp-app .mini-x{background:none;border:none;cursor:pointer;color:var(--ink-soft);padding:0;display:inline-flex;transition:color .12s}
.cp-app .mini-x:hover{color:var(--red)}

.cp-app .tblwrap{overflow-x:auto;margin-top:14px;max-height:64vh;overflow-y:auto;border:1px solid var(--line);border-radius:var(--rad-s);background:var(--surface)}

.cp-app .foot{margin-top:56px;padding-top:18px;border-top:1px solid var(--line);font-family:var(--mono);font-size:10px;letter-spacing:1.2px;text-transform:uppercase;color:var(--ink-soft);display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px}

.cp-app.dark{
  --bg:#12151A;
  --bg-tex:radial-gradient(1200px 800px at 10% -10%, #1A1E24 0%, transparent 60%),
           radial-gradient(900px 700px at 100% 0%, #0F1216 0%, transparent 55%),
           #12151A;
  --surface:#1D2229;
  --surface2:#262C34;
  --ink:#EDE9DC;
  --ink-soft:#8E9285;
  --line:#353B44;
  --line-strong:#4A5058;
  --red:#DB6353;
  --red-tint:#3A2622;
  --green:#5FA985;
  --green-tint:#1F3129;
  --gold:#C9A455;
  --hol:#2E2A1C;
  --dom:#20242B;
  --shadow:0 1px 2px rgba(0,0,0,.35), 0 12px 32px -18px rgba(0,0,0,.6);
  --shadow-lift:0 2px 4px rgba(0,0,0,.4), 0 22px 44px -22px rgba(0,0,0,.75);
  --bg-a:rgba(18,21,26,.82);
}

.cp-app .theme-btn{display:inline-flex;align-items:center;justify-content:center;border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:9px;padding:9px 12px;cursor:pointer;transition:border-color .15s,background .15s}
.cp-app .theme-btn:hover{border-color:var(--ink);background:var(--surface2)}

.cp-app .gav{border:1px solid var(--line);border-radius:var(--rad-s);margin-top:12px;background:var(--surface);overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.05);transition:box-shadow .18s,border-color .18s}
.cp-app .gav:hover{border-color:var(--line-strong);box-shadow:var(--shadow)}
.cp-app .gav-head{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:14px 16px;cursor:pointer;background:linear-gradient(to bottom, var(--surface2), var(--surface));transition:background .15s}
.cp-app .gav-head:hover{background:var(--surface2)}
.cp-app .gav-head strong{font-family:var(--serif);font-size:19px;font-weight:400;letter-spacing:-0.2px}
.cp-app .gav-body{padding:14px 16px;border-top:1px solid var(--line);background:var(--surface)}

.cp-app .func-row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 2px;border-bottom:1px dashed var(--line);flex-wrap:wrap}
.cp-app .func-row:last-child{border-bottom:none}

.cp-app .modal-bg{position:fixed;inset:0;background:rgba(18,20,24,.5);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;z-index:50;padding:20px;animation:fadeIn .18s ease-out}
@keyframes fadeIn{from{opacity:0}to{opacity:1}}
.cp-app .modal{background:var(--surface);border:1px solid var(--line);border-top:3px solid var(--red);border-radius:14px;box-shadow:var(--shadow-lift);padding:24px 26px;max-width:450px;width:100%;animation:popIn .22s cubic-bezier(.2,1.4,.4,1)}
@keyframes popIn{from{transform:translateY(8px) scale(.98);opacity:0}to{transform:none;opacity:1}}
.cp-app .modal h3{margin:0 0 4px;font-family:var(--serif);font-size:22px;font-weight:400;letter-spacing:-0.2px}
.cp-app .modal p{margin:8px 0 20px;font-size:14.5px;line-height:1.55}

@keyframes spin{to{transform:rotate(360deg)}}
`;
