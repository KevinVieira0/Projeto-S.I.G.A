import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  hkdfSync,
  randomBytes,
} from "node:crypto";

export function obterChaveCredenciais() {
  const valor = process.env.EMPRESA_CREDENCIAIS_CHAVE;
  return /^[a-f\d]{64}$/i.test(valor ?? "") ? Buffer.from(valor, "hex") : null;
}

function calcularReferencia(chave, id, senhaHash) {
  // Vincula a cópia à empresa, à chave e à versão usada no login.
  return createHmac("sha256", chave).update(`${id}:${senhaHash}`).digest("hex");
}

function chaveDaCifra(chave) {
  return Buffer.from(
    hkdfSync("sha256", chave, "", "siga/credenciais/empresa/v1", 32),
  );
}

export async function salvarCopiaDaSenha(
  transacao,
  chave,
  empresaId,
  senhaHash,
  senha,
) {
  const referencia = calcularReferencia(chave, empresaId, senhaHash);
  const nonce = randomBytes(12);
  const cifra = createCipheriv("aes-256-gcm", chaveDaCifra(chave), nonce);
  cifra.setAAD(Buffer.from(referencia, "hex"));
  const criptografada = Buffer.concat([
    cifra.update(senha, "utf8"),
    cifra.final(),
  ]);
  const dados = {
    referencia,
    senhaCifrada: Buffer.concat([nonce, cifra.getAuthTag(), criptografada]),
  };
  await transacao.credencialEmpresa.upsert({
    where: { empresaId },
    create: { empresaId, ...dados },
    update: dados,
  });
}

function decifrarSenha(chave, referencia, conteudo) {
  const nonce = conteudo.subarray(0, 12);
  const assinatura = conteudo.subarray(12, 28);
  const cifra = createDecipheriv("aes-256-gcm", chaveDaCifra(chave), nonce);
  cifra.setAAD(Buffer.from(referencia, "hex"));
  cifra.setAuthTag(assinatura);
  return Buffer.concat([
    cifra.update(conteudo.subarray(28)),
    cifra.final(),
  ]).toString("utf8");
}

export async function lerCredencial(prisma, id, revelar = false) {
  const chave = obterChaveCredenciais();
  if (!chave) return { estado: "indisponivel" };
  let empresa;
  try {
    empresa = await prisma.empresa.findUnique({
      where: { id },
      select: {
        autorizada: true,
        senhaHash: true,
        credencial: { select: { referencia: true, senhaCifrada: revelar } },
      },
    });
  } catch (erro) {
    if (erro.code === "P2021") return { estado: "indisponivel" };
    throw erro;
  }
  if (!empresa) return { estado: "inexistente" };
  const { credencial, autorizada, senhaHash } = empresa;
  if (
    !autorizada ||
    !senhaHash ||
    credencial?.referencia !== calcularReferencia(chave, id, senhaHash)
  ) {
    return { estado: "naoRegistrada" };
  }
  if (!revelar) return { estado: "disponivel" };
  try {
    return {
      estado: "disponivel",
      senha: decifrarSenha(
        chave,
        credencial.referencia,
        credencial.senhaCifrada,
      ),
    };
  } catch {
    return { estado: "naoRegistrada" };
  }
}
