import type { FsTree, FsNode, FileKind } from "./types";

export const ROOT_ID = "root";

let counter = 0;
const nid = (prefix: string) => `${prefix}-${++counter}`;

function makeNode(partial: Partial<FsNode> & { name: string; kind: FileKind; parentId: string | null }): FsNode {
  return {
    id: partial.id ?? nid(partial.kind),
    modified: partial.modified ?? new Date(2024, 6 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 27)).toISOString(),
    children: partial.kind === "folder" ? [] : undefined,
    ...partial,
  };
}

export function buildMockTree(): FsTree {
  counter = 0;
  const tree: FsTree = {};

  const root: FsNode = {
    id: ROOT_ID,
    name: "Rede (\\\\192.168.1.15)",
    kind: "folder",
    parentId: null,
    modified: new Date().toISOString(),
    children: [],
  };
  tree[root.id] = root;

  const addChild = (parent: FsNode, node: FsNode) => {
    tree[node.id] = node;
    parent.children!.push(node.id);
  };

  const mkFolder = (parent: FsNode, name: string) => {
    const f = makeNode({ name, kind: "folder", parentId: parent.id });
    addChild(parent, f);
    return f;
  };

  const mkFile = (parent: FsNode, name: string, kind: FileKind, extra?: Partial<FsNode>) => {
    const f = makeNode({
      name,
      kind,
      parentId: parent.id,
      size: 10_000 + Math.floor(Math.random() * 5_000_000),
      ...extra,
    });
    addChild(parent, f);
    return f;
  };

  // Documentos
  const docs = mkFolder(root, "Documentos");
  const contratos = mkFolder(docs, "Contratos");
  mkFile(contratos, "Contrato-ACME-2024.pdf", "pdf");
  mkFile(contratos, "Contrato-Beta.pdf", "pdf");
  mkFile(contratos, "Aditivo-2024.doc", "doc");
  const politicas = mkFolder(docs, "Políticas");
  mkFile(politicas, "Manual do Colaborador.pdf", "pdf");
  mkFile(politicas, "Código de Conduta.doc", "doc", {
    textContent: "Este documento estabelece o código de conduta da Barth Ribeiro RH...",
  });

  // Financeiro
  const fin = mkFolder(root, "Financeiro");
  const y2024 = mkFolder(fin, "2024");
  mkFile(y2024, "Balancete-Jan.sheet", "sheet");
  mkFile(y2024, "Balancete-Fev.sheet", "sheet");
  mkFile(y2024, "Balancete-Mar.sheet", "sheet");
  mkFile(y2024, "DRE-Q1.pdf", "pdf");
  const y2023 = mkFolder(fin, "2023");
  mkFile(y2023, "Balanço-Anual.pdf", "pdf");
  mkFile(y2023, "Impostos.sheet", "sheet");

  // RH
  const rh = mkFolder(root, "RH");
  const colab = mkFolder(rh, "Colaboradores");
  mkFile(colab, "Ficha-João-Silva.doc", "doc");
  mkFile(colab, "Ficha-Maria-Santos.doc", "doc");
  mkFile(colab, "Ficha-Pedro-Costa.doc", "doc");
  const recrutamento = mkFolder(rh, "Recrutamento");
  mkFile(recrutamento, "Vagas-Abertas.sheet", "sheet");
  mkFile(recrutamento, "Curriculos.txt", "text", {
    textContent: "Lista de candidatos ativos:\n\n1. Ana Paula — Analista Fiscal\n2. Bruno Lima — Contador Sênior\n3. Carla Souza — Auxiliar RH",
  });

  // Projetos
  const proj = mkFolder(root, "Projetos");
  const website = mkFolder(proj, "Website");
  mkFile(website, "briefing.txt", "text", {
    textContent: "Briefing do novo site institucional.\nPaleta: dourado, preto e branco.\nEntrega: Q4 2024.",
  });
  mkFile(website, "logo.png", "image", {
    imageUrl: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400",
  });
  mkFile(website, "mockup-home.png", "image", {
    imageUrl: "https://images.unsplash.com/photo-1467232004584-a241de8bcf5d?w=400",
  });
  const marketing = mkFolder(proj, "Marketing");
  mkFile(marketing, "Campanha-Q4.pdf", "pdf");
  mkFile(marketing, "Redes-Sociais.sheet", "sheet");

  return tree;
}
