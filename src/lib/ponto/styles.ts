export const PONTO_CSS = `
:root{
  --bg:#E7E4DC; --surface:#FCFBF8; --surface2:#F3F1EA;
  --ink:#23272E; --ink-soft:#5D6157; --line:#D8D4C8;
  --red:#B5342A; --red-tint:#FAEDEA; --green:#2F6B4F; --green-tint:#EAF2ED;
  --hol:#F3EEDF; --dom:#EDEBE3;
  --mono:ui-monospace,'SF Mono','Cascadia Mono',Consolas,'Liberation Mono',monospace;
  --rad:12px;--rad-s:9px;--shadow:0 1px 2px rgba(28,32,40,.05),0 8px 24px rgba(28,32,40,.07);--bg-a:rgba(231,228,220,.85);
}
.cp-app *{box-sizing:border-box}
.cp-app{min-height:100vh;background:var(--bg);color:var(--ink);font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;font-size:14px;line-height:1.45}
.cp-wrap{max-width:1180px;margin:0 auto;padding:0 20px 80px}
.cp-top{position:sticky;top:0;z-index:30;background:var(--bg-a);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border-bottom:2px solid var(--ink);margin:0 -20px;padding:16px 20px 12px;display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap}
.cp-brand{display:flex;flex-direction:column;gap:2px}
.cp-brand h1{margin:0;font-size:21px;font-weight:800;letter-spacing:-0.3px}
.cp-app .lbl{font-family:var(--mono);font-size:10.5px;letter-spacing:1.6px;text-transform:uppercase;color:var(--ink-soft)}
.cp-app .tabs{display:flex;gap:3px;background:var(--surface2);border:1px solid var(--line);border-radius:12px;padding:4px;align-items:center}
.cp-app .tab{font-family:var(--mono);font-size:11.5px;letter-spacing:1.2px;text-transform:uppercase;padding:8px 14px;border:1px solid transparent;background:transparent;color:var(--ink-soft);cursor:pointer;border-radius:9px;transition:color .12s,background .12s}
.cp-app .tab:hover{color:var(--ink)}
.cp-app .tab.on{background:var(--ink);color:var(--surface);border-color:var(--ink)}
.cp-app .card{background:var(--surface);border:1px solid var(--line);border-radius:var(--rad);box-shadow:var(--shadow);padding:20px 22px;margin-top:18px;transition:background .2s,border-color .2s}
.cp-app .card h2{margin:0 0 4px;font-size:16px;font-weight:800;letter-spacing:-0.2px}
.cp-app .hr{border:none;border-top:1px solid var(--line);margin:14px 0}
.cp-app .btn{display:inline-flex;align-items:center;gap:7px;font-family:var(--mono);font-size:11.5px;letter-spacing:1px;text-transform:uppercase;padding:10px 16px;border-radius:9px;border:1px solid var(--ink);background:var(--ink);color:var(--surface);cursor:pointer;transition:transform .12s,box-shadow .12s,opacity .12s}
.cp-app .btn:hover{opacity:.95;transform:translateY(-1px);box-shadow:0 3px 12px rgba(0,0,0,.16)}
.cp-app .btn:active{transform:translateY(0);box-shadow:none}
.cp-app .btn:disabled{opacity:.38;cursor:not-allowed}
.cp-app .btn.ghost{background:transparent;color:var(--ink)}
.cp-app .btn.red{background:var(--red);border-color:var(--red)}
.cp-app .btn.green{background:var(--green);border-color:var(--green)}
.cp-app .btn.sm{padding:6px 10px;font-size:10.5px}
.cp-app .btn:focus-visible,.cp-app .tab:focus-visible,.cp-app input:focus-visible,.cp-app select:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
.cp-app .fld{display:flex;flex-direction:column;gap:5px}
.cp-app .fld input,.cp-app .fld select{border:1px solid var(--line);background:var(--surface);border-radius:9px;padding:9px 11px;font-size:14px;color:var(--ink);font-family:inherit;transition:border-color .12s}
.cp-app .fld input:focus,.cp-app .fld select:focus{border-color:var(--ink)}
.cp-app .fld input.mono,.cp-app .tin{font-family:var(--mono)}
.cp-app .grid{display:grid;gap:14px}
.cp-app .g2{grid-template-columns:repeat(2,1fr)}.cp-app .g3{grid-template-columns:repeat(3,1fr)}.cp-app .g4{grid-template-columns:repeat(4,1fr)}
@media(max-width:760px){.cp-app .g2,.cp-app .g3,.cp-app .g4{grid-template-columns:1fr 1fr}}
.cp-app .stamp{display:inline-block;font-family:var(--mono);font-size:11px;letter-spacing:2px;text-transform:uppercase;padding:7px 14px;border:2.5px double var(--red);color:var(--red);border-radius:4px;transform:rotate(-2deg);background:transparent;font-weight:700}
.cp-app .stamp.green{border-color:var(--green);color:var(--green)}
.cp-app .stamp.big{font-size:15px;padding:12px 22px;animation:carimbar .28s cubic-bezier(.2,1.6,.4,1)}
@keyframes carimbar{0%{transform:rotate(-2deg) scale(2.1);opacity:0}100%{transform:rotate(-2deg) scale(1);opacity:1}}
@media(prefers-reduced-motion:reduce){.cp-app .stamp.big{animation:none}}
.cp-app .ledger{width:100%;border-collapse:collapse;font-size:13px}
.cp-app .ledger th{font-family:var(--mono);font-size:10px;letter-spacing:1.2px;text-transform:uppercase;color:var(--ink-soft);text-align:left;padding:8px 6px;border-bottom:2px solid var(--ink);white-space:nowrap;position:sticky;top:0;background:var(--surface)}
.cp-app .ledger td{border-bottom:1px solid var(--line);padding:5px 6px;vertical-align:middle}
.cp-app .ledger tr.dom td{background:var(--dom)}
.cp-app .ledger tr.hol td{background:var(--hol)}
.cp-app .ledger tr.inc td{background:var(--red-tint)}
.cp-app .ledger tr.okc td{background:var(--green-tint)}
.cp-app .tin{width:58px;border:1px solid var(--line);background:var(--surface);border-radius:7px;padding:5px 4px;font-size:12.5px;text-align:center;color:var(--ink);transition:border-color .12s}
.cp-app .tin:focus{border-color:var(--ink)}
.cp-app .tin:disabled{background:var(--surface2);color:var(--ink-soft)}
.cp-app .num{font-family:var(--mono);font-variant-numeric:tabular-nums;white-space:nowrap}
.cp-app .pos{color:var(--green);font-weight:600}.cp-app .neg{color:var(--red);font-weight:600}
.cp-app .chip{display:inline-block;font-family:var(--mono);font-size:10px;letter-spacing:.6px;padding:3px 10px;border-radius:999px;border:1px solid var(--line);color:var(--ink-soft);background:var(--surface)}
.cp-app .chip.red{border-color:var(--red);color:var(--red);background:transparent}
.cp-app .chip.grn{border-color:var(--green);color:var(--green)}
.cp-app .banner{display:flex;gap:10px;align-items:flex-start;border:1.5px solid var(--red);background:var(--red-tint);border-radius:3px;padding:12px 14px;margin-top:14px}
.cp-app .banner.grn{border-color:var(--green);background:var(--green-tint)}
.cp-app .thumb{width:88px;height:64px;object-fit:cover;border:1px solid var(--line);border-radius:8px;cursor:pointer}
.cp-app .fotos-view img{width:100%;border:1px solid var(--line);border-radius:3px;margin-top:10px}
.cp-app .steps{display:flex;gap:0;margin-top:16px;border:1px solid var(--line);border-radius:var(--rad-s);overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.04)}
.cp-app .step{flex:1;padding:9px 12px;font-family:var(--mono);font-size:10.5px;letter-spacing:1px;text-transform:uppercase;color:var(--ink-soft);background:var(--surface2);border-right:1px solid var(--line)}
.cp-app .step:last-child{border-right:none}
.cp-app .step.on{background:var(--ink);color:var(--surface)}
.cp-app .step.done{background:var(--green-tint);color:var(--green)}
.cp-app .empty{padding:36px 20px;text-align:center;color:var(--ink-soft)}
.cp-app .list-row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 4px;border-bottom:1px solid var(--line);flex-wrap:wrap}
.cp-app .fer-tag{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);background:var(--surface2);border-radius:8px;padding:4px 8px;font-size:12px}
.cp-app .mini-x{background:none;border:none;cursor:pointer;color:var(--ink-soft);padding:0;display:inline-flex}
.cp-app .mini-x:hover{color:var(--red)}
.cp-app .tblwrap{overflow-x:auto;margin-top:12px;max-height:62vh;overflow-y:auto;border:1px solid var(--line);border-radius:var(--rad-s)}
.cp-app .ledger tbody tr:not(.inc):not(.hol):not(.dom):not(.okc):hover td{background:var(--surface2)}
.cp-app .foot{margin-top:40px;padding-top:14px;border-top:1px solid var(--line);font-family:var(--mono);font-size:10.5px;letter-spacing:1px;text-transform:uppercase;color:var(--ink-soft);display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px}
.cp-app.dark{--bg:#15181D;--surface:#1F242B;--surface2:#272D35;--ink:#E9E6DC;--ink-soft:#9AA093;--line:#3B4149;--red:#E0604F;--red-tint:#3B2724;--green:#5CAB82;--green-tint:#223428;--hol:#33301F;--dom:#22262D;--shadow:0 1px 2px rgba(0,0,0,.45),0 10px 30px rgba(0,0,0,.4);--bg-a:rgba(21,24,29,.82)}
.cp-app .theme-btn{display:inline-flex;align-items:center;justify-content:center;border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:9px;padding:8px 11px;cursor:pointer;transition:border-color .12s}
.cp-app .theme-btn:hover{border-color:var(--ink)}
.cp-app .gav{border:1px solid var(--line);border-radius:var(--rad-s);margin-top:10px;background:var(--surface);overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.05);transition:box-shadow .15s}
.cp-app .gav-head{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 14px;cursor:pointer;background:var(--surface2);transition:background .12s}
.cp-app .gav-head:hover{background:var(--surface)}
.cp-app .gav-body{padding:12px 14px;border-top:1px solid var(--line)}
.cp-app .func-row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 2px;border-bottom:1px dashed var(--line);flex-wrap:wrap}
.cp-app .func-row:last-child{border-bottom:none}
.cp-app .modal-bg{position:fixed;inset:0;background:rgba(18,20,24,.55);backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;z-index:50;padding:20px}
.cp-app .modal{background:var(--surface);border:1px solid var(--line);border-top:3px solid var(--red);border-radius:14px;box-shadow:var(--shadow);padding:20px 22px;max-width:430px;width:100%}
.cp-app .modal p{margin:8px 0 18px;font-size:14.5px}
@keyframes spin{to{transform:rotate(360deg)}}
`;
