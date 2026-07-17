import { auth, defineMcp } from "@lovable.dev/mcp-js";
import listEmpresas from "./tools/list-empresas";
import listFuncionarios from "./tools/list-funcionarios";
import listFichas from "./tools/list-fichas";

const projectRef = import.meta.env.VITE_SUPABASE_PROJECT_ID ?? "project-ref-unset";

export default defineMcp({
  name: "barth-ribeiro-rh-mcp",
  title: "Barth Ribeiro RH",
  version: "0.1.0",
  instructions:
    "Ferramentas para consultar empresas, funcionários e fichas de ponto do sistema Barth Ribeiro RH. Cada chamada opera com a identidade do usuário autenticado (RLS).",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [listEmpresas, listFuncionarios, listFichas],
});
