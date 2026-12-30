import { connectStorageEmulator, getDownloadURL, getStorage, ref, uploadBytes, type FirebaseStorage } from "firebase/storage";
import { firebaseApp } from "./config";
import { EH_EMULADOR, MODO_LOCAL } from "./projetos";

/**
 * Envio de imagens do painel para o Firebase Storage.
 *
 * O painel já reduz a imagem e a redesenha num canvas antes de chamar aqui
 * (processarImagem em motor.ts). Isso apaga os dados escondidos da foto,
 * como a localização GPS do celular. Aqui ela só é enviada.
 *
 * O banco guarda apenas o endereço (https) devolvido pelo Storage.
 * Quem pode enviar é decidido por storage.rules (só admins, só imagem, até 3 MB).
 * No MODO LOCAL (Firebase não configurado) a imagem continua como texto (data URL).
 * Só o painel importa este arquivo.
 */
type Cache = { storage?: FirebaseStorage };
const cache = globalThis as typeof globalThis & { __brupaterStorage?: Cache };
const instancias: Cache = (cache.__brupaterStorage ??= {});

function armazenamento(): FirebaseStorage {
  if (!instancias.storage) {
    const st = getStorage(firebaseApp());
    if (EH_EMULADOR) connectStorageEmulator(st, "127.0.0.1", 9199);
    instancias.storage = st;
  }
  return instancias.storage;
}

/** nome que as regras aceitam: letras minúsculas, números e hífen */
function nomeNovo(ext: string): string {
  const aleatorio = Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, "0")).join("");
  return Date.now().toString(36) + "-" + aleatorio + "." + ext;
}

/**
 * Recebe a imagem já processada (data URL webp ou jpeg) e devolve o endereço
 * que vai para o conteúdo do site.
 */
export async function enviarImagem(dataUrl: string): Promise<string> {
  if (MODO_LOCAL) return dataUrl;
  const blob = await (await fetch(dataUrl)).blob();
  const tipo = blob.type === "image/webp" ? "image/webp" : blob.type === "image/png" ? "image/png" : "image/jpeg";
  const ext = tipo === "image/webp" ? "webp" : tipo === "image/png" ? "png" : "jpg";
  if (blob.size >= 3 * 1024 * 1024) throw new Error("Essa imagem ficou grande demais (3 MB). Tente uma menor.");
  const caminho = "imagens/" + new Date().getFullYear() + "/" + nomeNovo(ext);
  const destino = ref(armazenamento(), caminho);
  await uploadBytes(destino, blob, {
    contentType: tipo,
    // o arquivo nunca muda (imagem nova = nome novo), então o navegador pode guardar por 1 ano
    cacheControl: "public, max-age=31536000, immutable",
  });
  return getDownloadURL(destino);
}
