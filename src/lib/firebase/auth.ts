import { FirebaseError } from "firebase/app";
import {
  EmailAuthProvider,
  browserSessionPersistence,
  connectAuthEmulator,
  getAuth,
  onAuthStateChanged,
  reauthenticateWithCredential,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  type Auth,
  type Unsubscribe,
} from "firebase/auth";
import { firebaseApp } from "./config";
import { EH_EMULADOR, MODO_LOCAL } from "./projetos";
import { SENHA, USUARIO } from "../acessoPainel";

/**
 * Login do painel.
 *
 * - Com o Firebase configurado: Firebase Authentication (e-mail e senha).
 * - MODO LOCAL (Firebase ainda não configurado): usuário e senha de
 *   src/lib/acessoPainel.ts, guardados na sessão da aba. Sem isso o painel
 *   quebrava com "auth/invalid-api-key" e caía na página de erro.
 *
 * Nos dois casos a sessão é por aba: fechou a aba, precisa entrar de novo.
 * Só o painel importa este arquivo.
 */
type Cache = { auth?: Auth; persistencia?: Promise<void> };
const cache = globalThis as typeof globalThis & { __brupaterAuth?: Cache };
const instancias: Cache = (cache.__brupaterAuth ??= {});

export function autenticacao(): Auth {
  if (!instancias.auth) {
    const auth = getAuth(firebaseApp());
    if (EH_EMULADOR) {
      connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
    }
    instancias.persistencia = setPersistence(auth, browserSessionPersistence);
    instancias.auth = auth;
  }
  return instancias.auth;
}

export type Usuario = { uid: string; email: string | null };

/* ---------- modo local ---------- */
const CHAVE_SESSAO = "brupater:painel";
const USUARIO_LOCAL: Usuario = { uid: "local", email: null };
const ouvintesLocais = new Set<(usuario: Usuario | null) => void>();

function usuarioLocal(): Usuario | null {
  try {
    return sessionStorage.getItem(CHAVE_SESSAO) === "1" ? USUARIO_LOCAL : null;
  } catch {
    return null;
  }
}

function avisarLocais(): void {
  const u = usuarioLocal();
  ouvintesLocais.forEach((f) => f(u));
}

/* ---------- login ---------- */

export async function entrar(email: string, senha: string): Promise<Usuario> {
  if (MODO_LOCAL) {
    if (email.trim().toLowerCase() !== USUARIO || senha !== SENHA) {
      throw new FirebaseError("auth/invalid-credential", "Usuário ou senha incorretos.");
    }
    try {
      sessionStorage.setItem(CHAVE_SESSAO, "1");
    } catch {
      /* sem armazenamento: o login vale só até recarregar */
    }
    avisarLocais();
    return USUARIO_LOCAL;
  }
  const auth = autenticacao();
  await instancias.persistencia;
  const { user } = await signInWithEmailAndPassword(auth, email.trim(), senha);
  return { uid: user.uid, email: user.email };
}

export async function sair(): Promise<void> {
  if (MODO_LOCAL) {
    try {
      sessionStorage.removeItem(CHAVE_SESSAO);
    } catch {
      /* sem armazenamento */
    }
    avisarLocais();
    return;
  }
  return signOut(autenticacao());
}

export function ouvirUsuario(aoMudar: (usuario: Usuario | null) => void): Unsubscribe {
  if (MODO_LOCAL) {
    ouvintesLocais.add(aoMudar);
    aoMudar(usuarioLocal());
    return () => {
      ouvintesLocais.delete(aoMudar);
    };
  }
  return onAuthStateChanged(autenticacao(), (user) => {
    aoMudar(user ? { uid: user.uid, email: user.email } : null);
  });
}

/**
 * A Bru troca a própria senha pelo painel (aba "Minha conta").
 * Pede a senha atual de novo antes: quem achar o painel aberto não consegue
 * trocar a senha e trancar a dona da conta do lado de fora.
 * A política de senha do Firebase (mínimo de 12, modo "Require") também vale aqui.
 * Esqueceu a senha? Não há redefinição pelo site: o Wellington cria uma
 * senha provisória pelo console do Firebase.
 */
export async function trocarSenha(atual: string, nova: string): Promise<void> {
  if (MODO_LOCAL) throw new Error("No modo local a senha fica no código e não dá para trocar pelo painel.");
  const user = autenticacao().currentUser;
  if (!user || !user.email) throw new Error("Saia e entre de novo antes de trocar a senha.");
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, atual));
  await updatePassword(user, nova);
}

/** e-mail de quem está logado (para mostrar na aba "Minha conta") */
export function emailAtual(): string | null {
  return MODO_LOCAL ? null : autenticacao().currentUser?.email ?? null;
}
