export type Papel = "admin_setor" | "editor" | "leitor";

/** Chaves de capacidade (ações finas) controláveis por usuário. */
export type Capacidade =
  | "empresa.criar"
  | "empresa.editar"
  | "empresa.excluir"
  | "funcionario.criar"
  | "funcionario.editar"
  | "funcionario.excluir"
  | "ficha.criar"
  | "ficha.editar"
  | "ficha.excluir"
  | "recibo.emitir"
  | "arquivos.ver"
  | "arquivos.enviar"
  | "arquivos.excluir";

export const GRUPOS_CAPACIDADES: { grupo: string; itens: { key: Capacidade; nome: string }[] }[] = [
  {
    grupo: "Empresas",
    itens: [
      { key: "empresa.criar", nome: "Criar empresa" },
      { key: "empresa.editar", nome: "Editar dados / nome da empresa" },
      { key: "empresa.excluir", nome: "Excluir empresa" },
    ],
  },
  {
    grupo: "Funcionários",
    itens: [
      { key: "funcionario.criar", nome: "Cadastrar funcionário" },
      { key: "funcionario.editar", nome: "Editar funcionário (jornada, salário)" },
      { key: "funcionario.excluir", nome: "Excluir funcionário" },
    ],
  },
  {
    grupo: "Fichas e recibos",
    itens: [
      { key: "ficha.criar", nome: "Lançar ponto / criar ficha" },
      { key: "ficha.editar", nome: "Editar ficha existente" },
      { key: "ficha.excluir", nome: "Excluir ficha" },
      { key: "recibo.emitir", nome: "Emitir recibos" },
    ],
  },
  {
    grupo: "Arquivos (pastas)",
    itens: [
      { key: "arquivos.ver", nome: "Ver pastas e arquivos" },
      { key: "arquivos.enviar", nome: "Enviar / criar arquivos" },
      { key: "arquivos.excluir", nome: "Excluir arquivos e pastas" },
    ],
  },
];

export const TODAS_CAPACIDADES: Capacidade[] = GRUPOS_CAPACIDADES.flatMap((g) => g.itens.map((i) => i.key));

/** Overrides gravados por usuário: true = liberado, false = bloqueado, ausente = padrão do papel. */
export type MapaCapacidades = Partial<Record<Capacidade, boolean>>;

/** Padrão derivado do papel no módulo RH. */
export function capacidadePadrao(papel: Papel | undefined, cap: Capacidade): boolean {
  if (!papel) return false;
  if (papel === "admin_setor") return true;
  if (papel === "leitor") return cap === "arquivos.ver";
  // editor
  return cap !== "empresa.excluir" && cap !== "funcionario.excluir" && cap !== "arquivos.excluir";
}

export function temCapacidade(
  opts: { adminGeral: boolean; papel: Papel | undefined; capacidades: MapaCapacidades },
  cap: Capacidade,
): boolean {
  if (opts.adminGeral) return true;
  const ov = opts.capacidades?.[cap];
  if (typeof ov === "boolean") return ov;
  return capacidadePadrao(opts.papel, cap);
}
