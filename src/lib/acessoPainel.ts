/*
 * Acesso do painel no MODO LOCAL (enquanto o Firebase não está configurado,
 * ou seja, enquanto src/lib/firebase/projetos.ts não tem o firebaseConfig).
 *
 * Nesse modo o que se salva no painel fica só no navegador de quem editou,
 * então este usuário e senha não protegem nada de quem visita o site: servem
 * só pra porta de entrada da fase de testes. Por isso aparecem na apresentação.
 * Quando o Firebase for configurado, o login passa a ser o Firebase
 * Authentication (e-mail e senha) e este arquivo deixa de ser usado.
 */
export const USUARIO = "brunna";
export const SENHA = "brupater";
