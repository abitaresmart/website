---
layout: default
lang: en
title: "Tell us about your home"
description: "Get in touch with AbitareSmart and tell us about your smart-home project, with no obligation."
privacy_url: /en/privacy/
permalink: /en/contact/
translation_url: /contatti/
---
<section class="page-hero">
  <div class="container">
    <p class="eyebrow"><span></span>Contact</p>
    <h1>Get in touch, with no obligation.</h1>
    <p>Whether you have architectural drawings, a home already full of devices, or just an idea, we can begin there.</p>
  </div>
</section>
<section class="page-content">
  <div class="container contact-grid">
    <article class="contact-card">
      <p class="eyebrow eyebrow-light"><span></span>First contact</p>
      <h2>Tell us about your space, routines, and priorities.</h2>
      <p>Tell us where your home is and what you’d like to improve. We reply by email, usually within two business days, and only call if you prefer.</p>
      {% include enquiry-topic.html %}
      {% include contact-form.html %}
      {% include contact-email.html %}
    </article>
    <article class="contact-card">

      <h2>Three things are enough.</h2>
      <ol class="contact-checklist">
        <li>Town or city, type of home and approximate size.</li>
        <li>The first thing you want to improve and any devices you already use.</li>
        <li>Project stage and any deadlines.</li>
      </ol>
      <p>We work primarily in Milan. We consider projects elsewhere in Italy according to location and scope. In our first conversation, we confirm what we can handle on site or remotely.</p>
      {% assign process = site.data.journeys[page.lang] %}
      <details class="contact-process">
        <summary>{{ process.process }}</summary>
        <ol class="contact-checklist">{% for step in process.steps %}<li>{{ step }}</li>{% endfor %}</ol>
      </details>
    </article>
  </div>
</section>
