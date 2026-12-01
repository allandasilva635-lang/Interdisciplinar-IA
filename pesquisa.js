(function () {
    "use strict";

    const config = window.CONFIG_PESQUISA || {};
    const formContainer = document.getElementById("form-container");
    const formAviso = document.getElementById("form-aviso");
    const status = document.getElementById("status-resultados");
    const atualizar = document.getElementById("atualizar-resultados");

    function configurarFormulario() {
        const url = (config.FORM_URL || "").trim();
        if (!url) {
            formAviso.textContent = "Adicione o link de incorporação do Google Forms em config.js.";
            return;
        }
        if (!/^https:\/\/docs\.google\.com\/forms\/d\/e\/.+\/viewform/.test(url)) {
            formAviso.textContent = "O link configurado parece incorreto. Use o link de incorporação do Google Forms.";
            return;
        }
        const iframe = document.createElement("iframe");
        iframe.src = url + (url.includes("?") ? "&" : "?") + "embedded=true";
        iframe.title = "Formulário de pesquisa sobre inteligência artificial";
        iframe.loading = "lazy";
        iframe.referrerPolicy = "strict-origin-when-cross-origin";
        formContainer.replaceChildren(iframe);
        formAviso.textContent = "Preencha o formulário abaixo. Após enviar, os resultados serão atualizados na próxima consulta.";
    }

    function elemento(tag, classe, texto) {
        const el = document.createElement(tag);
        if (classe) el.className = classe;
        if (texto !== undefined) el.textContent = texto;
        return el;
    }

    function renderizar(dados) {
        const total = Number(dados.totalRespostas || 0);
        document.getElementById("total-respostas").textContent = total;
        document.getElementById("ultima-atualizacao").textContent =
            new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

        const area = document.getElementById("graficos-resultados");
        area.replaceChildren();

        if (!Array.isArray(dados.perguntas) || dados.perguntas.length === 0) {
            area.append(elemento("p", "pesquisa-ajuda", "Ainda não há respostas suficientes para exibir resultados."));
            return;
        }

        dados.perguntas.forEach(function (pergunta) {
            const bloco = elemento("div", "grafico-pergunta");
            bloco.append(elemento("h4", "", pergunta.titulo || "Pergunta"));
            const respostas = Array.isArray(pergunta.respostas) ? pergunta.respostas : [];
            const max = Math.max(1, ...respostas.map(item => Number(item.quantidade || 0)));

            respostas.sort((a, b) => Number(b.quantidade) - Number(a.quantidade))
                .forEach(function (item) {
                    const linha = elemento("div", "barra-linha");
                    const rotulo = elemento("span", "barra-rotulo", item.opcao || "(sem resposta)");
                    const fundo = elemento("div", "barra-fundo");
                    const preenchida = elemento("div", "barra-preenchida");
                    preenchida.style.width = (Number(item.quantidade || 0) / max * 100) + "%";
                    fundo.append(preenchida);
                    const valor = elemento("span", "barra-valor", item.quantidade);
                    linha.append(rotulo, fundo, valor);
                    bloco.append(linha);
                });
            area.append(bloco);
        });
    }

    async function carregarResultados() {
        const url = (config.API_URL || "").trim();
        if (!url) {
            status.textContent = "Conexão ainda não configurada. Siga o arquivo LEIA-ME.txt para publicar a API.";
            status.classList.remove("erro");
            return;
        }
        atualizar.disabled = true;
        status.textContent = "Buscando respostas...";
        status.classList.remove("erro");
        try {
            const dados = await new Promise(function(resolve, reject) {
                const nomeCallback = "receberPesquisa_" + Date.now() + "_" + Math.floor(Math.random() * 10000);
                const script = document.createElement("script");
                const separador = url.includes("?") ? "&" : "?";
                const timeout = window.setTimeout(function() {
                    limpar();
                    reject(new Error("Tempo esgotado ao consultar a API."));
                }, 15000);
                function limpar() {
                    window.clearTimeout(timeout);
                    delete window[nomeCallback];
                    script.remove();
                }
                window[nomeCallback] = function(retorno) {
                    limpar();
                    resolve(retorno);
                };
                script.onerror = function() {
                    limpar();
                    reject(new Error("Falha ao acessar a API."));
                };
                script.src = url + separador + "callback=" + nomeCallback + "&t=" + Date.now();
                document.body.appendChild(script);
            });
            if (dados.erro) throw new Error(dados.erro);
            renderizar(dados);
            status.textContent = "Resultados carregados. A página consulta os dados novamente a cada 60 segundos.";
        } catch (erro) {
            status.textContent = "Não foi possível carregar os resultados. Confira a URL da API e as permissões de publicação.";
            status.classList.add("erro");
            console.error(erro);
        } finally {
            atualizar.disabled = false;
        }
    }

    configurarFormulario();
    atualizar.addEventListener("click", carregarResultados);
    carregarResultados();
    window.setInterval(carregarResultados, 60000);
})();
