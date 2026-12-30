import type { FirebaseOptions } from "firebase/app";

/**
 * Configuração dos projetos Firebase do site.
 *
 * O firebaseConfig do app web pode ficar no código: ele identifica o projeto,
 * não dá acesso. Quem protege os dados são as regras (firestore.rules).
 * Chave de conta de serviço (.json com chave privada) NUNCA entra aqui.
 *
 * Copiado do console: Configurações do projeto → Seus apps → app Web → firebaseConfig.
 * Hoje só existe o projeto de produção (brupater-site). Para testes use o
 * emulador local (npm run emuladores); dev e staging ficam vazios.
 */
export type Ambiente = "emulador" | "dev" | "staging" | "prod";

const PENDENTE: FirebaseOptions = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: "",
};

export const CONFIGS: Record<Ambiente, FirebaseOptions> = {
  // Projeto "demo-*": só existe no emulador local, não toca a nuvem.
  emulador: {
    apiKey: "demo-chave",
    authDomain: "demo-brupater.firebaseapp.com",
    projectId: "demo-brupater",
    storageBucket: "demo-brupater.appspot.com",
  },
  dev: PENDENTE,
  staging: PENDENTE,
  // Projeto brupater-site (dono: Wellington). Criado em dez/2026.
  prod: {
    apiKey: "AIzaSyC9Rjwqktm7ST5R9bGCC0DhqZ14777RiB4",
    authDomain: "brupater-site.firebaseapp.com",
    projectId: "brupater-site",
    storageBucket: "brupater-site.firebasestorage.app",
    messagingSenderId: "92658670453",
    appId: "1:92658670453:web:098c6f6180d025180c913c",
  },
};

function lerAmbiente(): Ambiente {
  // Referência literal: o Next.js só embute NEXT_PUBLIC_* escritas assim.
  const valor = process.env.NEXT_PUBLIC_FIREBASE_AMBIENTE;
  if (valor === "emulador" || valor === "dev" || valor === "staging" || valor === "prod") {
    return valor;
  }
  return process.env.NODE_ENV === "production" ? "prod" : "emulador";
}

export const AMBIENTE: Ambiente = lerAmbiente();
export const EH_EMULADOR = AMBIENTE === "emulador";

/** Sem projectId o site funciona só com cópia local + PADRAO, sem quebrar. */
export function configPronta(): boolean {
  return Boolean(CONFIGS[AMBIENTE].projectId && CONFIGS[AMBIENTE].apiKey);
}

/**
 * MODO LOCAL: o Firebase do ambiente ainda não foi preenchido.
 * O painel entra com o usuário e a senha de src/lib/acessoPainel.ts e salva
 * no navegador de quem editou (como antes do banco). Assim que o firebaseConfig
 * for colado acima, o site passa a usar o Firestore e o login do Firebase sozinho.
 */
export const MODO_LOCAL = !configPronta();
