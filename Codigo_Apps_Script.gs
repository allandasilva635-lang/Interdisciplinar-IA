/**
 * API pública de RESULTADOS AGREGADOS da pesquisa.
 * Abra a planilha de respostas do Google Forms > Extensões > Apps Script
 * e cole este código. Não retorna nomes, e-mails ou respostas individuais.
 */
function doGet(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheets()[0];
  var values = sheet.getDataRange().getDisplayValues();
  var result = { totalRespostas: 0, perguntas: [] };

  if (values.length > 1) {
    var headers = values[0];
    var rows = values.slice(1).filter(function(row) {
      return row.some(function(cell) { return String(cell).trim() !== ""; });
    });
    result.totalRespostas = rows.length;

    headers.forEach(function(header, col) {
      var title = String(header || "").trim();
      if (!title || /^(carimbo de data\/hora|timestamp)$/i.test(title)) return;
      // Evita publicar colunas que possam conter dados pessoais.
      if (/(nome|e-?mail|telefone|celular|cpf|matr[ií]cula|endere[cç]o)/i.test(title)) return;

      var counts = {};
      rows.forEach(function(row) {
        var answer = String(row[col] || "").trim();
        if (!answer) return;
        // Limita textos muito longos para manter os gráficos legíveis.
        if (answer.length > 100) answer = answer.substring(0, 97) + "...";
        counts[answer] = (counts[answer] || 0) + 1;
      });

      var answers = Object.keys(counts).map(function(answer) {
        return { opcao: answer, quantidade: counts[answer] };
      }).sort(function(a, b) { return b.quantidade - a.quantidade; });

      if (answers.length) {
        result.perguntas.push({ titulo: title, respostas: answers });
      }
    });
  }

  var callback = e && e.parameter ? e.parameter.callback : "";
  var output = JSON.stringify(result);
  if (callback && /^[A-Za-z_$][0-9A-Za-z_$\.]*$/.test(callback)) {
    return ContentService.createTextOutput(callback + "(" + output + ");")
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(output)
    .setMimeType(ContentService.MimeType.JSON);
}
