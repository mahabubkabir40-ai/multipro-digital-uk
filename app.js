(function () {
  'use strict';

  // Header scroll separation (borderless at y = 0, clean frosted bar on scroll)
  const siteHeader = document.querySelector('.site-header');
  if (siteHeader) {
    const syncHeader = () => {
      siteHeader.classList.toggle('is-scrolled', window.scrollY > 18);
    };
    syncHeader();
    window.addEventListener('scroll', syncHeader, { passive: true });
  }

  // Mobile Menu Toggle
  const menuBtn = document.querySelector('[data-menu-toggle]');
  const navLinks = document.querySelector('[data-nav-links]');
  if (menuBtn && navLinks) {
    menuBtn.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(isOpen));
    });
    navLinks.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Subtle below-the-fold scroll reveals (honours prefers-reduced-motion)
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const revealEls = document.querySelectorAll('.reveal');
  if (!prefersReduced && revealEls.length && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('js-ready');
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: '120px 0px 120px 0px' }
    );
    revealEls.forEach((el) => io.observe(el));
  }

  // Interactive UK m² Cost Estimator
  const TRADE_CONFIG = {
    driveway: {
      label: 'Resin-Bound Driveway (SuDS Compliant)',
      minArea: 20,
      maxArea: 180,
      defaultArea: 50,
      specs: [
        {
          id: 'overlay',
          title: 'Overlay on Sound Base',
          subtitle: 'Existing concrete or tarmac base',
          lowRate: 95,
          highRate: 120
        },
        {
          id: 'full',
          title: 'Full Excavation & MOT Type 3',
          subtitle: 'New permeable sub-base with edging',
          lowRate: 135,
          highRate: 165
        }
      ],
      note: 'Shows homeowners realistic UK £100 to £165/m² SuDS resin pricing online so you stop driving 40 minutes to quote £1,500 tyre-kickers.'
    },
    flooring: {
      label: 'Resin & Epoxy Flooring (Domestic / Commercial)',
      minArea: 20,
      maxArea: 250,
      defaultArea: 45,
      specs: [
        {
          id: 'garage',
          title: 'Domestic Garage Flake System',
          subtitle: 'Diamond grind, DPM barrier and flake',
          lowRate: 65,
          highRate: 90
        },
        {
          id: 'commercial',
          title: 'Commercial PU Screed',
          subtitle: 'Warehouse, workshop or food-grade resin',
          lowRate: 85,
          highRate: 125
        }
      ],
      note: 'Pre-educates UK homeowners and facility managers on proper diamond grinding and DPM prep costs instead of £200 DIY floor paint.'
    },
    concrete: {
      label: 'Polished Concrete & Microcement',
      minArea: 20,
      maxArea: 200,
      defaultArea: 60,
      specs: [
        {
          id: 'polished',
          title: 'Mechanically Polished Concrete',
          subtitle: 'Multi-stage diamond polish and densifier',
          lowRate: 95,
          highRate: 135
        },
        {
          id: 'microcement',
          title: 'Seamless Microcement',
          subtitle: 'Kitchens, extensions and wet rooms',
          lowRate: 115,
          highRate: 160
        }
      ],
      note: 'Qualifies high-end architectural enquiries (£5,000 to £18,000+) before you spend hours preparing bespoke sample boards.'
    }
  };

  const estimatorEl = document.querySelector('[data-estimator]');
  if (estimatorEl) {
    let activeTrade = estimatorEl.getAttribute('data-default-trade') || 'driveway';
    if (!TRADE_CONFIG[activeTrade]) activeTrade = 'driveway';
    let activeSpecIdx = 0;

    const tabBtns = estimatorEl.querySelectorAll('[data-trade-tab]');
    const slider = estimatorEl.querySelector('[data-area-slider]');
    const areaReadout = estimatorEl.querySelector('[data-area-readout]');
    const specContainer = estimatorEl.querySelector('[data-spec-options]');
    const priceRangeEl = estimatorEl.querySelector('[data-price-range]');
    const rateDetailEl = estimatorEl.querySelector('[data-rate-detail]');
    const whyBoxEl = estimatorEl.querySelector('[data-why-box]');
    const maxScaleEl = estimatorEl.querySelector('[data-max-scale]');

    const formatGBP = (num) => '£' + (Math.round(num / 50) * 50).toLocaleString('en-GB');

    function renderSpecs() {
      const cfg = TRADE_CONFIG[activeTrade];
      specContainer.setAttribute('role', 'radiogroup');
      specContainer.innerHTML = '';
      cfg.specs.forEach((spec, idx) => {
        const isActive = idx === activeSpecIdx;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('role', 'radio');
        btn.setAttribute('aria-checked', String(isActive));
        btn.className = 'spec-btn' + (isActive ? ' active' : '');
        btn.innerHTML = `<strong>${spec.title}</strong><span>${spec.subtitle}</span>`;
        btn.addEventListener('click', () => {
          activeSpecIdx = idx;
          renderSpecs();
          calculate();
        });
        specContainer.appendChild(btn);
      });
    }

    function calculate() {
      const cfg = TRADE_CONFIG[activeTrade];
      const spec = cfg.specs[activeSpecIdx] || cfg.specs[0];
      const area = parseInt(slider.value, 10) || cfg.defaultArea;

      const scaleFactor = area >= 100 ? 0.92 : 1.0;
      const lowTotal = Math.max(1800, area * spec.lowRate * scaleFactor);
      const highTotal = Math.max(2400, area * spec.highRate * scaleFactor);

      areaReadout.textContent = `${area} m²`;
      priceRangeEl.textContent = `${formatGBP(lowTotal)} to ${formatGBP(highTotal)}`;
      rateDetailEl.textContent = `${cfg.label} · Approx. £${spec.lowRate} to £${spec.highRate}/m²`;
      whyBoxEl.innerHTML = `<strong>Why contractors put this on their site:</strong> ${cfg.note}`;
    }

    function setTrade(tradeKey) {
      activeTrade = tradeKey;
      activeSpecIdx = 0;
      const cfg = TRADE_CONFIG[activeTrade];
      tabBtns.forEach((b) => {
        const isActive = b.getAttribute('data-trade-tab') === activeTrade;
        b.classList.toggle('active', isActive);
        b.setAttribute('aria-selected', String(isActive));
      });
      slider.min = cfg.minArea;
      slider.max = cfg.maxArea;
      slider.value = cfg.defaultArea;
      if (maxScaleEl) maxScaleEl.textContent = `${cfg.maxArea} m²`;
      renderSpecs();
      calculate();
    }

    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        setTrade(btn.getAttribute('data-trade-tab'));
      });
    });

    slider.addEventListener('input', calculate);
    setTrade(activeTrade);
  }

  // FAQ Accordion
  document.querySelectorAll('.faq-question').forEach((btn) => {
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const answer = item.querySelector('.faq-answer');
      const isOpen = item.classList.contains('open');

      document.querySelectorAll('.faq-item.open').forEach((openItem) => {
        openItem.classList.remove('open');
        openItem.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
        openItem.querySelector('.faq-answer').style.maxHeight = null;
      });

      if (!isOpen) {
        item.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
        answer.style.maxHeight = answer.scrollHeight + 'px';
      }
    });
  });

  const escapeHTML = (str) => String(str || '').replace(/[&<>"']/g, (m) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));

  // 60-Second Audit & Contact Form Submission (AJAX via FormSubmit -> mahabub@multiprodigital.co.uk)
  document.querySelectorAll('[data-audit-form]').forEach((form) => {
    const tsField = form.querySelector('input[name="_ts"]');
    if (tsField) tsField.value = String(Date.now());

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const feedback = form.querySelector('[data-form-feedback]');
      const submitBtn = form.querySelector('button[type="submit"]');
      const honey = form.querySelector('input[name="_honey"]');

      if (honey && honey.value.trim() !== '') {
        return;
      }

      const originalBtnText = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending request...';
      feedback.className = 'form-feedback';
      feedback.textContent = '';

      const formData = new FormData(form);
      const payload = {};
      formData.forEach((value, key) => {
        if (key !== '_honey' && key !== '_ts') {
          payload[key] = value;
        }
      });

      const firstName = escapeHTML((payload.Name || 'there').trim().split(/\s+/)[0]);
      const company = escapeHTML((payload.Company || 'your business').trim());
      const userEmail = escapeHTML((payload.Email || 'your inbox').trim());
      const isContactPage = Boolean(payload.Message);

      try {
        const res = await fetch('https://formsubmit.co/ajax/mahabub@multiprodigital.co.uk', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify(payload)
        });

        if (res.ok) {
          const card = form.closest('.audit-card');
          const header = card ? card.querySelector('.audit-card-header') : null;
          form.reset();

          if (card) {
            form.style.display = 'none';
            if (header) header.style.display = 'none';

            const existingPanel = card.querySelector('.confirm-panel');
            if (existingPanel) existingPanel.remove();

            const panel = document.createElement('div');
            panel.className = 'confirm-panel';
            panel.setAttribute('role', 'status');
            panel.setAttribute('aria-live', 'polite');

            const headline = isContactPage
              ? 'Message received. Thank you.'
              : 'Your 60-second audit is queued.';
            const subline = isContactPage
              ? `Thanks, <strong>${firstName}</strong>. Mahabub has received your note for <strong>${company}</strong> and will reply to <strong>${userEmail}</strong> within 1 working day.`
              : `Thanks, <strong>${firstName}</strong>. Mahabub is reviewing <strong>${company}</strong> and will email your private 60-second video breakdown to <strong>${userEmail}</strong> within 1 working day.`;

            const stepsHTML = isContactPage
              ? `
                <div class="confirm-step"><span class="confirm-num">1</span><div><strong>Direct founder review</strong>Mahabub personally reads every enquiry with zero junior reps.</div></div>
                <div class="confirm-step"><span class="confirm-num">2</span><div><strong>Straight answer</strong>Expect a concise reply to ${userEmail} within 1 UK working day.</div></div>
              `
              : `
                <div class="confirm-step"><span class="confirm-num">1</span><div><strong>Google Maps and site check</strong>We inspect how your site loads on phone and desktop and who sits above you on Google Maps.</div></div>
                <div class="confirm-step"><span class="confirm-num">2</span><div><strong>60-second video recorded</strong>We show 2 fast fixes plus how a live m² calculator filters out tyre-kickers.</div></div>
                <div class="confirm-step"><span class="confirm-num">3</span><div><strong>Sent straight to your inbox</strong>Delivered to ${userEmail} within 1 working day with zero pushy calls.</div></div>
              `;

            panel.innerHTML = `
              <div class="confirm-icon-wrap" aria-hidden="true">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
              </div>
              <h3>${headline}</h3>
              <p class="confirm-lead">${subline}</p>
              <div class="confirm-steps">${stepsHTML}</div>
              <button type="button" class="confirm-reset-btn">Send another request</button>
            `;

            panel.querySelector('.confirm-reset-btn').addEventListener('click', () => {
              panel.remove();
              form.style.display = '';
              if (header) header.style.display = '';
            });

            card.appendChild(panel);
          } else {
            feedback.className = 'form-feedback success';
            feedback.textContent = 'Request received. Mahabub will reply within 1 working day.';
          }
        } else {
          throw new Error('Submission failed');
        }
      } catch (err) {
        feedback.className = 'form-feedback error';
        feedback.innerHTML = 'Could not send automatically right now. Please email <a href="mailto:mahabub@multiprodigital.co.uk" style="text-decoration:underline;color:#9afb16;">mahabub@multiprodigital.co.uk</a> with your website URL and town.';
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalBtnText;
      }
    });
  });
})();
