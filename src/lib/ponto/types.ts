export type FeriadoLocal = { dia: number; mes: number; nome: string };

/**
 * Ocorrência criada pelo escritório para uma empresa específica — o descanso
 * obrigatório de um caminhoneiro, por exemplo, que não é categoria da CLT mas
 * também não é falta.
 *
 * O efeito é obrigatório porque entra na apuração: "abona" zera as horas
 * previstas do dia, "desconta" mantém o dia devido e ele vira falta. As
 * ocorrências da CLT (OCORRENCIAS / OC_ZERA) continuam fixas e valem para todas
 * as empresas.
 */
export type OcorrenciaEmpresa = { nome: string; efeito: "abona" | "desconta" };

/**
 * Situação do funcionário.
 *
 * `inativo` some dos seletores de trabalho e PERMANECE nas fichas já lançadas —
 * é a alternativa a excluir, que arrancaria a pessoa de documentos fechados.
 * `temporario` continua aparecendo; serve para quem é de safra ou contrato
 * curto e precisa ser distinguido na lista.
 */
export type StatusFuncionario = "ativo" | "temporario" | "inativo";

export type Funcionario = {
  id: string;
  nome: string;
  jSem: number;
  jSex: number;
  jSab: number;
  tol: number;
  salario?: number | null;
  status?: StatusFuncionario;
  /** ISO `YYYY-MM-DD`, como o PostgREST devolve. Nunca `Date`: comparar Date com string dá diferença eterna no sync. */
  admissao?: string | null;
  demissao?: string | null;
};

export type Empresa = {
  id: string;
  nome: string;
  cidade: string;
  uf: string;
  jSem: number;
  jSex: number;
  jSab: number;
  tol: number;
  corpus: boolean;
  carnaval: boolean;
  feriadosExtras: FeriadoLocal[];
  setores?: string[];
  ocorrencias?: OcorrenciaEmpresa[];
  /** Grupo do mesmo dono. `null` = empresa solta. */
  grupoId?: string | null;
  funcionarios: Funcionario[];
};

export type Grupo = {
  id: string;
  nome: string;
};

export type Par = [string, string];

export type Dia = {
  m?: Par;
  t?: Par;
  e?: Par;
  oc?: string;
  inc?: string[];
  ok?: boolean;
};

export type Jornada = {
  sem: number;
  sex: number;
  sab: number;
  tol: number;
  confirmada: boolean;
};

export type Totais = { tw: number; tp: number; liq: number; ex: number; fa: number; nt?: number };

export type Ficha = {
  id: string;
  empresaId: string;
  funcionarioId: string;
  funcionario: string;
  setor?: string;
  mes: number;
  ano: number;
  jornada: Jornada;
  dias: Record<string, Dia>;
  obs: string[];
  status: "rascunho" | "fechada";
  fechadaEm: string | null;
  totais?: Totais;
};
