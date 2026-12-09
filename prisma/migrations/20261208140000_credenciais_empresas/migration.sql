CREATE TABLE "credenciais_empresas" (
    "empresa_id" TEXT NOT NULL,
    "referencia" CHAR(64) NOT NULL,
    "senha_cifrada" BYTEA NOT NULL,

    CONSTRAINT "credenciais_empresas_pkey" PRIMARY KEY ("empresa_id")
);

ALTER TABLE "credenciais_empresas"
    ADD CONSTRAINT "credenciais_empresas_empresa_id_fkey"
    FOREIGN KEY ("empresa_id") REFERENCES "empresas"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
