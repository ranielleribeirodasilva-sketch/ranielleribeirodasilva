const express = require('express');
const app = express();

// Middlewares para o Express entender JSON e formulários HTML
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Serve os arquivos da pasta 'public' automaticamente
app.use(express.static('public'));

// Banco de dados em memória
const empresas = [];

// =============================================================
// ATIVIDADE: REFATORAÇÃO DO CARRINHO DE COMPRAS (ES6+)
// =============================================================
const IMPOSTO_GLOBAL = 0.10; // 1. Imposto transformado em constante

const meuCarrinho = {
  produtos: [],

  // 2. Método do objeto usando sintaxe curta (Method Shorthand)
  adicionarProduto(nome, preco) { 
    // 3. Criação do objeto usando Property Shorthand (nome e preco)
    const novoProduto = { nome, preco }; 
    this.produtos.push(novoProduto);
  },

  // 2. Método do objeto usando sintaxe curta (Method Shorthand)
  gerarRecibo() {
    // 4. Substituição do loop for por .reduce() com Arrow Function concisa
    const total = this.produtos.reduce((acumulador, produto) => acumulador + produto.preco, 0);
    
    const totalComImposto = total + (total * IMPOSTO_GLOBAL);
    
    // 5. Retorno utilizando Template String
    return `Total da compra: R$ ${totalComImposto.toFixed(2)}`;
  }
};
// =============================================================

// -------------------------------------------------------------
// ROTAS DE CADASTRO (POST e GET)
// -------------------------------------------------------------

// Rota POST para receber o formulário do HTML de Empresa
app.post('/empresa', (req, res) => {
    const { nome, cnpj, endereco, culinaria, taxaEntrega } = req.body;
    
    const novaEmpresa = {
        id: Date.now(), // Gera um ID único baseado no timestamp atual
        nome, 
        cnpj, 
        endereco, 
        culinaria,
        taxaEntrega: parseFloat(taxaEntrega), // Garante que a taxa vire um número
        produtos: [] // Inicializa sem nenhum produto cadastrado
    };

    empresas.push(novaEmpresa);

    // Resposta com um link/botão para voltar ao formulário
    res.send(`
        <h2>Empresa cadastrada com sucesso!</h2>
        <pre>${JSON.stringify(novaEmpresa, null, 2)}</pre>
        <br>
        <a href="/" style="padding: 10px 20px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px;">Cadastrar Outra Empresa</a>
    `);
});

// Rota GET para listar todas as empresas cadastradas
app.get('/empresas', (req, res) => {
    res.json(empresas);
});

// Rota POST para cadastrar produtos em uma empresa
app.post('/produto/:empresaId', (req, res) => {
    // Convertendo o parâmetro para número para bater com o ID do Date.now()
    const empresa = empresas.find(e => e.id === parseInt(req.params.empresaId));
    
    if (!empresa) {
        return res.status(404).json({ erro: 'Empresa não encontrada' });
    }

    const { nome, descricao, preco, categoria } = req.body;

    const produto = {
        id: Date.now(),
        nome,
        descricao,
        preco: parseFloat(preco),
        categoria: categoria.toLowerCase(), // Deixa em minúsculo para facilitar filtros
        disponivel: true // Por padrão, entra disponível
    };

    // Empurra o produto para dentro da empresa específica
    empresa.produtos.push(produto);

    res.json({ mensagem: 'Produto adicionado!', empresaAfetada: empresa.nome, produto });
});

// -------------------------------------------------------------
// FASE 4 - ROTAS DE RELATÓRIO (MÉTODOS DE ARRAY)
// -------------------------------------------------------------

// Rota 1: Usando o método .map() para simplificar o cardápio
app.get('/relatorio/cardapio/:empresaId', (req, res) => {
    const empresaIdNum = parseInt(req.params.empresaId);
    const empresa = empresas.find(e => e.id === empresaIdNum);

    if (!empresa) {
        return res.status(404).json({ erro: 'Empresa não encontrada' });
    }

    // O .map() transforma os dados retornando um novo array modificado
    const cardapioSimplificado = empresa.produtos.map(produto => {
        return {
            nome: produto.nome,
            precoFormatado: `R$ ${produto.preco.toFixed(2).replace('.', ',')}`,
            categoria: produto.categoria
        };
    });

    res.json(cardapioSimplificado);
});

// Rota 2: Usando o método .filter() para filtrar por categoria e disponibilidade
app.get('/relatorio/categoria/:empresaId/:categoria', (req, res) => {
    const empresaIdNum = parseInt(req.params.empresaId);
    const empresa = empresas.find(e => e.id === empresaIdNum);

    if (!empresa) {
        return res.status(404).json({ erro: 'Empresa não encontrada' });
    }

    // Pega a categoria vinda da URL e põe em minúsculo para bater com o cadastro
    const categoriaFiltro = req.params.categoria.toLowerCase();

    // O .filter() analisa cada produto. Se retornar true, o produto entra no novo array.
    const produtosFiltrados = empresa.produtos.filter(produto => {
        const mesmaCategoria = produto.categoria === categoriaFiltro;
        const estaDisponivel = produto.disponivel === true;
        
        return mesmaCategoria && estaDisponivel;
    });

    res.json(produtosFiltrados);
});

