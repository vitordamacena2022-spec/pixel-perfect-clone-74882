export const PONTO_CSS = `
:root{
  /* O navegador precisa saber em que tema está para pintar o que NÃO é nosso:
     a lista que abre num <select>, a barra de rolagem, o seletor de data. Sem
     isto ele desenha o popup com as cores do tema claro; o fundo escuro vinha
     do nosso CSS e o texto continuava escuro — as opções ficavam ilegíveis. */
  color-scheme:light;

  /* ============================================================
     BARTH RIBEIRO RH — DESIGN SYSTEM
     Uso profissional 3h+/dia. Foco na grade de apuração.
     ============================================================ */

  /* Superfícies (light) */
  --bg:#F4F5F7;
  --surface:#FFFFFF;
  --surface2:#F7F8FA;
  --surface3:#EEF0F3;
  --zebra:#FAFAF7;                /* zebra da grade, muito sutil */

  /* Tinta */
  --ink:#0F1720;
  --ink-soft:#4B5563;
  --ink-faint:#8A93A0;
  --line:#E3E6EB;
  --line-strong:#C9CED6;
  --sep:#EEEAE0;                  /* separador vertical entre blocos */

  /* Sidebar (nav) */
  --nav:#0A0A0A;
  --nav2:#141414;
  --nav-ink:#E0E0E0;
  --nav-soft:#888888;
  --nav-line:#222222;

  /* Dourado — DOIS papéis */
  --gold-bright:#C5A04C;          /* DECORATIVO: barra ativa, foco, logo, badge feriado, progresso */
  --gold-bright-2:#A07D2F;
  --gold-soft:#F8F3E6;
  --gold-glow:rgba(197,160,76,.28);
  --gold-ink:#8A6D2B;             /* para textos discretos sobre gold-soft */

  --btn-bg:#7A5E22;               /* CTA claro: bronze escuro */
  --btn-bg-hover:#5F4818;
  --btn-fg:#FFFFFF;

  /* Link / texto clicável — verde-razão (contábil) */
  --link:#1F6F53;
  --link-hover:#164F3B;

  /* Saldos / status */
  --red:#B4342A;      --red-tint:#FBEAE7;
  --green:#207A55;    --green-tint:#E4F1EA;
  --amber:#B7791F;    --amber-tint:#FBF3DD;

  /* Feriado / domingo */
  --hol:#FBF3DD;
  --hol-ink:#7A5E22;
  --dom:#EEF0F3;

  /* Tipografia */
  --disp:'Fraunces',Georgia,serif;
  --body:'Inter',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;
  --mono:'JetBrains Mono',ui-monospace,'SF Mono','Cascadia Mono',Consolas,monospace;

  --rad:14px; --rad-s:10px; --rad-xs:7px;
  --shadow-sm:0 1px 2px rgba(15,23,32,.05);
  --shadow:0 1px 2px rgba(15,23,32,.04), 0 12px 28px -14px rgba(15,23,32,.16);
  --shadow-lg:0 22px 48px -18px rgba(15,23,32,.22);
  --bg-a:rgba(244,245,247,.86);

  /* Compat — legados que ainda usam --accent* como decorativo */
  --accent:var(--gold-bright);
  --accent2:var(--gold-bright-2);
  --accent-soft:var(--gold-soft);
  --accent-ink:var(--gold-ink);
  --accent-glow:var(--gold-glow);
  --gold:var(--gold-ink);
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
.logo{width:36px;height:36px;border-radius:10px;background:linear-gradient(140deg,var(--gold-bright),var(--gold-bright-2));display:flex;align-items:center;justify-content:center;flex-shrink:0;box-shadow:0 6px 18px -6px var(--gold-glow), inset 0 1px 0 rgba(255,255,255,.15)}
.logo span{font-family:var(--disp);font-weight:700;font-size:19px;color:#fff;line-height:1;letter-spacing:-.5px}
.logo-name{font-family:var(--disp);font-size:17px;font-weight:600;letter-spacing:-.3px;color:#fff}
.side-toggle{margin-left:auto;display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border:none;background:transparent;color:var(--nav-soft);border-radius:8px;cursor:pointer;transition:background .14s,color .14s;flex-shrink:0}
.side-toggle:hover{background:var(--nav2);color:#fff}
.side.collapsed .side-top{justify-content:center}
.side.collapsed .side-toggle{position:absolute;top:44px;left:50%;transform:translateX(-50%);margin:0}
.side.collapsed .logo{margin:0 auto}

.acct{display:flex;align-items:center;gap:10px;width:100%;margin-top:14px;padding:9px 10px;border:1px solid var(--nav-line);border-radius:11px;background:transparent;color:var(--nav-ink);cursor:pointer;transition:background .14s,border-color .14s;font-family:var(--body);text-align:left}
.acct:hover{background:var(--nav2);border-color:transparent}
.acct-badge{width:28px;height:28px;border-radius:8px;background:var(--gold-bright);color:#1A1408;font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center;flex-shrink:0;letter-spacing:.4px}
.acct-name{font-size:13px;font-weight:600;color:#fff}
.acct-sub{font-size:11px;color:var(--nav-soft);font-weight:500;line-height:1.2;margin-top:1px}
.acct-caret{margin-left:auto;opacity:.55}
.side.collapsed .acct{justify-content:center;padding:9px 0;border-color:transparent}

.nav-list{display:flex;flex-direction:column;gap:2px;margin-top:16px;flex:1}
.nav-sector{display:flex;flex-direction:column;gap:2px}
.nav-sector + .nav-sector{margin-top:14px;padding-top:14px;border-top:1px solid var(--nav-line)}
.side.collapsed .nav-sector + .nav-sector{margin-top:10px;padding-top:10px}
.nav-sector-lbl{font-family:var(--mono);font-size:11px;letter-spacing:.6px;text-transform:uppercase;color:var(--nav-soft);padding:4px 12px 6px;font-weight:500}
.side.collapsed .nav-sector-lbl{height:0;padding:0;opacity:0;overflow:hidden}
.nav-item{display:flex;align-items:center;gap:12px;width:100%;text-align:left;font-family:var(--body);font-size:13.5px;font-weight:500;padding:10px 12px;border:none;background:transparent;color:var(--nav-ink);cursor:pointer;border-radius:9px;transition:background .14s,color .14s;position:relative}
.nav-item:hover{background:var(--nav2);color:#fff}
.nav-item.on{background:var(--nav2);color:#fff;font-weight:600}
.nav-item.on::before{content:"";position:absolute;left:0;top:50%;transform:translateY(-50%);width:3px;height:18px;border-radius:3px;background:var(--gold-bright)}
.nav-item svg{flex-shrink:0;opacity:.8}
.nav-item.on svg{opacity:1;color:var(--gold-bright)}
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

/* Rótulos: campos de formulário em Inter 12/500, caixa normal;
   cabeçalhos de seção (sidebar / grade) seguem mono/uppercase 11px. */
.lbl{font-family:var(--body);font-size:12px;letter-spacing:0;text-transform:none;color:var(--ink-soft);font-weight:500}
.lbl.section{font-family:var(--mono);font-size:11px;letter-spacing:.6px;text-transform:uppercase;color:var(--ink-faint);font-weight:600}

.card{background:var(--surface);border:1px solid var(--line);border-radius:var(--rad);box-shadow:var(--shadow-sm);padding:24px 26px;margin-top:20px;transition:box-shadow .18s,border-color .18s}
.card:hover{box-shadow:var(--shadow)}
.card h2{margin:0 0 3px;font-family:var(--disp);font-size:20px;font-weight:600;letter-spacing:-.35px;line-height:1.2}
.card > .lbl:first-of-type{margin-bottom:2px}
.hr{border:none;border-top:1px solid var(--line);margin:18px 0}

/* Botões / CTAs — bronze escuro no claro, dourado no escuro */
.btn{display:inline-flex;align-items:center;gap:8px;font-family:var(--body);font-size:13px;font-weight:600;padding:10px 17px;border-radius:10px;border:1px solid var(--btn-bg);background:var(--btn-bg);color:var(--btn-fg);cursor:pointer;transition:transform .12s,box-shadow .16s,background .16s,border-color .16s;letter-spacing:.1px}
.btn:hover{transform:translateY(-1px);box-shadow:0 10px 22px -10px var(--gold-glow);background:var(--btn-bg-hover);border-color:var(--btn-bg-hover)}
.btn:active{transform:translateY(0);box-shadow:none}
.btn:disabled{opacity:.4;cursor:not-allowed;transform:none;box-shadow:none}
.btn.ghost{background:transparent;color:var(--ink);border-color:var(--line)}
.btn.ghost:hover{border-color:var(--ink-soft);background:var(--surface2);box-shadow:none;transform:none;color:var(--ink)}
.btn.red{background:var(--red);border-color:var(--red);color:#fff}
.btn.red:hover{background:#9a2c22;border-color:#9a2c22;box-shadow:0 10px 22px -10px rgba(180,52,42,.4)}
.btn.green{background:var(--green);border-color:var(--green);color:#fff}
.btn.green:hover{background:#1a6547;border-color:#1a6547;box-shadow:0 10px 22px -10px rgba(32,122,85,.4)}
.btn.sm{padding:7px 12px;font-size:12px;border-radius:9px}

/* Links / texto clicável — verde-razão, nunca dourado */
a,.link{color:var(--link);text-decoration:none;font-weight:500;transition:color .12s}
a:hover,.link:hover{color:var(--link-hover);text-decoration:underline;text-underline-offset:2px}

.fld{display:flex;flex-direction:column;gap:6px}
.fld input,.fld select,.fld textarea{border:1px solid var(--line);background:var(--surface);border-radius:10px;padding:10px 13px;font-size:14px;color:var(--ink);font-family:inherit;transition:border-color .14s,box-shadow .14s;min-height:38px}
.fld input:hover,.fld select:hover{border-color:var(--line-strong)}
.fld input:focus,.fld select:focus,.fld textarea:focus{border-color:var(--gold-bright);box-shadow:0 0 0 3px var(--gold-soft)}
.fld input::placeholder{color:var(--ink-faint)}
.fld input.mono,.tin{font-family:var(--mono);font-variant-numeric:tabular-nums}
.grid{display:grid;gap:16px}
.g2{grid-template-columns:repeat(2,1fr)}.g3{grid-template-columns:repeat(3,1fr)}.g4{grid-template-columns:repeat(4,1fr)}
@media(max-width:1180px){.g4{grid-template-columns:repeat(3,1fr)}}
@media(max-width:960px){.g3,.g4{grid-template-columns:repeat(2,1fr)}}
@media(max-width:560px){.g2,.g3,.g4{grid-template-columns:1fr}}

/* ---- Badges / status: 1 componente, cor = significado ---- */
.stamp{display:inline-flex;align-items:center;gap:7px;font-family:var(--body);font-size:12px;font-weight:600;letter-spacing:.2px;padding:6px 13px;border-radius:999px;border:1px solid var(--red);color:var(--red);background:var(--red-tint)}
.stamp::before{content:"";width:6px;height:6px;border-radius:50%;background:currentColor;box-shadow:0 0 0 3px color-mix(in srgb,currentColor 20%,transparent)}
.stamp.green,.stamp.grn{border-color:var(--green);color:var(--green);background:var(--green-tint)}
.stamp.amber,.stamp.hol{border-color:var(--amber);color:var(--amber);background:var(--amber-tint)}
.stamp.neutral{border-color:var(--line-strong);color:var(--ink-soft);background:var(--surface2)}
.stamp.big{font-size:13px;padding:9px 17px;animation:pop .3s cubic-bezier(.2,1.5,.4,1)}
@keyframes pop{0%{transform:scale(.85);opacity:0}100%{transform:scale(1);opacity:1}}
@media(prefers-reduced-motion:reduce){.stamp.big{animation:none}}

/* ============= GRADE DE APURAÇÃO — PRIORIDADE MÁXIMA ============= */
.ledger{width:100%;border-collapse:collapse;font-size:13.5px}
.ledger th{font-family:var(--mono);font-size:11px;letter-spacing:.4px;text-transform:uppercase;color:var(--ink-soft);text-align:left;padding:10px 8px;border-bottom:1px solid var(--line-strong);white-space:nowrap;position:sticky;top:0;background:var(--surface2);z-index:1;font-weight:600}
.ledger td{border-bottom:1px solid var(--line);padding:7px 8px;vertical-align:middle;font-size:13.5px}

/* Precedência: inc > hol > dom > zebra > hover. Ordem = crescente. */
.ledger tbody tr:not(.inc):not(.hol):not(.dom):not(.okc):hover td{background:var(--surface2)}
.ledger tbody tr:nth-child(even) td{background:var(--zebra)}
.ledger tr.dom td{background:var(--dom)}
.ledger tr.hol td{background:var(--hol)}
.ledger tr.okc td{background:var(--green-tint)}
.ledger tr.inc td{background:var(--red-tint)}

/* Célula com saldo negativo — fundo vermelho suave + alinhado à direita */
.ledger td:has(> .neg){background:var(--red-tint) !important;text-align:right}
.ledger td.neg-cell{background:var(--red-tint) !important;text-align:right}

/* Separadores verticais entre blocos manhã / tarde / extra
   Colunas: 1 Dia · 2-3 Manhã E/S · 4-5 Tarde E/S · 6-7 Extra E/S · 8 Trab · 9 Prev · 10 Saldo · 11 Conf. */
.ledger td:nth-child(2),
.ledger td:nth-child(4),
.ledger td:nth-child(6),
.ledger td:nth-child(8){border-left:1px solid var(--sep)}
.ledger th:nth-child(2),
.ledger th:nth-child(3),
.ledger th:nth-child(4){border-left:1px solid var(--sep)}

/* Inputs de horário — 13px, altura de clique mínima 32px */
.tin{width:60px;min-height:32px;border:1px solid var(--line);background:var(--surface);border-radius:7px;padding:6px 6px;font-size:13px;text-align:center;color:var(--ink);transition:border-color .14s,box-shadow .14s;font-family:var(--mono);font-variant-numeric:tabular-nums}
.tin:hover{border-color:var(--line-strong)}
.tin:focus{border-color:var(--gold-bright);box-shadow:0 0 0 3px var(--gold-soft);outline:none}
.tin:disabled{background:var(--surface2);color:var(--ink-faint)}

/* Na grade, o campo de hora perde a caixa em repouso: eram 180 retângulos brancos
   sobre fundo branco num mês. A borda volta no hover e no foco, que é quando ela
   informa alguma coisa. Fora da grade o .tin continua como era. */
.ledger .tin{border-color:transparent;background:transparent}
.ledger .tin::placeholder{color:var(--line-strong)}
.ledger .tin:hover{border-color:var(--line)}
.ledger .tin:focus{border-color:var(--gold-bright);background:var(--surface)}
.ledger .tin:disabled{background:transparent;border-color:transparent}
/* O dark preenche todo .tin com --surface2 (regra logo abaixo, mais específica
   que .ledger .tin). Sem estas linhas o campo continuaria com caixa no escuro,
   que é exatamente o que se quer tirar. */
:is(.cp-app.dark,html.dark) .ledger .tin{background:transparent}
:is(.cp-app.dark,html.dark) .ledger .tin:focus{background:var(--surface2)}
:is(.cp-app.dark,html.dark) .ledger .tin:disabled{background:transparent}

/* Campos soltos dentro da grade (ex.: rubricas em Configurações) não estavam em
   .fld nem eram .tin: ficavam com o desenho padrão do navegador — fundo branco e
   texto preto — ilegível no tema escuro. Aqui eles herdam os tokens. */
.ledger td input:not(.tin),.ledger td select,.ledger td textarea{
  width:100%;border:1px solid var(--line);background:var(--surface);color:var(--ink);
  border-radius:8px;padding:7px 10px;font-size:13.5px;font-family:inherit;min-height:34px;
  transition:border-color .14s,box-shadow .14s;
}
.ledger td select option{background:var(--surface);color:var(--ink)}
.ledger td input:not(.tin):focus,.ledger td select:focus,.ledger td textarea:focus{
  outline:none;border-color:var(--gold-bright);box-shadow:0 0 0 3px var(--gold-soft);
}
:is(.cp-app.dark,html.dark) .ledger td input:not(.tin),:is(.cp-app.dark,html.dark) .ledger td select,
:is(.cp-app.dark,html.dark) .ledger td textarea{background:var(--surface2);color:var(--ink)}
:is(.cp-app.dark,html.dark) .ledger td select option{background:var(--surface2);color:var(--ink)}

/* A linha em edição ganha uma marca à esquerda: numa conferência de 31 dias é o
   que impede de perder o lugar. */
.ledger tbody tr:focus-within td:first-child{box-shadow:inset 3px 0 0 var(--gold-bright)}
.ledger tbody tr.inc td:first-child{box-shadow:inset 3px 0 0 var(--red)}

/* ---- Célula do dia: dia + semana + ocorrência, sem coluna própria ---- */
.cel-dia{display:flex;align-items:center;gap:8px;white-space:nowrap;position:relative}
.cel-dia .d-num{font-family:var(--mono);font-variant-numeric:tabular-nums;font-weight:700;color:var(--ink)}
.cel-dia .d-sem{font-family:var(--mono);font-size:11.5px;color:var(--ink-soft)}

/* A ocorrência perde a caixa: um ponto de cor e a palavra em minúscula. O nome
   completo fica no title. */
.oc{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;line-height:1;color:var(--ink-soft);cursor:help}
.oc > i{width:6px;height:6px;border-radius:50%;background:currentColor;flex:none}
.oc.desconta{color:var(--red)}
.oc.fer{color:var(--hol-ink)}
.oc.nota{color:var(--amber)}

.oc-anexo{position:relative;display:inline-flex}
.oc-add{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;padding:0;border:1px solid var(--line);border-radius:6px;background:var(--surface);color:var(--ink-faint);cursor:pointer;opacity:0;transition:opacity .14s,color .14s}
.ledger tbody tr:hover .oc-add,.oc-add:focus-visible,.oc-add[aria-expanded="true"]{opacity:1}
.oc-add:hover{color:var(--ink)}
.oc-add:focus-visible{outline:2px solid var(--gold-bright);outline-offset:1px}

.menu-oc{position:absolute;top:calc(100% + 5px);left:0;z-index:30;min-width:236px;padding:6px;background:var(--surface);border:1px solid var(--line);border-radius:12px;box-shadow:var(--shadow-lg);display:flex;flex-direction:column;animation:oc-surgir .13s cubic-bezier(.16,1,.3,1)}
@keyframes oc-surgir{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
.menu-oc-grupo{font-family:var(--mono);font-size:9.5px;letter-spacing:.9px;text-transform:uppercase;color:var(--ink-faint);padding:9px 10px 5px}
.menu-oc > div:first-child .menu-oc-grupo{padding-top:5px}
.menu-oc-item{display:flex;align-items:center;gap:9px;width:100%;text-align:left;border:none;background:none;padding:7px 10px;border-radius:7px;font-family:var(--body);font-size:13.5px;color:var(--ink);cursor:pointer;transition:background-color .1s}
.menu-oc-item > i{width:7px;height:7px;border-radius:50%;background:var(--ink-faint);flex:none}
.menu-oc-item.desconta > i{background:var(--red)}
.menu-oc-item:hover{background:var(--surface2)}
.menu-oc-item:focus-visible{outline:2px solid var(--gold-bright);outline-offset:-2px}
.menu-oc-item.limpar{color:var(--ink-soft);font-size:13px}
.menu-oc-item.limpar > i{background:none;border:1px solid var(--line-strong)}
.menu-oc-sep{height:1px;background:var(--line);margin:6px 4px}

/* ---- Coluna Conf.: o sinal de atenção e o botão de conferido ---- */
.cel-conf{white-space:nowrap}
.cel-conf .sinal{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;margin-right:6px;border-radius:50%;background:var(--red-tint);color:var(--red);font-size:11px;font-weight:700;cursor:help;vertical-align:middle}

.num{font-family:var(--mono);font-variant-numeric:tabular-nums;white-space:nowrap}
.pos{color:var(--green);font-weight:600}
.neg{color:var(--red);font-weight:700}
.hero-num{font-family:var(--disp);font-variant-numeric:tabular-nums;font-weight:600;letter-spacing:-1.2px;line-height:1}

/* ---- Chips (metadados discretos) ---- */
.chip{display:inline-flex;align-items:center;gap:5px;font-family:var(--mono);font-size:10.5px;letter-spacing:.3px;padding:5px 11px;border-radius:8px;border:1px solid var(--line);color:var(--ink-soft);background:var(--surface2);font-weight:500}
.chip.red{border-color:transparent;color:var(--red);background:var(--red-tint)}
.chip.grn{border-color:transparent;color:var(--green);background:var(--green-tint)}
.chip.amber{border-color:transparent;color:var(--amber);background:var(--amber-tint)}

/* ---- Banners informativos ---- */
.banner{display:flex;gap:12px;align-items:flex-start;border:1px solid var(--red);border-left:3px solid var(--red);background:var(--red-tint);border-radius:11px;padding:13px 16px;margin-top:16px;font-size:13.5px;color:var(--ink)}
.banner.grn{border-color:var(--green);border-left-color:var(--green);background:var(--green-tint)}
.banner.info{border-color:var(--amber);border-left-color:var(--amber);background:var(--amber-tint)}

/* ---- Progresso decorativo (dourado) ---- */
.prog{height:6px;border-radius:999px;background:var(--surface3);margin-top:9px;overflow:hidden;max-width:340px}
.prog-fill{height:100%;background:linear-gradient(90deg,var(--gold-bright),var(--gold-bright-2));border-radius:999px;transition:width .3s}

/* ---- Thumbs / foto do cartão ---- */
.thumb{width:92px;height:66px;object-fit:cover;border:1px solid var(--line);border-radius:10px;cursor:pointer;transition:transform .14s,box-shadow .14s}
.thumb:hover{transform:scale(1.04);box-shadow:var(--shadow)}
.fotos-view{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px;margin-top:14px;max-height:520px;overflow:auto;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--surface2)}
.fotos-view img{display:block;width:100%;max-height:440px;object-fit:contain;background:var(--surface);border:1px solid var(--line);border-radius:11px;margin:0}
@media (max-width:720px){.fotos-view{grid-template-columns:1fr;max-height:60vh}}

/* ---- Steps ---- */
.steps{display:flex;gap:8px;margin-top:20px}
.step{flex:1;padding:12px 14px;font-family:var(--body);font-size:11.5px;font-weight:600;color:var(--ink-faint);background:var(--surface);border:1px solid var(--line);border-radius:11px;display:flex;align-items:center;gap:8px;transition:background .2s,color .2s,border-color .2s}
.step .stepn{font-family:var(--mono);font-size:11px;width:20px;height:20px;border-radius:6px;background:var(--surface3);color:var(--ink-soft);display:flex;align-items:center;justify-content:center;flex-shrink:0;font-weight:600}
.step.on{background:var(--btn-bg);color:#fff;border-color:var(--btn-bg)}
.step.on .stepn{background:rgba(255,255,255,.25);color:#fff}
.step.done{background:var(--gold-soft);color:var(--gold-ink);border-color:transparent}
.step.done .stepn{background:var(--gold-bright);color:#1A1408}
@media(max-width:760px){.steps{flex-wrap:wrap}.step{flex:1 1 40%}}

/* ---- Estado vazio padronizado ---- */
.empty{padding:56px 20px;text-align:center;color:var(--ink-faint);display:flex;flex-direction:column;align-items:center;gap:10px}
.empty svg{opacity:.35;margin-bottom:2px}
.empty h4{margin:0;font-family:var(--disp);font-size:20px;font-weight:600;letter-spacing:-.2px;color:var(--ink)}
.empty p{margin:0;font-size:13.5px;max-width:440px;color:var(--ink-soft);line-height:1.55}
.empty .btn{margin-top:8px}

.list-row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 4px;border-bottom:1px solid var(--line);flex-wrap:wrap}
.fer-tag{display:inline-flex;align-items:center;gap:7px;border:1px solid var(--gold-bright);background:var(--gold-soft);color:var(--gold-ink);border-radius:9px;padding:6px 11px;font-size:12.5px;font-weight:500}
.mini-x{background:none;border:none;cursor:pointer;color:var(--ink-faint);padding:0;display:inline-flex;transition:color .12s}
.mini-x:hover{color:var(--red)}
.tblwrap{overflow-x:auto;margin-top:16px;max-height:62vh;overflow-y:auto;border:1px solid var(--line);border-radius:var(--rad-s);background:var(--surface)}
.foot{margin-top:52px;padding-top:20px;border-top:1px solid var(--line);font-family:var(--mono);font-size:10px;letter-spacing:1px;text-transform:uppercase;color:var(--ink-faint);display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px}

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
.mc-btn:active{background:var(--gold-soft);transform:scale(.97)}
.mc-op{color:var(--gold-ink);border-color:var(--gold-soft)}
.mc-op:hover{background:var(--gold-soft)}
.mc-fn{color:var(--ink-soft)}
.mc-eq{background:var(--btn-bg);color:#fff;border-color:var(--btn-bg);grid-row:span 2}
.mc-eq:hover{background:var(--btn-bg-hover);border-color:var(--btn-bg-hover)}

.searchbar{display:flex;align-items:center;gap:10px;border:1px solid var(--line);border-radius:11px;padding:10px 14px;background:var(--surface);margin-top:14px;transition:border-color .14s,box-shadow .14s}
.searchbar:focus-within{border-color:var(--gold-bright);box-shadow:0 0 0 3px var(--gold-soft)}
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

/* ================= DARK — 3 níveis de superfície claros ================= */
:is(.cp-app.dark,html.dark){
  color-scheme:dark;
  --bg:#0C1119;
  --surface:#131A26;        /* card */
  --surface2:#1B2432;       /* campo/input */
  --surface3:#232D3E;       /* elevado */
  --zebra:#151D2A;
  --cupom:#10161F;          /* prévia do recibo — "papel na mesa" */

  --ink:#EDF1F7;
  --ink-soft:#C9D2DE;
  --ink-faint:#8B97A8;
  --line:#2A3547;
  --line-strong:#3A465C;
  --sep:#2A3547;

  --nav:#050505;
  --nav2:#0F0F0F;
  --nav-ink:#E0E0E0;
  --nav-soft:#8A93A3;
  --nav-line:#1A1A1A;

  --gold-bright:#D4B96A;
  --gold-bright-2:#B89A4A;
  --gold-soft:rgba(212,185,106,.18);
  --gold-glow:rgba(212,185,106,.35);
  --gold-ink:#E8D8A0;

  --btn-bg:#D4B96A;
  --btn-bg-hover:#C0A557;
  --btn-fg:#1A1408;

  --link:#4CBE8C;
  --link-hover:#7DDFB6;

  --red:#E5766C; --red-tint:rgba(229,118,108,.13);
  --green:#4CBE8C; --green-tint:rgba(76,190,140,.12);
  --amber:#E5B750; --amber-tint:rgba(229,183,80,.13);

  --hol:rgba(229,183,80,.12);
  --hol-ink:#E8D8A0;
  --dom:#151C28;

  --shadow-sm:0 1px 2px rgba(0,0,0,.4);
  --shadow:0 2px 4px rgba(0,0,0,.3),0 14px 34px -12px rgba(0,0,0,.65);
  --shadow-lg:0 26px 60px -18px rgba(0,0,0,.8);
  --bg-a:rgba(12,17,25,.86);
}
/* Inputs e superfícies "campo" no dark — nunca iguais ao card */
:is(.cp-app.dark,html.dark) .fld input,:is(.cp-app.dark,html.dark) .fld select,:is(.cp-app.dark,html.dark) .fld textarea,
:is(.cp-app.dark,html.dark) .tin,:is(.cp-app.dark,html.dark) .searchbar,:is(.cp-app.dark,html.dark) .mc-tela{background:var(--surface2)}
:is(.cp-app.dark,html.dark) .fld input:focus,:is(.cp-app.dark,html.dark) .fld select:focus,
:is(.cp-app.dark,html.dark) .fld textarea:focus,:is(.cp-app.dark,html.dark) .tin:focus{
  border-color:var(--gold-bright);box-shadow:0 0 0 2px rgba(212,185,106,.55)
}
/* Cupom / prévia do recibo — nível separado do card */
:root{--cupom:#FBFAF6}
.cupom{background:var(--cupom);border:1px solid var(--line);border-radius:6px;padding:22px 24px;font-family:var(--body);color:var(--ink)}
.cupom .cupom-hd{font-family:var(--disp);font-size:15px;font-weight:600;letter-spacing:-.2px;color:var(--ink);margin-bottom:14px;padding-bottom:10px;border-bottom:1px dashed var(--line)}
.cupom .cupom-lin{display:flex;align-items:baseline;justify-content:space-between;gap:10px;padding:6px 0;font-size:13px;color:var(--ink-soft)}
.cupom .cupom-lin .lbl-lin{display:flex;flex:1;align-items:baseline;color:var(--ink-soft);min-width:0}
.cupom .cupom-lin .lbl-lin::after{content:"";flex:1;margin:0 6px;border-bottom:1px dotted var(--line-strong);transform:translateY(-3px)}
.cupom .cupom-lin .val{font-family:var(--mono);font-variant-numeric:tabular-nums;color:var(--ink);white-space:nowrap}
.cupom .cupom-lin .val.neg{color:var(--red)}
.cupom .cupom-tot{margin-top:14px;padding-top:14px;border-top:1px solid var(--line);display:flex;justify-content:space-between;align-items:baseline}
.cupom .cupom-tot .lbl-tot{font-family:var(--body);font-size:12px;letter-spacing:.4px;text-transform:uppercase;color:var(--ink-soft);font-weight:600}
.cupom .cupom-tot .tot{font-family:var(--disp);font-variant-numeric:tabular-nums;font-size:28px;font-weight:600;letter-spacing:-.6px;color:var(--ink)}
.cupom .cupom-empty{color:var(--ink-faint);font-size:13px;text-align:center;padding:24px 0}
/* Recibos: tabs + segmentado + coluna prévia + sticky */
.rec-tabs{display:flex;gap:2px;background:var(--surface2);padding:4px;border-radius:12px;margin-bottom:16px;width:fit-content}
.rec-tabs button{border:none;background:transparent;color:var(--ink-soft);font-family:var(--body);font-size:13px;font-weight:600;padding:8px 18px;border-radius:9px;cursor:pointer;transition:background .14s,color .14s}
.rec-tabs button:hover{color:var(--ink)}
.rec-tabs button.on{background:var(--surface);color:var(--ink);box-shadow:var(--shadow-sm)}
.rec-seg{display:inline-flex;background:var(--surface2);padding:4px;border-radius:11px;border:1px solid var(--line);gap:2px}
.rec-seg button{border:none;background:transparent;color:var(--ink-soft);font-family:var(--body);font-size:12.5px;font-weight:600;padding:8px 16px;border-radius:8px;cursor:pointer;transition:background .14s,color .14s}
.rec-seg button:hover{color:var(--ink)}
.rec-seg button.on{background:var(--btn-bg);color:var(--btn-fg)}
.rec-grid{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,.95fr);gap:22px;align-items:start}
@media(max-width:1100px){.rec-grid{grid-template-columns:1fr}}
.rec-preview-col{position:sticky;top:96px}
@media(max-width:1100px){.rec-preview-col{position:static}}
.rec-adv{border:1px solid var(--line);border-radius:11px;background:var(--surface2);margin-top:14px}
.rec-adv > summary{list-style:none;cursor:pointer;padding:11px 14px;font-family:var(--body);font-size:13px;font-weight:600;color:var(--ink);display:flex;align-items:center;gap:8px}
.rec-adv > summary::-webkit-details-marker{display:none}
.rec-adv > summary::before{content:"›";font-size:16px;transition:transform .15s;color:var(--ink-soft)}
.rec-adv[open] > summary::before{transform:rotate(90deg)}
.rec-adv .rec-adv-body{padding:4px 14px 14px;border-top:1px solid var(--line)}
.rec-hint{margin-top:6px;font-size:11.5px;color:var(--ink-faint);letter-spacing:0}
.rec-hint.warn{color:var(--amber)}
.rec-hint .link{color:var(--link);text-decoration:underline;text-underline-offset:2px;cursor:pointer}
.rec-auto-tag{display:inline-flex;align-items:center;gap:4px;font-family:var(--mono);font-size:10px;letter-spacing:.4px;text-transform:uppercase;color:var(--gold-ink);background:var(--gold-soft);padding:3px 7px;border-radius:6px;margin-left:6px;font-weight:600}
.rec-mini{font-family:var(--mono);font-variant-numeric:tabular-nums;font-size:12px;color:var(--ink-soft);background:var(--surface2);border:1px solid var(--line);border-radius:8px;padding:8px 12px;display:inline-flex;gap:12px;align-items:center;margin-top:8px}
.rec-mini strong{color:var(--ink);font-family:var(--mono)}
.rec-sticky{position:sticky;bottom:0;z-index:5;margin:22px -26px -24px;padding:14px 26px;background:var(--bg-a);backdrop-filter:blur(14px) saturate(1.4);-webkit-backdrop-filter:blur(14px) saturate(1.4);border-top:1px solid var(--line);display:flex;gap:14px;align-items:center;flex-wrap:wrap;border-radius:0 0 var(--rad) var(--rad)}
.rec-sticky .fld{flex:1;min-width:220px;margin:0}
.rec-sticky .fld input{min-height:38px}
.rec-sticky .reason{font-size:11.5px;color:var(--amber);font-weight:500;flex-basis:100%}
.rec-toggle{display:flex;gap:10px;align-items:center;padding:11px 14px;border:1px solid var(--line);border-radius:11px;background:var(--surface2);cursor:pointer;font-weight:600;font-size:13px;color:var(--ink);transition:border-color .14s,background .14s}
.rec-toggle:hover{border-color:var(--line-strong)}
.rec-toggle.on{border-color:var(--gold-bright);background:var(--gold-soft);color:var(--gold-ink)}
.rec-toggle input[type=checkbox]{margin:0}

/* ============================================================
   RECIBOS — Premium monochrome split
   ============================================================ */
.rec-card{padding:0;overflow:hidden}
.rec-split{display:grid;grid-template-columns:minmax(0,42%) minmax(0,58%);min-height:560px}
.rec-form{display:flex;flex-direction:column;gap:0;padding:26px 28px;background:var(--surface)}
.rec-form-head{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-bottom:22px}
.rec-form-label{font-family:var(--mono);font-size:11px;letter-spacing:.6px;text-transform:uppercase;color:var(--ink-faint);font-weight:600}
.rec-form-title{font-family:var(--disp);font-size:22px;font-weight:600;letter-spacing:-.4px;color:var(--ink);line-height:1.2}
.rec-form-body{display:flex;flex-direction:column;gap:22px;flex:1;overflow-y:auto}
.rec-form-section{display:flex;flex-direction:column;gap:12px}
.rec-section-title{font-family:var(--mono);font-size:10px;letter-spacing:.8px;text-transform:uppercase;color:var(--ink-faint);font-weight:600;border-bottom:1px solid var(--line);padding-bottom:6px}
.rec-form-foot{display:flex;flex-wrap:wrap;align-items:center;gap:14px;margin-top:22px;padding-top:18px;border-top:1px solid var(--line)}
.rec-form-total{display:flex;flex-direction:column;gap:2px;flex:1;min-width:140px}
.rec-form-total .rec-form-label{margin:0}
.rec-form-total-val{font-family:var(--disp);font-size:28px;font-weight:600;letter-spacing:-.6px;color:var(--accent-ink);line-height:1}
.rec-form-actions{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-left:auto}
.rec-form-reason{font-size:12px;color:var(--amber);flex-basis:100%;font-weight:500}

/* Segmented clean — smaller, monochrome-friendly */
.rec-seg-clean{display:inline-flex;background:var(--surface2);padding:3px;border-radius:10px;border:1px solid var(--line);gap:1px}
.rec-seg-clean button{border:none;background:transparent;color:var(--ink-soft);font-family:var(--body);font-size:11px;font-weight:700;letter-spacing:.4px;text-transform:uppercase;padding:8px 12px;border-radius:7px;cursor:pointer;transition:background .14s,color .14s}
.rec-seg-clean button:hover{color:var(--ink)}
.rec-seg-clean button.on{background:var(--btn-bg);color:var(--btn-fg)}

/* Custom checkbox row */
.rec-chk{display:flex;align-items:center;gap:10px;cursor:pointer;font-size:13px;font-weight:500;color:var(--ink);padding:6px 0}
.rec-chk input[type=checkbox]{width:18px;height:18px;margin:0;accent-color:var(--btn-bg);cursor:pointer}

/* Right panel — paper on a desk */
.rec-paper{background:var(--surface2);border-left:1px solid var(--line);padding:32px 34px;display:flex;flex-direction:column;gap:12px;overflow-y:auto}
.rec-paper-label{font-family:var(--mono);font-size:11px;letter-spacing:.6px;text-transform:uppercase;color:var(--ink-faint);font-weight:600}

/* Document preview — always white paper with dark ink */
.rec-doc{background:#fff;border:1px solid var(--line-strong);border-radius:4px;padding:34px 32px 40px;color:#111;box-shadow:var(--shadow);display:flex;flex-direction:column;gap:20px;min-height:420px}
.rec-doc-hd{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;border-bottom:2px solid #111;padding-bottom:14px}
.rec-doc-title{font-family:var(--body);font-size:15px;letter-spacing:2px;font-weight:700;color:#111;text-transform:uppercase}
.rec-doc-num{font-family:var(--mono);font-size:11px;color:#666;font-weight:600}
.rec-doc-body{display:flex;flex-direction:column;gap:16px}
.rec-doc-field{display:flex;flex-direction:column;gap:4px}
.rec-doc-label{font-family:var(--mono);font-size:9px;letter-spacing:1px;text-transform:uppercase;color:#666;font-weight:600}
.rec-doc-value{font-family:var(--body);font-size:15px;color:#111;font-weight:500;line-height:1.35}
.rec-doc-value.big{font-family:var(--disp);font-size:36px;letter-spacing:-.8px;font-weight:600;color:#000;line-height:1.1}
.rec-doc-ref .rec-doc-value{line-height:1.45}
.rec-doc-itens{margin-top:8px;display:flex;flex-direction:column;gap:6px}
.rec-doc-item{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-size:13px;color:#333;padding:5px 0;border-bottom:1px dashed #ddd}
.rec-doc-item:last-child{border-bottom:none}
.rec-doc-item .val{font-family:var(--mono);font-variant-numeric:tabular-nums;color:#111;white-space:nowrap}
.rec-doc-item .val.neg{color:var(--red)}
.rec-doc-foot{margin-top:auto;display:flex;justify-content:space-between;align-items:flex-end;gap:14px;flex-wrap:wrap;padding-top:18px}
.rec-doc-sign{flex:1;min-width:160px;max-width:260px;text-align:center}
.rec-doc-sign-line{border-top:1px solid #111;margin-bottom:8px}
.rec-doc-sign span{font-family:var(--body);font-size:12px;color:#333}
.rec-doc-meta{display:flex;flex-direction:column;gap:2px;text-align:right;font-size:12px;color:#555}
.rec-doc-empty{color:#999;font-size:13px;text-align:center;padding:40px 0}

@media(max-width:1100px){
  .rec-split{grid-template-columns:1fr}
  .rec-paper{border-left:none;border-top:1px solid var(--line);min-height:auto}
}
@media(max-width:640px){
  .rec-form{padding:18px}
  .rec-form-head{flex-direction:column;align-items:stretch;gap:12px}
  .rec-doc{padding:24px 22px}
  .rec-doc-value.big{font-size:28px}
}

/* Lote — tabela editável inline */
.lote-row.sem td{background:var(--amber-tint)}
.lote-row td .semlabel{color:var(--amber);font-size:11.5px;font-weight:600}

/* Sidebar responsivo — rail em telas médias */
@media(max-width:1180px) and (min-width:841px){
  .shell{grid-template-columns:72px 1fr !important}
  .side{padding:18px 8px 16px}
  .brand-txt,.logo-name{opacity:0;width:0;pointer-events:none;white-space:nowrap;overflow:hidden}
  .side-top{justify-content:center}
  .side-toggle{display:none}
  .acct{justify-content:center;padding:9px 0;border-color:transparent}
  .acct-name,.acct-caret,.acct-sub{display:none}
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

/* ---- Focus visível ---- */
.btn:focus-visible,.tab:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible,
.nav-item:focus-visible,.side-toggle:focus-visible,.acct:focus-visible,.mini-x:focus-visible,
.mc-btn:focus-visible,.thumb:focus-visible,.gav-head:focus-visible,a:focus-visible{
  outline:2px solid var(--gold-bright);
  outline-offset:2px;
  box-shadow:0 0 0 4px var(--gold-soft);
  border-radius:10px;
}
.side .nav-item:focus-visible,.side .side-toggle:focus-visible,.side .acct:focus-visible{
  outline-color:var(--gold-bright);
  box-shadow:0 0 0 3px rgba(212,185,106,.22);
}
.nav-item.locked:focus-visible{outline-color:var(--nav-soft);box-shadow:none}
.skip-link{position:absolute;left:-9999px;top:0;background:var(--gold-bright);color:#1A1408;padding:8px 14px;border-radius:0 0 10px 0;font-weight:600;z-index:100}
.skip-link:focus{left:0}

/* ---- Stacking responsivo ---- */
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
  .ledger{font-size:12.5px}
  .ledger th,.ledger td{padding:8px 6px;font-size:12.5px}
  .tin{width:52px;font-size:12.5px}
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

/* ============ USUÁRIOS (matriz de permissões) ============ */
.usr-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:14px;border-bottom:1px solid var(--line);padding-bottom:16px;margin-bottom:20px}
.usr-grid{display:grid;grid-template-columns:2fr 1fr;gap:18px;align-items:start}
@media(max-width:980px){.usr-grid{grid-template-columns:1fr}}
.usr-sec{border:1px solid var(--line);border-radius:var(--rad);background:var(--surface);overflow:hidden}
.usr-sec + .usr-sec{margin-top:18px}
.usr-sec-h{padding:13px 18px;border-bottom:1px solid var(--line);background:var(--surface2);
  font-size:11px;font-weight:800;letter-spacing:.13em;text-transform:uppercase;color:var(--ink-faint);
  display:flex;align-items:center;justify-content:space-between;gap:10px}
.usr-sec-b{padding:18px}
.usr-fields{display:grid;grid-template-columns:1fr 1fr;gap:16px}
@media(max-width:640px){.usr-fields{grid-template-columns:1fr}}
.usr-f{display:flex;flex-direction:column;gap:6px}
.usr-f > span{font-size:11px;font-weight:600;color:var(--ink-soft);letter-spacing:.02em}
.inp{width:100%;box-sizing:border-box;border:1px solid var(--line);background:var(--surface2);
  color:var(--ink);border-radius:var(--rad-s);padding:9px 12px;font:inherit;font-size:14px;min-height:38px;
  transition:border-color .14s,box-shadow .14s}
.inp:hover:not(:disabled){border-color:var(--line-strong)}
.inp:focus{outline:none;border-color:var(--gold-bright);box-shadow:0 0 0 3px var(--gold-soft)}
.inp:disabled{opacity:.6;cursor:not-allowed}
select.inp{appearance:none;-webkit-appearance:none;padding-right:30px;cursor:pointer;
  background-image:linear-gradient(45deg,transparent 50%,var(--ink-faint) 50%),linear-gradient(135deg,var(--ink-faint) 50%,transparent 50%);
  background-position:calc(100% - 16px) 50%,calc(100% - 11px) 50%;background-size:5px 5px,5px 5px;background-repeat:no-repeat}
select.inp option{background:var(--surface);color:var(--ink)}
:is(.cp-app.dark,html.dark) .inp{background:var(--surface2);color:var(--ink);border-color:var(--line)}
:is(.cp-app.dark,html.dark) select.inp option{background:var(--surface2);color:var(--ink)}
.usr-toggle{display:flex;align-items:center;gap:10px;padding:11px 13px;border:1px solid var(--line);
  border-radius:var(--rad-s);background:var(--surface2);cursor:pointer;align-self:flex-end;min-height:38px}
.usr-toggle input{accent-color:var(--gold-bright);width:16px;height:16px;cursor:pointer}
.usr-mod{display:grid;grid-template-columns:1fr 210px;align-items:center;gap:12px;padding:12px 18px;border-top:1px solid var(--line)}
.usr-mod:first-child{border-top:none}
.usr-mod .nm{font-size:14px;font-weight:500}
.usr-mod .soon{font-size:11px;color:var(--ink-faint);margin-left:7px}
@media(max-width:560px){.usr-mod{grid-template-columns:1fr}}
.usr-row{display:flex;align-items:center;gap:12px;padding:12px 16px;border-top:1px solid var(--line);
  border-left:2px solid transparent;transition:background .14s,border-color .14s}
.usr-row:first-child{border-top:none}
.usr-row:hover{background:var(--surface2);border-left-color:var(--gold-bright)}
.usr-row.on{background:var(--gold-soft);border-left-color:var(--gold-bright)}
:is(.cp-app.dark,html.dark) .usr-row.on{background:rgba(197,160,76,.10)}
.usr-av{width:36px;height:36px;border-radius:50%;flex:0 0 auto;display:flex;align-items:center;justify-content:center;
  font-size:12px;font-weight:700;background:var(--surface3);color:var(--ink-soft);border:1px solid var(--line)}
.usr-row.on .usr-av{color:var(--gold-ink);border-color:var(--gold-bright)}
.usr-row .who{flex:1;min-width:0}
.usr-row .who b{display:block;font-size:13.5px;font-weight:600}
.usr-row .who small{display:block;font-family:var(--mono);font-size:11px;color:var(--ink-faint);
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.usr-tag{font-size:10px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;
  padding:3px 7px;border-radius:5px;background:var(--surface3);color:var(--ink-soft)}
.usr-tag.adm{background:var(--gold-soft);color:var(--gold-ink)}
.usr-acts{display:flex;gap:4px;opacity:0;transition:opacity .14s}
.usr-row:hover .usr-acts,.usr-row:focus-within .usr-acts{opacity:1}
`;

