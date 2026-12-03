# ICON — Direção visual e critérios de revisão

**Revisão:** 03/12/2026  
**Site:** https://joaopedroalves-alt.github.io/ICON/

## Produto e públicos

O ICON apresenta áreas de cognição, neuropsicologia e saúde mental em uma página institucional. A mesma aplicação contém quatro áreas operacionais de interface: administração, profissional, secretaria e paciente. Os painéis organizam informações de agenda, solicitações, cadastros e documentos; nesta implementação, os registros são locais e de exemplo.

A interface precisa conciliar duas qualidades: **clareza de leitura e operação** nos painéis e **credibilidade com acolhimento** na apresentação institucional.

## Direção artística

O caráter da marca é técnico e humano, sem recorrer a slogans de inovação ou à estética genérica de aplicativos de consumo. A comunicação prioriza termos concretos: avaliação, acompanhamento, documentos, agenda, memória, atenção e cognição.

| Elemento | Decisão |
| --- | --- |
| Tipografia | Inter para interface e conteúdo; Instrument Serif apenas nos trechos editoriais já existentes do site |
| Azul-oceano | `#17465B` — navegação, ações principais e estruturas de orientação |
| Grafite | `#303B43` — texto e hierarquia principal |
| Marfim | `#F5F1E7` — fundo editorial de áreas selecionadas |
| Azul-claro | `#B9D9E8` e `#78BBD2` — contraste e foco |
| Verde-água | `#83C8B7` — ações e estados selecionados |
| Superfícies | Bordas discretas, raios controlados, sombras pouco pronunciadas |
| Movimento | Transições rápidas em controles; preferência do usuário por movimento reduzido respeitada |

## Padrões de componentes

- A hierarquia de cada painel parte da navegação lateral, passa pela barra superior, pelo título da seção e só então pelos filtros, tabelas e detalhes.
- Indicadores resumem os dados locais exibidos nos painéis; não devem ser entendidos como estatísticas de uma clínica real.
- Cards são usados para agrupamentos específicos. Tabelas e listas continuam sendo os principais elementos de consulta e operação.
- Formulários, botões, links e controles receberam estados de foco mais explícitos.
- O site institucional usa espaço negativo e assimetria apenas onde favorecem a leitura e a relação entre texto e imagem.
- O cérebro 3D, o login de teste, a integração entre os painéis, o armazenamento local e a opção de tema escuro foram preservados.

## Critérios de integridade e limitações

Foram checados por leitura de código: existência dos arquivos CSS/JS referenciados, sintaxe dos scripts, identidade dos seletores e integridade estrutural do CSS. O bloco de estilos legado foi removido; as seis seções ativas e as declarações de tema escuro foram mantidas.

**Atenção:** a abertura do site publicado no navegador do ambiente de análise foi bloqueada. Por isso, não há validação visual concluída nas resoluções de 1920, 1440, 1024, 768 e 390 px, nem garantia de que todas as operações foram exercitadas manualmente. Não confundir revisão estática com teste ponta a ponta.

Checklist de verificação visual e funcional para a publicação:
1. Página inicial: navegação, especialidades, serviços, imagem institucional e cérebro 3D.
2. Login: usuários `admin`, `medico`, `secretario` e `paciente`; senha de teste `1234`.
3. Painéis: sidebar, busca, modais, ações, mensagens e estados de listas.
4. Fluxo local: criar solicitação no paciente, conferir na secretaria, atualizar e revisar nos demais painéis.
5. Tema claro/escuro: legibilidade de tabelas, formulários, popovers e diálogos.
6. Responsividade: verificar larguras de 1920, 1440, 1024, 768 e 390 px.
7. Navegação por teclado, foco visível, zoom e preferência por movimento reduzido.

## Reversibilidade

A versão anterior às alterações está preservada em:
`backup/antes-refinamento-premium-2026-12-03`.

Sem servidor e autenticação de produção, os dados locais e o login não devem ser usados com dados reais de pacientes.