// Rota 3: Usando o método .reduce() para somar os preços do cardápio
app.get('/relatorio/total/:empresaId', (req, res) => {
    const empresaIdNum = parseInt(req.params.empresaId);
    const empresa = empresas.find(e => e.id === empresaIdNum);

    if (!empresa) {
        return res.status(404).json({ erro: 'Empresa não encontrada' });
    }

    // O .reduce() recebe uma função com o acumulador (acc) e o item atual (produto).
    // O número '0' no final é o VALOR INICIAL do acumulador.
    const valorTotalCardapio = empresa.produtos.reduce((acumulador, produto) => {
        return acumulador + produto.preco;
    }, 0);

    // Retorna um JSON com o nome da empresa e o valor total calculado
    res.json({
        empresa: empresa.nome,
        totalProdutos: empresa.produtos.length,
        valorTotalCardapio: `R$ ${valorTotalCardapio.toFixed(2).replace('.', ',')}`
    });
});

// Rota 4: Usando for...of para percorrer todas as empresas e gerar um resumo geral
app.get('/relatorio/resumo', (req, res) => {
    const resumoGeral = [];

    // O loop for...of passa por cada empresa dentro do array 'empresas'
    for (const empresa of empresas) {
        // Usamos o .reduce() aqui dentro para somar os preços dos produtos desta empresa específica
        const totalPreco = empresa.produtos.reduce((acc, produto) => acc + produto.preco, 0);
        
        // Se a empresa tiver produtos, calcula a média. Se não tiver, a média é 0 (evita divisão por zero)
        const mediaPreco = empresa.produtos.length > 0 
            ? totalPreco / empresa.produtos.length 
            : 0;

        // Monta o objeto resumido e joga para dentro do nosso array de resumo geral
        resumoGeral.push({
            empresa: empresa.nome,
            totalProdutos: empresa.produtos.length,
            precoMedio: `R$ ${mediaPreco.toFixed(2).replace('.', ',')}`
        });
    }

    // Devolve o painel completo com o resumo de todas as empresas
    res.json(resumoGeral);
});

// Fase 5: Rota de Simulação de Pedido (Checkout)
app.post('/pedido', (req, res) => {
    // O cliente vai enviar o ID da empresa, a lista com os IDs dos produtos escolhidos e o cupom
    const { empresaId, produtosIds, cupom } = req.body;

    // 1. Encontra a empresa do pedido
    const empresa = empresas.find(e => e.id === parseInt(empresaId));
    if (!empresa) {
        return res.status(404).json({ erro: 'Empresa não encontrada para realizar o pedido.' });
    }

    // 2. Filtra os produtos da empresa para pegar apenas os que o usuário enviou na lista 'produtosIds'
    // O método .includes() verifica se o ID do produto está dentro do array recebido
    const produtosEscolhidos = empresa.produtos.filter(produto => 
        produtosIds.includes(produto.id)
    );

    if (produtosEscolhidos.length === 0) {
        return res.status(400).json({ erro: 'Nenhum produto válido foi selecionado.' });
    }

    // 3. Soma o valor de todos os produtos escolhidos usando .reduce()
    const subtotal = produtosEscolhidos.reduce((acc, produto) => acc + produto.preco, 0);

    // 4. Aplica a lógica do Cupom de Desconto
    let desconto = 0;
    if (cupom && cupom.toUpperCase() === 'DEV10') {
        desconto = subtotal * 0.10; // 10% de desconto sobre o valor dos produtos
    }

    // 5. Calcula o valor final (Produtos + Taxa de Entrega - Desconto)
    const totalFinal = subtotal + empresa.taxaEntrega - desconto;

    // 6. Retorna o resumo completo do pedido para o cliente
    res.json({
        status: 'Pedido recebido com sucesso!',
        restaurante: empresa.nome,
        itensPedidos: produtosEscolhidos.map(p => ({ nome: p.nome, preco: p.preco })),
        financeiro: {
            subtotalProdutos: `R$ ${subtotal.toFixed(2).replace('.', ',')}`,
            taxaEntrega: `R$ ${empresa.taxaEntrega.toFixed(2).replace('.', ',')}`,
            descontoAplicado: `R$ ${desconto.toFixed(2).replace('.', ',')}`,
            totalAPagar: `R$ ${totalFinal.toFixed(2).replace('.', ',')}`
        }
    });
});

// -------------------------------------------------------------
// INICIALIZAÇÃO DO SERVIDOR (Sempre a última coisa do arquivo)
// -------------------------------------------------------------
app.listen(3000, () => {
    console.log('Servidor rodando em http://localhost:3000');
});