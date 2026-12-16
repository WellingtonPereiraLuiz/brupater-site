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

/**
 * Login do painel.
 *
 * Requer Firebase Authentication. A sessão é mantida apenas por aba.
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

export async function entrar(email: string, senha: string): Promise<Usuario> {
  if (MODO_LOCAL) throw new Error("O painel precisa do Firebase Authentication.");
  const auth = autenticacao();
  await instancias.persistencia;
  const { user } = await signInWithEmailAndPassword(auth, email.trim(), senha);
  return { uid: user.uid, email: user.email };
}

export async function sair(): Promise<void> {
  if (MODO_LOCAL) return;
  return signOut(autenticacao());
}

export function ouvirUsuario(aoMudar: (usuario: Usuario | null) => void): Unsubscribe {
  if (MODO_LOCAL) {
    aoMudar(null);
    return () => {};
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
