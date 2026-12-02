import { FirebaseError } from "firebase/app";
import {
  browserSessionPersistence,
  connectAuthEmulator,
  getAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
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

/** E-mail de redefinição do próprio Firebase. A senha nunca passa por chat. */
export function enviarRedefinicao(email: string): Promise<void> {
  if (MODO_LOCAL) return Promise.reject(new Error("No modo local não há redefinição de senha."));
  return sendPasswordResetEmail(autenticacao(), email.trim());
}
