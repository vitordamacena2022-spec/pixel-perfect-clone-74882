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

export type Funcionario = {
  id: string;
  nome: string;
  jSem: number;
  jSex: number;
  jSab: number;
  tol: number;
  salario?: number | null;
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
  funcionarios: Funcionario[];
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
