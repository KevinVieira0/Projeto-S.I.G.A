export const formatosDeTabela = ["csv", "xls", "json"];

export function gerarArquivoTabela(formato, colunas, dados, planilha) {
  if (formato === "csv") {
    const cabecalho = colunas.map(([rotulo]) => formatarCelulaCsv(rotulo));
    const linhas = dados.map((item) =>
      colunas.map(([, chave]) => formatarCelulaCsv(item[chave])),
    );
    const csv = [cabecalho, ...linhas]
      .map((linha) => linha.join(";"))
      .join("\r\n");
    return { conteudo: `\uFEFF${csv}`, tipo: "text/csv;charset=utf-8;" };
  }
  if (formato === "xls") {
    return {
      conteudo: criarExcelXml(colunas, dados, planilha),
      tipo: "application/vnd.ms-excel;charset=utf-8;",
    };
  }
  return {
    conteudo: JSON.stringify(dados, null, 2),
    tipo: "application/json;charset=utf-8",
  };
}

function formatarCelulaCsv(valor) {
  return `"${neutralizarFormula(valor).replace(/"/g, '""')}"`;
}

function criarExcelXml(colunas, dados, planilha) {
  const cabecalho = colunas
    .map(
      ([rotulo]) =>
        `<Cell ss:StyleID="Header"><Data ss:Type="String">${escaparXml(rotulo)}</Data></Cell>`,
    )
    .join("");
  const linhas = dados
    .map((item) => {
      const celulas = colunas
        .map(([, chave]) => {
          const valor = neutralizarFormula(item[chave]);
          return `<Cell><Data ss:Type="String">${escaparXml(valor)}</Data></Cell>`;
        })
        .join("");
      return `<Row>${celulas}</Row>`;
    })
    .join("");

  return `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="Header"><Font ss:Bold="1"/></Style>
 </Styles>
 <Worksheet ss:Name="${escaparXml(planilha)}">
  <Table>
   <Row>${cabecalho}</Row>
   ${linhas}
  </Table>
 </Worksheet>
</Workbook>`;
}

function neutralizarFormula(valor) {
  const texto = String(valor ?? "");
  return /^(?:[\t\r\n]|\s*[=+\-@])/.test(texto) ? `'${texto}` : texto;
}

function escaparXml(valor) {
  return String(valor ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
