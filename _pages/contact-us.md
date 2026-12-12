---
layout: default
lang: it
title: "Parliamo della tua casa"
description: "Chiedi informazioni ad AbitareSmart e raccontaci il tuo progetto di casa intelligente, senza impegno."
privacy_url: /privacy/
permalink: /contatti/
translation_url: /en/contact/
---
<section class="page-hero">
  <div class="container">
    <p class="eyebrow"><span></span>Contatti</p>
    <h1>Chiedi informazioni, senza impegno.</h1>
    <p>Che tu abbia una planimetria, una casa già piena di dispositivi o soltanto un’idea, possiamo partire da lì.</p>
  </div>
</section>
<section class="page-content">
  <div class="container contact-grid">
    <article class="contact-card">
      <p class="eyebrow eyebrow-light"><span></span>Primo contatto</p>
      <h2>Raccontaci spazi, abitudini e priorità.</h2>
      <p>Indica dove si trova la casa e cosa vorresti migliorare. Ti rispondiamo per email, di solito entro due giorni lavorativi, e ci sentiamo al telefono solo se lo preferisci.</p>
      {% include enquiry-topic.html %}
      {% include contact-form.html %}
      {% include contact-email.html %}
    </article>
    <article class="contact-card">

      <h2>Tre cose bastano.</h2>
      <ol class="contact-checklist">
        <li>Comune, tipo di abitazione e dimensioni indicative.</li>
        <li>La prima cosa che vuoi migliorare e i dispositivi che usi già.</li>
        <li>Fase del progetto ed eventuali scadenze.</li>
      </ol>
      <p>Lavoriamo principalmente a Milano. Valutiamo i progetti in altre zone d’Italia in base alla località e al tipo di intervento. Nel primo confronto confermiamo cosa possiamo seguire sul posto o a distanza.</p>
      {% assign process = site.data.journeys[page.lang] %}
      <details class="contact-process">
        <summary>{{ process.process }}</summary>
        <ol class="contact-checklist">{% for step in process.steps %}<li>{{ step }}</li>{% endfor %}</ol>
      </details>
    </article>
  </div>
</section>
