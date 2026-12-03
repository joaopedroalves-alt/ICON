(() => {
    'use strict';
    const $ = (s, root = document) => root.querySelector(s);
    const $$ = (s, root = document) => [...root.querySelectorAll(s)];
    const menuButton = $('.menu-toggle');
    const mobileMenu = $('#mobile-menu');
    const header = $('#cabecalho');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function closeMenu() { mobileMenu.hidden = true; menuButton.setAttribute('aria-expanded', 'false'); menuButton.setAttribute('aria-label', 'Abrir menu'); document.body.classList.remove('menu-is-open'); }
    menuButton.addEventListener('click', () => { const opening = mobileMenu.hidden; mobileMenu.hidden = !opening; menuButton.setAttribute('aria-expanded', String(opening)); menuButton.setAttribute('aria-label', opening ? 'Fechar menu' : 'Abrir menu'); document.body.classList.toggle('menu-is-open', opening); });
    $$('a', mobileMenu).forEach(a => a.addEventListener('click', closeMenu));
    window.addEventListener('resize', () => { if (innerWidth > 980 && !mobileMenu.hidden) closeMenu(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !mobileMenu.hidden) closeMenu(); });
    document.addEventListener('pointerdown', e => { if (!mobileMenu.hidden && !header.contains(e.target)) closeMenu(); });
    window.addEventListener('scroll', () => header.classList.toggle('scrolled', window.scrollY > 12), { passive: true });
    header.classList.toggle('scrolled', scrollY > 12);
    $('#year').textContent = String(new Date().getFullYear());

    // Revelação progressiva: sem animações para quem prefere movimento reduzido.
    if ('IntersectionObserver' in window && !reduceMotion) {
      const io = new IntersectionObserver(entries => { entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('revealed'); io.unobserve(e.target); } }); }, { threshold: 0.10, rootMargin: '0px 0px -30px 0px' });
      $$('.reveal').forEach(el => io.observe(el));
    } else $$('.reveal').forEach(el => el.classList.add('revealed'));

    // Navegação: o navegador cuida da rolagem/âncoras; CSS aplica o offset do header.
    const navLinks = $$('.nav-desktop a');
    const sections = $$('main section[id]');
    if ('IntersectionObserver' in window) {
      const sectionObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          navLinks.forEach(a => a.classList.toggle('current', a.hash === '#' + entry.target.id));
        });
      }, { rootMargin: '-20% 0px -65% 0px' });
      sections.forEach(s => sectionObserver.observe(s));
    }

    // Sincroniza um único rótulo com o estado nativo de cada cartão.
    // Evita exibir simultaneamente "Ver detalhes" e "Fechar detalhes".
    document.querySelectorAll('.specialty-card').forEach(card => {
      const label = $('.specialty-action-label', card);
      if (!label) return;
      const updateLabel = () => { label.textContent = card.open ? 'Fechar detalhes' : 'Ver detalhes'; };
      card.addEventListener('toggle', updateLabel);
      updateLabel();
    });

    // Layout das especialidades: três trilhas visuais independentes.
    // Cada card preserva sua posição na ordem original do HTML e do teclado.
    // Ao expandir, só os cards posteriores na mesma coluna são deslocados.
    const specialtyGrid = $('.specialty-grid');
    if (specialtyGrid) {
      const specialtyCards = $$('.specialty-card', specialtyGrid);
      let specialtyFrame = 0;
      // Desktop: 4 trilhas, mas 3 linhas visuais (3 + 3 + 2 cards).
      // Cards largos ocupam duas trilhas. A abertura só desloca os cards
      // abaixo nas trilhas que realmente são ocupadas.
      const desktopPositions = [
        [0, 2], [2, 1], [3, 1],
        [0, 1], [1, 1], [2, 2],
        [0, 2], [2, 2]
      ];

      const layoutSpecialties = () => {
        specialtyFrame = 0;
        const width = specialtyGrid.clientWidth;
        if (!width || !specialtyCards.length) return;

        const columns = window.matchMedia('(max-width: 620px)').matches ? 1 :
          window.matchMedia('(max-width: 980px)').matches ? 2 : 4;
        const gap = parseFloat(getComputedStyle(specialtyGrid).getPropertyValue('--specialty-gap')) || 12;
        const laneWidth = Math.max(0, (width - gap * (columns - 1)) / columns);
        const placements = specialtyCards.map((card, index) =>
          columns === 4 ? desktopPositions[index] : [index % columns, 1]
        );

        // Aplicar primeiro todas as larguras evita medidas inconsistentes.
        specialtyCards.forEach((card, index) => {
          const [start, span] = placements[index];
          card.style.width = `${laneWidth * span + gap * (span - 1)}px`;
          card.style.left = `${start * (laneWidth + gap)}px`;
        });
        specialtyGrid.classList.add('is-masonry');

        const laneBottom = Array(columns).fill(0);
        specialtyCards.forEach((card, index) => {
          const [start, span] = placements[index];
          const top = Math.max(...laneBottom.slice(start, start + span));
          card.style.top = `${top}px`;
          const bottom = top + card.getBoundingClientRect().height + gap;
          for (let lane = start; lane < start + span; lane++) laneBottom[lane] = bottom;
        });
        specialtyGrid.style.height = `${Math.max(0, ...laneBottom.map(h => h - gap))}px`;
      };
      const scheduleSpecialtyLayout = () => {
        if (!specialtyFrame) specialtyFrame = window.requestAnimationFrame(layoutSpecialties);
      };

      specialtyCards.forEach(card => card.addEventListener('toggle', scheduleSpecialtyLayout));
      window.addEventListener('resize', scheduleSpecialtyLayout, { passive: true });
      window.addEventListener('pageshow', scheduleSpecialtyLayout);

      if ('ResizeObserver' in window) {
        const observer = new ResizeObserver(scheduleSpecialtyLayout);
        specialtyCards.forEach(card => observer.observe(card));
      }
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(scheduleSpecialtyLayout);
      }
      layoutSpecialties();
    }

    // Serviços: independência vertical entre colunas, mantendo o grid original
    // (3 colunas no desktop, 2 no tablet e 1 no celular).
    const serviceGrid = $('.service-grid');
    if (serviceGrid) {
      const serviceCards = $$('details.service-card', serviceGrid);
      let serviceFrame = 0;

      const layoutServices = () => {
        serviceFrame = 0;
        const availableWidth = serviceGrid.clientWidth;
        if (!availableWidth || !serviceCards.length) return;

        const columns = window.matchMedia('(max-width: 520px)').matches ? 1 :
          window.matchMedia('(max-width: 860px)').matches ? 2 : 3;
        const computedGap = parseFloat(getComputedStyle(serviceGrid).columnGap);
        const gap = Number.isFinite(computedGap) ? computedGap : 14;
        const cardWidth = Math.max(0, (availableWidth - gap * (columns - 1)) / columns);

        serviceCards.forEach((card, index) => {
          card.style.width = `${cardWidth}px`;
          card.style.left = `${(index % columns) * (cardWidth + gap)}px`;
        });
        serviceGrid.classList.add('is-independent-layout');

        const bottom = Array(columns).fill(0);
        serviceCards.forEach((card, index) => {
          const column = index % columns;
          card.style.top = `${bottom[column]}px`;
          bottom[column] += card.getBoundingClientRect().height + gap;
        });
        serviceGrid.style.height = `${Math.max(0, ...bottom.map(height => height - gap))}px`;
      };

      const scheduleServiceLayout = () => {
        if (!serviceFrame) serviceFrame = window.requestAnimationFrame(layoutServices);
      };
      serviceCards.forEach(card => card.addEventListener('toggle', scheduleServiceLayout));
      window.addEventListener('resize', scheduleServiceLayout, { passive: true });
      window.addEventListener('pageshow', scheduleServiceLayout);
      if ('ResizeObserver' in window) {
        const observer = new ResizeObserver(scheduleServiceLayout);
        serviceCards.forEach(card => observer.observe(card));
      }
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(scheduleServiceLayout);
      }
      layoutServices();
    }

    // Equipe fictícia e filtros com atualização sem recarregar a página.
    const professionals = [
      ['Mariana Silva','Neuropsicologia','Neuropsicóloga','CRP 00/001XX'],
      ['João Oliveira','Neurologia','Neurologista','CRM 00/002XX'],
      ['Ana Souza','Psicologia','Psicóloga clínica','CRP 00/003XX'],
      ['Rafael Costa','Psiquiatria','Psiquiatra','CRM 00/004XX'],
      ['Camila Mendes','Neuropsicologia','Neuropsicóloga','CRP 00/005XX'],
      ['Lucas Ferreira','Psicologia','Psicólogo clínico','CRP 00/006XX'],
      ['Beatriz Almeida','Psicologia','Psicóloga clínica','CRP 00/007XX'],
      ['Isabela Rocha','Neuropsicologia','Neuropsicóloga','CRP 00/008XX'],
      ['Gabriel Martins','Neurologia','Neurologista','CRM 00/009XX'],
      ['Laura Ribeiro','Psiquiatria','Psiquiatra','CRM 00/010XX'],
      ['Pedro Henrique','Psicologia','Psicólogo clínico','CRP 00/011XX'],
      ['Sofia Carvalho','Neuropsicologia','Neuropsicóloga','CRP 00/012XX']
    ];
    const teamGrid = $('#team-grid');
    function renderTeam(filter = 'Todos') {
      const result = professionals.filter(p => filter === 'Todos' || p[1] === filter);
      teamGrid.replaceChildren();
      result.forEach((p, i) => {
        const article = document.createElement('article'); article.className = 'person';
        const initials = p[0].split(' ').map(s => s[0]).slice(0, 2).join('');
        const art = document.createElement('div'); art.className = 'person-art'; art.setAttribute('aria-hidden', 'true');
        const symbol = document.createElement('span'); symbol.textContent = initials; art.appendChild(symbol);
        const body = document.createElement('div'); body.className = 'person-info';
        const type = document.createElement('span'); type.className = 'person-type'; type.textContent = p[1];
        const title = document.createElement('h3'); title.textContent = p[0];
        const role = document.createElement('p'); role.textContent = p[2];
        const license = document.createElement('small'); license.textContent = p[3];
        body.append(type, title, role, license); article.append(art, body); teamGrid.append(article);
      });
      $('#team-count').textContent = `${result.length} ${result.length === 1 ? 'profissional' : 'profissionais'}`;
      $$('.filter-btn').forEach(b => { const active = b.dataset.filter === filter; b.classList.toggle('active', active); b.setAttribute('aria-pressed', String(active)); });
    }
    $$('.filter-btn').forEach(btn => btn.addEventListener('click', () => renderTeam(btn.dataset.filter)));
    renderTeam();

    // FAQ: permite expandir respostas, mas mantém somente uma aberta por vez.
    $$('.faq-list details').forEach(item => item.addEventListener('toggle', () => { if (item.open) $$('.faq-list details').forEach(other => { if (other !== item) other.open = false; }); }));

    // Modal compartilhado para serviços e portal; HTML é criado sem conteúdo externo.
    const serviceInfo = [
      ['Avaliação Neuropsicológica','Investiga aspectos de memória, atenção, linguagem, raciocínio e funcionamento executivo. O processo pode envolver entrevistas, testes e devolutiva para apoiar decisões clínicas.'],
      ['Psicoterapia','Acompanhamento psicológico que proporciona um espaço protegido de escuta, reflexão e desenvolvimento de recursos para lidar com experiências e desafios.'],
      ['Avaliação Cognitiva','Explora habilidades cognitivas específicas para identificar pontos fortes, demandas de acompanhamento e possibilidades de intervenção.'],
      ['Reabilitação Cognitiva','Conjunto de estratégias individualizadas para fortalecer ou compensar habilidades cognitivas e favorecer a autonomia em atividades do cotidiano.'],
      ['Avaliação do Neurodesenvolvimento','Examina características do desenvolvimento, considerando aprendizagem, comportamento, linguagem e contexto familiar/escolar.'],
      ['Laudos e Relatórios','Documentos técnicos que sintetizam resultados de avaliações, observações e recomendações, respeitando os critérios éticos e profissionais aplicáveis.']
    ];
    const dialog = $('#site-dialog'), dialogTitle = $('#dialog-title'), dialogContent = $('#dialog-content');
    let lastFocus = null;
    function openDialog(title, message) {
      lastFocus = document.activeElement;
      dialogTitle.textContent = title;
      dialogContent.replaceChildren();
      const p = document.createElement('p'); p.textContent = message; dialogContent.appendChild(p);
      dialog.showModal();
      $('.dialog-close').focus();
    }
    $$('[data-service]').forEach(btn => btn.addEventListener('click', () => { const info = serviceInfo[Number(btn.dataset.service)]; if (info) openDialog(...info); }));
    // Janela central de login/cadastro: transição deslizante e retorno de foco.
    const portalDialog = $('#portal-auth-dialog');
    const portalContainer = $('#portal-auth');
    const loginPanel = $('#portal-login-panel');
    const registerPanel = $('#portal-register-panel');
    const portalSwitch = $('#portal-switch-mode');
    const switchDescription = $('#portal-switch-description');
    let focusBeforePortal = null;
    let portalMode = 'login';

    // Cadastro de três etapas, inspirado nas páginas antigas do ICON.
    // Tudo fica apenas na memória da aba durante o preenchimento: nada é enviado ou salvo.
    const registrationForm = $('#portal-register-form');
    const registrationSteps = $$('[data-register-step]', registrationForm);
    const registrationMarkers = $$('[data-step-indicator]', $('#portal-register-progress'));
    const registrationComplete = $('#portal-register-complete');
    const registrationFeedback = $('#portal-register-feedback');
    let registrationStep = 0;
    const registrationStepLabels = [
      'Etapa 1 de 3 · Informações pessoais',
      'Etapa 2 de 3 · Contato e responsável',
      'Etapa 3 de 3 · Convênio e acesso'
    ];

    function updateGuardianFields() {
      const active = $('#portal-register-guardian').checked;
      const group = $('#portal-guardian-fields');
      group.hidden = !active;
      $$('input', group).forEach(input => {
        input.disabled = !active;
        input.required = active && input.dataset.guardianRequired === 'true';
        if (!active) input.value = '';
      });
    }

    function updatePlanFields() {
      const plan = $('#portal-register-plan').value;
      const cardGroup = $('#portal-register-card-group');
      const cardInput = $('#portal-register-card');
      const active = !!plan && plan !== 'particular';
      cardGroup.hidden = !active;
      cardInput.disabled = !active;
      if (!active) cardInput.value = '';
    }

    function showRegistrationStep(index, focus = true) {
      registrationStep = Math.max(0, Math.min(2, index));
      registrationSteps.forEach((fieldset, i) => {
        fieldset.hidden = i !== registrationStep;
        fieldset.disabled = i !== registrationStep;
      });
      registrationMarkers.forEach((marker, i) => {
        if (i === registrationStep) marker.setAttribute('aria-current', 'step');
        else marker.removeAttribute('aria-current');
      });
      $('#portal-register-step-label').textContent = registrationStepLabels[registrationStep];
      const progress = $('#portal-register-progress').querySelector('[role="progressbar"]');
      progress.setAttribute('aria-valuenow', String(registrationStep + 1));
      $('#portal-register-progress-bar').style.width = String((registrationStep + 1) / 3 * 100) + '%';
      $('#portal-register-prev').hidden = registrationStep === 0;
      $('#portal-register-next').hidden = registrationStep === 2;
      $('#portal-register-finish').hidden = registrationStep !== 2;
      registrationFeedback.textContent = '';
      if (focus) {
        const target = registrationSteps[registrationStep].querySelector('input:not([disabled]), select:not([disabled])');
        if (target) target.focus();
      }
    }

    function resetRegistration() {
      registrationForm.reset();
      updateGuardianFields();
      updatePlanFields();
      registrationForm.hidden = false;
      registrationComplete.hidden = true;
      showRegistrationStep(0, false);
    }

    function validateRegistrationStep() {
      const fields = $$('input, select, textarea', registrationSteps[registrationStep]);
      for (const field of fields) {
        if (field.disabled || field.checkValidity()) continue;
        registrationFeedback.textContent = 'Confira os campos obrigatórios desta etapa.';
        field.reportValidity();
        field.focus();
        return false;
      }
      if (registrationStep === 2 && $('#portal-register-password').value !== '1234') {
        registrationFeedback.textContent = 'Utilize a senha de teste 1234.';
        $('#portal-register-password').focus();
        return false;
      }
      return true;
    }

    $('#portal-register-guardian').addEventListener('change', updateGuardianFields);
    $('#portal-register-plan').addEventListener('change', updatePlanFields);
    $('#portal-register-next').addEventListener('click', () => {
      if (validateRegistrationStep()) showRegistrationStep(registrationStep + 1);
    });
    $('#portal-register-prev').addEventListener('click', () => showRegistrationStep(registrationStep - 1));
    $('#portal-register-to-login').addEventListener('click', () => setPortalMode('login'));

    function setPortalMode(mode, focus = true) {
      const lastMode = portalMode;
      portalMode = mode === 'register' ? 'register' : 'login';
      const register = portalMode === 'register';
      // Cada abertura do cadastro começa limpa, evitando dados pendentes.
      if (lastMode !== portalMode) resetRegistration();
      // Mantém o texto do painel de apresentação coerente com o formulário ativo.
      $('#portal-intro-heading').innerHTML = register
        ? 'Comece sua <em>jornada.</em>'
        : 'Bem-vindo <em>de volta.</em>';
      $('#portal-intro-kicker').textContent = register
        ? 'PORTAL INSTITUCIONAL / CADASTRO'
        : 'PORTAL INSTITUCIONAL / ACESSO';
      $('#portal-intro-description').textContent = register
        ? 'Preencha as informações para concluir o cadastro.'
        : 'Entre com seu perfil para acessar os recursos do ICON.';
      $('#portal-auth-close').setAttribute('aria-label', register ? 'Fechar cadastro do portal' : 'Fechar login do portal');
      portalContainer.classList.toggle('is-register', register);
      loginPanel.hidden = register;
      registerPanel.hidden = !register;
      portalSwitch.innerHTML = register ? 'Fazer login <span aria-hidden="true">↗</span>' : 'Realizar cadastro <span aria-hidden="true">↗</span>';
      switchDescription.textContent = register ? 'Já possui uma conta?' : 'Ainda não possui acesso?';
      portalDialog.setAttribute('aria-labelledby', register ? 'portal-register-heading' : 'portal-auth-heading');
      $('#portal-login-feedback').textContent = '';
      $('#portal-register-feedback').textContent = '';
      if (focus) (register ? (registrationComplete.hidden ? $('#portal-register-name') : $('#portal-register-to-login')) : $('#portal-username')).focus();
    }
    function openPortal() {
      closeMenu();
      focusBeforePortal = document.activeElement;
      setPortalMode('login', false);
      portalDialog.showModal();
      $('#portal-username').focus();
    }
    $$('[data-modal="portal"]').forEach(btn => btn.addEventListener('click', openPortal));
    portalSwitch.addEventListener('click', () => setPortalMode(portalMode === 'login' ? 'register' : 'login'));
    $$('[data-portal-mode]').forEach(btn => btn.addEventListener('click', () => setPortalMode(btn.dataset.portalMode)));
    $('#portal-auth-close').addEventListener('click', () => portalDialog.close());
    portalDialog.addEventListener('click', e => { if (e.target === portalDialog) portalDialog.close(); });
    portalDialog.addEventListener('close', () => {
      resetRegistration();
      if (focusBeforePortal && focusBeforePortal.isConnected) focusBeforePortal.focus();
    });
    $$('[data-toggle-password]').forEach(btn => btn.addEventListener('click', () => {
      const field = document.getElementById(btn.dataset.togglePassword);
      const visible = field.type === 'password';
      field.type = visible ? 'text' : 'password';
      btn.textContent = visible ? 'Ocultar' : 'Mostrar';
      btn.setAttribute('aria-pressed', String(visible));
    }));
    // APENAS DEMONSTRAÇÃO: credenciais públicas no navegador, sem sessão nem controle de acesso.
    // Não insira dados reais nos dashboards: qualquer visitante pode abrir estas páginas.
    const demoRoutes = Object.freeze({
      admin: 'dashboard_administrador.html',
      medico: 'dashboard_medico.html',
      paciente: 'dashboard-cliente.html',
      secretario: 'dashboard-secretario.html'
    });
    $('#portal-login-form').addEventListener('submit', e => {
      e.preventDefault();
      const user = $('#portal-username').value.trim().toLowerCase();
      const password = $('#portal-password').value.trim();
      const feedback = $('#portal-login-feedback');
      if (!user || !password) { feedback.textContent = 'Informe o usuário e a senha de demonstração.'; return; }
      if (Object.prototype.hasOwnProperty.call(demoRoutes, user) && password === '1234') {
        feedback.textContent = 'Acesso demonstrativo reconhecido. Abrindo o painel…';
        window.location.assign(new URL(demoRoutes[user], document.baseURI).href);
      } else {
        feedback.textContent = 'Usuário ou senha de teste incorretos. Utilize um dos quatro perfis e a senha 1234.';
        $('#portal-password').value = '';
        $('#portal-password').focus();
      }
    });
    registrationForm.addEventListener('submit', e => {
      e.preventDefault();
      if (!validateRegistrationStep()) return;
      if (registrationStep < 2) {
        showRegistrationStep(registrationStep + 1);
        return;
      }
      // A senha fictícia e os dados do formulário jamais são armazenados.
      registrationForm.hidden = true;
      registrationComplete.hidden = false;
      registrationComplete.focus();
    });
    function closeDialog() { if (dialog.open) dialog.close(); }
    $('.dialog-close').addEventListener('click', closeDialog);
    $('.dialog-ok').addEventListener('click', closeDialog);
    dialog.addEventListener('click', e => { if (e.target === dialog) closeDialog(); });
    dialog.addEventListener('close', () => { if (lastFocus && lastFocus.isConnected) lastFocus.focus(); });

    // ambiente ICON: impede envio real e jamais armazena dados.
    const contactForm = $('#contact-form');
    contactForm.addEventListener('submit', e => {
      e.preventDefault();
      const feedback = $('#form-feedback');
      if (!contactForm.checkValidity()) { contactForm.reportValidity(); feedback.textContent = 'Preencha os campos obrigatórios.'; return; }
      feedback.textContent = 'Mensagem preenchida. O envio de contato ainda não está habilitado.';
      contactForm.reset();
    });
  })();
