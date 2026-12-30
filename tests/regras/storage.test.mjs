// Testes das regras do Storage (imagens do painel). Rodam só no emulador.
// Comando: npm run test:regras
import { after, before, beforeEach, test } from "node:test";
import { readFileSync } from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import { doc, setDoc } from "firebase/firestore";
import { deleteObject, getBytes, ref, uploadBytes } from "firebase/storage";

/** @type {import("@firebase/rules-unit-testing").RulesTestEnvironment} */
let amb;

before(async () => {
  amb = await initializeTestEnvironment({
    projectId: "demo-brupater",
    firestore: { rules: readFileSync("firestore.rules", "utf8"), host: "127.0.0.1", port: 8080 },
    storage: { rules: readFileSync("storage.rules", "utf8"), host: "127.0.0.1", port: 9199 },
  });
});

after(async () => {
  await amb?.cleanup();
});

beforeEach(async () => {
  await amb.clearFirestore();
  await amb.clearStorage();
  await amb.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), "admins/bru"), { nome: "Bru" });
    await uploadBytes(ref(ctx.storage(), "imagens/2026/existente-1234.webp"), new Uint8Array([1, 2, 3]), { contentType: "image/webp" });
  });
});

const imagem = (kb = 10) => new Uint8Array(kb * 1024);
const webp = { contentType: "image/webp" };
const st = (uid) => (uid ? amb.authenticatedContext(uid) : amb.unauthenticatedContext()).storage();

test("storage: visitante vê imagem", async () => {
  await assertSucceeds(getBytes(ref(st(), "imagens/2026/existente-1234.webp")));
});

test("storage: visitante não envia imagem", async () => {
  await assertFails(uploadBytes(ref(st(), "imagens/2026/nova-12345678.webp"), imagem(), webp));
});

test("storage: logado que não é admin não envia", async () => {
  await assertFails(uploadBytes(ref(st("estranho"), "imagens/2026/nova-12345678.webp"), imagem(), webp));
});

test("storage: admin envia imagem webp pequena", async () => {
  await assertSucceeds(uploadBytes(ref(st("bru"), "imagens/2026/nova-12345678.webp"), imagem(), webp));
});

test("storage: admin não envia arquivo que não é imagem", async () => {
  await assertFails(uploadBytes(ref(st("bru"), "imagens/2026/nova-12345678.webp"), imagem(), { contentType: "text/html" }));
  await assertFails(uploadBytes(ref(st("bru"), "imagens/2026/script-12345678.svg"), imagem(), { contentType: "image/svg+xml" }));
});

test("storage: admin não envia imagem de 3 MB ou mais", async () => {
  await assertFails(uploadBytes(ref(st("bru"), "imagens/2026/grande-12345678.webp"), imagem(3 * 1024), webp));
});

test("storage: admin não envia fora da pasta imagens nem com nome estranho", async () => {
  await assertFails(uploadBytes(ref(st("bru"), "outra/2026/nova-12345678.webp"), imagem(), webp));
  await assertFails(uploadBytes(ref(st("bru"), "imagens/abc/nova-12345678.webp"), imagem(), webp));
  await assertFails(uploadBytes(ref(st("bru"), "imagens/2026/Nome Com Espaço.webp"), imagem(), webp));
});

test("storage: admin não sobrescreve imagem existente", async () => {
  await assertFails(uploadBytes(ref(st("bru"), "imagens/2026/existente-1234.webp"), imagem(), webp));
});

test("storage: só admin apaga", async () => {
  await assertFails(deleteObject(ref(st("estranho"), "imagens/2026/existente-1234.webp")));
  await assertSucceeds(deleteObject(ref(st("bru"), "imagens/2026/existente-1234.webp")));
});
