#!/usr/bin/env python3
"""Generate static subpages for the ANSH AFT portfolio (GitHub Pages)."""

import os
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent / "ansh-aft-github-pages"

SITE = "https://anshaftofficial.github.io"
DOMAIN = "anshaftofficial.github.io"
EMAIL = "anshaft78@gmail.com"

NAV = [
    ("Home", "/"),
    ("About", "/about/"),
    ("Skills", "/skills/"),
    ("Projects", "/projects/"),
    ("Connect", "/connect/"),
]

GITHUB_ICON = (
    '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">'
    '<path d="M9 19c-4.3 1.4-4.3-2.2-6-2.7m12 5.2v-3.4c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12 12 0 0 0-6.3 0C6.4 3.7 5.3 4 5.3 4a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 3.9 10.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V22" '
    'stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>'
)

MARK = (
    '<svg class="brand__mark" viewBox="0 0 48 48" fill="none" aria-hidden="true">'
    '<path d="M24 3.25 42.25 13.75v20.5L24 44.75 5.75 34.25v-20.5L24 3.25Z" fill="currentColor" '
    'fill-opacity=".08" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'
    '<path d="M14.5 32.5 24 13l9.5 19.5M18.05 26.25h11.9" stroke="currentColor" stroke-width="2.4" '
    'stroke-linecap="round" stroke-linejoin="round"/></svg>'
)

ARROW = (
    '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">'
    '<path d="M7 17 17 7M8 7h9v9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" '
    'stroke-linejoin="round"/></svg>'
)

HERO_ARROW = (
    '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">'
    '<path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" '
    'stroke-linejoin="round"/></svg>'
)

SHIELD = (
    '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">'
    '<path d="M12 3 4.5 6v5.4c0 4.4 3.1 8.3 7.5 9.6 4.4-1.3 7.5-5.2 7.5-9.6V6L12 3Z" stroke="currentColor" '
    'stroke-width="1.7" stroke-linejoin="round"/><path d="m9 12 2 2 4-4" stroke="currentColor" stroke-width="1.7" '
    'stroke-linecap="round" stroke-linejoin="round"/></svg>'
)

CODE = (
    '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">'
    '<rect x="3" y="4" width="18" height="16" rx="2.5" stroke="currentColor" stroke-width="1.7"/>'
    '<path d="m7 9 3 3-3 3M13 15h4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" '
    'stroke-linejoin="round"/></svg>'
)

TARGET = (
    '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">'
    '<circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.7"/>'
    '<circle cx="12" cy="12" r="4" stroke="currentColor" stroke-width="1.7"/>'
    '<path d="M12 12 19 5M12 3v2M21 12h-2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" '
    'stroke-linejoin="round"/></svg>'
)

BINOCULAR = (
    '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">'
    '<circle cx="12" cy="12" r="7" stroke="currentColor" stroke-width="1.7"/>'
    '<path d="M12 2v5M12 17v5M2 12h5M17 12h5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>'
    '<circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>'
)

TERM = (
    '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">'
    '<rect x="8" y="7" width="8" height="12" rx="4" stroke="currentColor" stroke-width="1.7"/>'
    '<path d="M9 7a3 3 0 0 1 6 0M3 11h5M16 11h5M3 16h5M16 16h5M12 7v12M8 12H5M16 12h3" '
    'stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>'
)

WEB = (
    '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">'
    '<path d="M12 3a9 9 0 1 0 0 18h1.5a2.5 2.5 0 0 0 0-5H13a2 2 0 0 1 0-4h4.5A3.5 3.5 0 0 0 21 8.5C21 5.5 17 3 12 3Z" '
    'stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="7.8" cy="10.5" r=".9" '
    'fill="currentColor"/><circle cx="10" cy="7.6" r=".9" fill="currentColor"/>'
    '<circle cx="14.3" cy="7.6" r=".9" fill="currentColor"/></svg>'
)


def head(slug, title, description, active):
    canonical = f"{SITE}/{slug}/" if slug else f"{SITE}/"
    nav_items = "\n".join(
        '            <li><a href="%s"%s>%s</a></li>'
        % (href, ' class="is-active" aria-current="page"' if label == active else "", label)
        for label, href in NAV
    )
    return f"""<!DOCTYPE html>
<html lang="en" class="no-js">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">

  <title>{title}</title>
  <meta name="description" content="{description}">
  <meta name="author" content="ANSH TIWARI">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
  <meta name="theme-color" content="#030504">
  <meta name="color-scheme" content="dark">
  <meta name="application-name" content="ANSH AFT">

  <link rel="canonical" href="{canonical}">

  <meta name="google-site-verification" content="4UK9ZL6duODFT_e_wpU82WU7WBORlw2ijqDVU9QrNsU" />

  <link rel="icon" href="/assets/img/favicon.ico" sizes="any">
  <link rel="icon" type="image/svg+xml" href="/assets/img/favicon.svg">
  <link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
  <link rel="manifest" href="/site.webmanifest">

  <meta property="og:type" content="website">
  <meta property="og:site_name" content="ANSH AFT">
  <meta property="og:locale" content="en_US">
  <meta property="og:title" content="{title}">
  <meta property="og:description" content="{description}">
  <meta property="og:url" content="{canonical}">
  <meta property="og:image" content="{SITE}/assets/img/og-image.png">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="ANSH AFT — Cybersecurity Researcher and Web Security Learner.">

  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="{title}">
  <meta name="twitter:description" content="{description}">
  <meta name="twitter:image" content="{SITE}/assets/img/og-image.png">
  <meta name="twitter:image:alt" content="ANSH AFT — Cybersecurity Researcher and Web Security Learner.">

  <link rel="preload" href="/assets/fonts/space-grotesk-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/assets/fonts/jetbrains-mono-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/assets/css/style.min.css" as="style">
  <link rel="stylesheet" href="/assets/css/style.min.css">
  <script src="/assets/js/main.min.js" defer></script>
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>

  <div class="scroll-progress" aria-hidden="true"><span id="scroll-progress-bar"></span></div>

  <div class="site-backdrop" aria-hidden="true">
    <span class="site-backdrop__grid"></span>
    <span class="site-backdrop__glow site-backdrop__glow--a"></span>
    <span class="site-backdrop__glow site-backdrop__glow--b"></span>
  </div>

  <header class="site-header" id="site-header">
    <div class="container header__inner">
      <a class="brand" href="/" aria-label="ANSH AFT — home">
        {MARK}
        <span class="brand__text">ANSH <b>AFT</b></span>
      </a>

      <nav class="nav" id="primary-nav" aria-label="Primary navigation">
        <ul>
{nav_items}
        </ul>
      </nav>

      <div class="header__actions">
        <a class="btn btn--ghost btn--small header__github" href="https://github.com/anshaftofficial" target="_blank" rel="noopener noreferrer" aria-label="ANSH AFT on GitHub (opens in a new tab)">
          {GITHUB_ICON}
          <span>GitHub</span>
        </a>
        <button class="nav-toggle" id="nav-toggle" type="button" aria-controls="primary-nav" aria-expanded="false" aria-label="Open navigation menu">
          <span></span>
          <span></span>
          <span></span>
        </button>
      </div>
    </div>
  </header>

  <main id="main">
"""


def footer():
    nav_items = "\n".join(f'          <a href="{href}">{label}</a>' for label, href in NAV)
    return f"""  </main>

  <footer class="site-footer">
    <div class="container">
      <div class="footer__top">
        <div class="footer__brand">
          <a class="brand" href="/" aria-label="ANSH AFT — back to top">
            {MARK}
            <span class="brand__text">ANSH <b>AFT</b></span>
          </a>
          <p class="footer__tagline">Cybersecurity researcher and web security learner based in Madhya Pradesh, India. Learning deliberately, researching ethically, building in public.</p>
        </div>

        <nav class="footer__nav" aria-label="Footer navigation">
{nav_items}
        </nav>
      </div>

      <div class="footer__bottom">
        <p>&copy; <span id="year">2026</span> ANSH AFT — ANSH TIWARI. All rights reserved.</p>
        <p class="footer__status"><span class="status-dot"></span> Built with HTML, CSS &amp; JavaScript · Hosted on GitHub Pages</p>
      </div>
    </div>
  </footer>

  <a class="to-top" id="to-top" href="#main" aria-label="Back to top">
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
  </a>
</body>
</html>
"""


def jsonld(slug, title, description, page_type):
    canonical = f"{SITE}/{slug}/" if slug else f"{SITE}/"
    breadcrumb_items = [
        {
            "@type": "ListItem",
            "position": 1,
            "name": "Home",
            "item": f"{SITE}/",
        }
    ]
    if slug:
        breadcrumb_items.append(
            {
                "@type": "ListItem",
                "position": 2,
                "name": title.split("—")[0].strip(),
                "item": canonical,
            }
        )

    graph = [
        {
            "@type": "WebPage",
            "@id": f"{canonical}#webpage",
            "url": canonical,
            "name": title,
            "description": description,
            "isPartOf": {"@id": f"{SITE}/#website"},
            "inLanguage": "en",
            "primaryImageOfPage": {
                "@type": "ImageObject",
                "url": f"{SITE}/assets/img/og-image.png",
                "width": 1200,
                "height": 630,
            },
            "breadcrumb": {
                "@type": "BreadcrumbList",
                "itemListElement": breadcrumb_items,
            },
        },
        {
            "@type": "Person",
            "@id": f"{SITE}/#person",
            "name": "ANSH TIWARI",
            "alternateName": "ANSH AFT",
            "url": f"{SITE}/",
            "jobTitle": "Cybersecurity Researcher & Web Security Learner",
            "email": f"mailto:{EMAIL}",
            "homeLocation": {"@type": "Place", "name": "Madhya Pradesh, India"},
            "sameAs": ["https://github.com/anshaftofficial"],
        },
        {
            "@type": "BreadcrumbList",
            "@id": f"{canonical}#breadcrumb",
            "itemListElement": breadcrumb_items,
        },
    ]

    if page_type:
        graph.insert(1, page_type)

    import json

    body = json.dumps(
        {"@context": "https://schema.org", "@graph": graph},
        indent=2,
        ensure_ascii=False,
    )
    return f'  <script type="application/ld+json">\n{body}\n  </script>\n'


def page(slug, title, description, active, hero, body, extra_ld=None):
    return (
        head(slug, title, description, active)
        + jsonld(slug, title, description, extra_ld)
        + body
        + footer()
    )


# ---------------------------------------------------------------- about

ICONS = {
    "shield": SHIELD,
    "target": TARGET,
    "term": TERM,
    "code": CODE,
    "web": WEB,
    "binocular": BINOCULAR,
}


ABOUT_BODY = f"""
    <section class="page-hero" aria-labelledby="page-title">
      <div class="container">
        <nav class="page-hero__crumbs" aria-label="Breadcrumb">
          <a href="/">Home</a><span>/</span><span>About</span>
        </nav>
        <h1 class="page-hero__title" id="page-title">Curious by nature.<br><span class="text-gradient">Responsible by default.</span></h1>
        <p class="page-hero__lead">I'm building my cybersecurity foundation in public — learning how web applications work, where they fail, and how to report what I find with care.</p>
      </div>
    </section>

    <section class="section" aria-labelledby="about-profile-title">
      <div class="container">
        <header class="section-head reveal">
          <p class="eyebrow"><span class="eyebrow__num">01</span> Profile</p>
          <h2 class="section__title" id="about-profile-title">Who I am and<br><span class="text-gradient">what I work on.</span></h2>
        </header>

        <div class="about__layout">
          <aside class="identity-card glass reveal" aria-label="Profile summary">
            <span class="identity-card__halo" aria-hidden="true"></span>
            <div class="identity-card__top">
              <div class="identity-card__avatar" aria-hidden="true">
                <svg viewBox="0 0 48 48" fill="none">
                  <path d="M24 3.25 42.25 13.75v20.5L24 44.75 5.75 34.25v-20.5L24 3.25Z" fill="currentColor" fill-opacity=".08" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
                  <path d="M14.5 32.5 24 13l9.5 19.5M18.05 26.25h11.9" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
              </div>
              <div>
                <p class="identity-card__kicker">Also known as</p>
                <p class="identity-card__name">ANSH AFT</p>
              </div>
            </div>

            <p class="identity-card__fullname">ANSH TIWARI</p>
            <p class="identity-card__role">Cybersecurity Researcher &amp; Web Security Learner</p>
            <p class="identity-card__detail"><span>Location</span><strong>Madhya Pradesh, India</strong></p>
            <p class="identity-card__bio">Passionate about cybersecurity, vulnerability research, web application security, OSINT and responsible disclosure — with a simple goal: understand the problem, then help make the internet safer.</p>

            <ul class="identity-card__tags" aria-label="Current focus">
              <li>#WebSecurity</li>
              <li>#OSINT</li>
              <li>#Linux</li>
              <li>#Python</li>
              <li>#ResponsibleDisclosure</li>
            </ul>

            <p class="identity-card__foot"><span class="status-dot"></span> Always learning. Always verifying.</p>
          </aside>

          <div class="about__pillars">
            <article class="pillar glass reveal" data-delay="1">
              <div class="pillar__icon" aria-hidden="true">{ICONS['shield']}</div>
              <div>
                <h3>Cybersecurity learning &amp; research</h3>
                <p>Building a solid foundation in security fundamentals, web security and vulnerability research — one lab, one request and one lesson at a time.</p>
              </div>
            </article>

            <article class="pillar glass reveal" data-delay="2">
              <div class="pillar__icon" aria-hidden="true">{ICONS['code']}</div>
              <div>
                <h3>Web application security</h3>
                <p>Exploring how modern web applications handle authentication, access control, input and business logic — and how secure design reduces risk.</p>
              </div>
            </article>

            <article class="pillar glass reveal" data-delay="1">
              <div class="pillar__icon" aria-hidden="true">{ICONS['shield']}</div>
              <div>
                <h3>Responsible vulnerability disclosure</h3>
                <p>Learning coordinated disclosure: document findings clearly, report them privately, respect scope and give teams time to understand and fix the issue.</p>
              </div>
            </article>

            <article class="pillar glass reveal" data-delay="2">
              <div class="pillar__icon" aria-hidden="true">{ICONS['target']}</div>
              <div>
                <h3>OSINT learning</h3>
                <p>Practising open-source intelligence using publicly available information, critical thinking and a strong respect for privacy and context.</p>
              </div>
            </article>

            <article class="pillar glass reveal" data-delay="1">
              <div class="pillar__icon" aria-hidden="true">{ICONS['term']}</div>
              <div>
                <h3>Linux, Python &amp; security awareness</h3>
                <p>Using Linux and Python as everyday learning tools while exploring how basic security awareness prevents avoidable incidents.</p>
              </div>
            </article>

            <article class="pillar glass reveal" data-delay="2">
              <div class="pillar__icon" aria-hidden="true">{ICONS['web']}</div>
              <div>
                <h3>Personal projects</h3>
                <p>Turning what I learn into practical products under the ANSH AFT brand, including AFT Vehicle Info and ANSH AFT Mail.</p>
              </div>
            </article>
          </div>
        </div>

        <div class="ethos glass reveal">
          <p class="ethos__label">// ETHOS</p>
          <p class="ethos__quote">"Learn deeply. Test ethically. <span>Disclose responsibly.</span>"</p>
          <p class="ethos__note">Security research should always be authorized, scoped and reported privately. No system should ever be tested without permission.</p>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="about-next-title">
      <div class="container">
        <header class="section-head reveal">
          <p class="eyebrow"><span class="eyebrow__num">02</span> Where to next</p>
          <h2 class="section__title" id="about-next-title">Keep exploring.</h2>
        </header>
        <div class="page-links reveal">
          <a href="/skills/"><span>{ICONS['code']}</span><span>Skills &amp; research interests</span></a>
          <a href="/projects/"><span>{ICONS['web']}</span><span>Featured projects</span></a>
          <a href="/connect/"><span>{ICONS['target']}</span><span>Contact &amp; connect</span></a>
          <a href="/"><span>{ICONS['shield']}</span><span>Back to home</span></a>
        </div>
      </div>
    </section>
"""

# ---------------------------------------------------------------- skills

CYBER_SKILLS = [
    ("01", "Web Application Security", "Research interest", "shield"),
    ("02", "Penetration Testing", "Research interest", "target"),
    ("03", "Bug Bounty", "Research interest", "term"),
    ("04", "Vulnerability Research", "Research interest", "binocular"),
    ("05", "OSINT", "Research interest", "binocular"),
    ("06", "Threat Hunting", "Research interest", "target"),
]

TECH_SKILLS = [
    ("07", "HTML", "Learning &amp; using", "code"),
    ("08", "CSS", "Learning &amp; using", "web"),
    ("09", "JavaScript", "Learning &amp; using", "code"),
    ("10", "Python", "Learning &amp; using", "code"),
    ("11", "Linux", "Learning &amp; using", "term"),
    ("12", "Git &amp; GitHub", "Learning &amp; using", "code"),
    ("13", "Burp Suite", "Learning &amp; using", "shield"),
    ("14", "Wireshark", "Learning &amp; using", "target"),
]



def skill_cards(items, category):
    out = []
    for position, (index, name, meta, icon) in enumerate(items):
        delay = (position % 3) + 1
        out.append(
            f"""              <li class="skill-card reveal" data-category="{category}" data-delay="{delay}">
                <span class="skill-card__icon" aria-hidden="true">{ICONS[icon]}</span>
                <span class="skill-card__body"><span class="skill-card__name">{name}</span><span class="skill-card__meta">{meta}</span></span>
                <span class="skill-card__index" aria-hidden="true">{index}</span>
              </li>"""
        )
    return "\n".join(out)


SKILLS_BODY = f"""
    <section class="page-hero" aria-labelledby="page-title">
      <div class="container">
        <nav class="page-hero__crumbs" aria-label="Breadcrumb">
          <a href="/">Home</a><span>/</span><span>Skills</span>
        </nav>
        <h1 class="page-hero__title" id="page-title">Skills in motion,<br><span class="text-gradient">not just badges.</span></h1>
        <p class="page-hero__lead">A snapshot of the areas I'm learning, practising and researching. These are learning and research interests — not claims of certification or professional seniority.</p>
      </div>
    </section>

    <section class="section" aria-labelledby="skills-list-title">
      <div class="container">
        <header class="section-head reveal">
          <p class="eyebrow"><span class="eyebrow__num">01</span> Skills</p>
          <h2 class="section__title" id="skills-list-title">Cybersecurity &amp;<br><span class="text-gradient">technologies.</span></h2>
        </header>

        <div class="skills__groups" id="skills-groups">
          <div class="skills__group" data-group="cyber">
            <div class="skills__group-head reveal">
              <div class="skills__group-title">
                {SHIELD}
                <h3>Cybersecurity</h3>
              </div>
              <p>Research &amp; learning interests</p>
            </div>

            <ul class="skill-grid" role="list">
{skill_cards(CYBER_SKILLS, "cyber")}
            </ul>
          </div>

          <div class="skills__group" data-group="tech">
            <div class="skills__group-head reveal">
              <div class="skills__group-title">
                {CODE}
                <h3>Technologies</h3>
              </div>
              <p>Tools I'm learning &amp; using</p>
            </div>

            <ul class="skill-grid" role="list">
{skill_cards(TECH_SKILLS, "tech")}
            </ul>
          </div>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="skills-next-title">
      <div class="container">
        <header class="section-head reveal">
          <p class="eyebrow"><span class="eyebrow__num">02</span> Where to next</p>
          <h2 class="section__title" id="skills-next-title">Keep exploring.</h2>
        </header>
        <div class="page-links reveal">
          <a href="/about/"><span>{ICONS['target']}</span><span>About me</span></a>
          <a href="/projects/"><span>{ICONS['web']}</span><span>Featured projects</span></a>
          <a href="/connect/"><span>{ICONS['shield']}</span><span>Contact &amp; connect</span></a>
          <a href="/"><span>{ICONS['code']}</span><span>Back to home</span></a>
        </div>
      </div>
    </section>
"""

# ---------------------------------------------------------------- projects

VEHICLE_ART = """
                <svg class="project-art project-art--vehicle" viewBox="0 0 320 180" fill="none">
                  <defs>
                    <linearGradient id="vehicleGlow" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0" stop-color="#00ff41" stop-opacity=".2"/>
                      <stop offset="1" stop-color="#00ff41" stop-opacity="0"/>
                    </linearGradient>
                  </defs>
                  <circle cx="160" cy="90" r="78" fill="url(#vehicleGlow)" stroke="currentColor" stroke-opacity=".22" stroke-dasharray="4 7"/>
                  <circle cx="160" cy="90" r="58" stroke="currentColor" stroke-opacity=".16"/>
                  <g stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M64 112h192l-7-20c-2.3-6.6-8.4-11.5-15.5-12.6l-32.8-5.2-15.3-15.4c-3.9-3.9-9.1-6.1-14.6-6.1h-22.6c-5.5 0-10.7 2.2-14.6 6.1l-15.3 15.4-32.8 5.2c-7.1 1.1-13.2 6-15.5 12.6L64 112Z"/>
                    <path d="M115 55h91M105 91h110" stroke-opacity=".55"/>
                    <path d="M87 94h38M195 94h38" stroke-opacity=".4"/>
                    <circle cx="104" cy="113" r="18" fill="#050d08"/>
                    <circle cx="216" cy="113" r="18" fill="#050d08"/>
                    <circle cx="104" cy="113" r="7"/>
                    <circle cx="216" cy="113" r="7"/>
                  </g>
                  <g fill="currentColor">
                    <circle cx="84" cy="121" r="2.4"/>
                    <circle cx="236" cy="121" r="2.4"/>
                    <circle cx="160" cy="35" r="2"/>
                  </g>
                </svg>
"""

MAIL_ART = """
                <svg class="project-art project-art--mail" viewBox="0 0 320 180" fill="none">
                  <defs>
                    <linearGradient id="mailGlow" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0" stop-color="#00ff41" stop-opacity=".2"/>
                      <stop offset="1" stop-color="#00ff41" stop-opacity="0"/>
                    </linearGradient>
                  </defs>
                  <circle cx="160" cy="90" r="78" fill="url(#mailGlow)" stroke="currentColor" stroke-opacity=".22" stroke-dasharray="4 7"/>
                  <circle cx="160" cy="90" r="58" stroke="currentColor" stroke-opacity=".16"/>
                  <g stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="82" y="55" width="156" height="100" rx="16" fill="#050d08" fill-opacity=".85"/>
                    <path d="m87 63 73 52 73-52"/>
                    <path d="M88 145l48-37M232 145l-48-37" stroke-opacity=".5"/>
                    <rect x="148" y="94" width="24" height="21" rx="3" fill="#050d08"/>
                    <path d="M153 94v-7a7 7 0 0 1 14 0v7"/>
                    <circle cx="160" cy="104" r="2" fill="currentColor"/>
                  </g>
                  <g fill="currentColor">
                    <circle cx="246" cy="52" r="3.4"/>
                    <circle cx="76" cy="131" r="2.2"/>
                  </g>
                </svg>
"""

PROJECTS_BODY = f"""
    <section class="page-hero" aria-labelledby="page-title">
      <div class="container">
        <nav class="page-hero__crumbs" aria-label="Breadcrumb">
          <a href="/">Home</a><span>/</span><span>Projects</span>
        </nav>
        <h1 class="page-hero__title" id="page-title">Ideas turned into<br><span class="text-gradient">working products.</span></h1>
        <p class="page-hero__lead">Two platforms built under the ANSH AFT brand — each with a different job to do, and each built to be useful rather than decorative.</p>
      </div>
    </section>

    <section class="section" aria-labelledby="projects-list-title">
      <div class="container">
        <header class="section-head reveal">
          <p class="eyebrow"><span class="eyebrow__num">01</span> Featured Projects</p>
          <h2 class="section__title" id="projects-list-title">Platforms under<br><span class="text-gradient">the ANSH AFT brand.</span></h2>
        </header>

        <div class="projects__grid">
          <article class="project-card glass reveal">
            <div class="project-card__visual project-card__visual--vehicle" aria-hidden="true">
              <span class="project-card__index">AFT / 01</span>
              <span class="project-card__hud project-card__hud--tr">VEHICLE DATA</span>
              <span class="project-card__hud project-card__hud--br">INFO PLATFORM</span>
{VEHICLE_ART}
              <span class="project-card__scan"></span>
            </div>
            <div class="project-card__body">
              <div class="project-card__meta">
                <span class="tag">Vehicle Information</span>
                <span class="tag">Web Platform</span>
              </div>
              <h2>AFT VEHICLE INFO</h2>
              <p>A vehicle information platform developed under the ANSH AFT brand.</p>
              <div class="project-card__footer">
                <span class="project-card__domain">aft-vehicle-info.vercel.app</span>
                <a class="btn btn--primary btn--small project-card__cta" href="https://aft-vehicle-info.vercel.app/" target="_blank" rel="noopener noreferrer" aria-label="Visit AFT Vehicle Info (opens in a new tab)">
                  <span>Visit Project</span>
                  {ARROW}
                </a>
              </div>
            </div>
          </article>

          <article class="project-card glass reveal" data-delay="1">
            <div class="project-card__visual project-card__visual--mail" aria-hidden="true">
              <span class="project-card__index">AFT / 02</span>
              <span class="project-card__hud project-card__hud--tr">PRIVATE INBOX</span>
              <span class="project-card__hud project-card__hud--br">MAIL PLATFORM</span>
{MAIL_ART}
              <span class="project-card__scan"></span>
            </div>
            <div class="project-card__body">
              <div class="project-card__meta">
                <span class="tag">Privacy-focused Mail</span>
                <span class="tag">Web Platform</span>
              </div>
              <h2>ANSH AFT MAIL</h2>
              <p>A privacy-focused mail platform developed under the ANSH AFT brand.</p>
              <div class="project-card__footer">
                <span class="project-card__domain">ansh-aft-mail.netlify.app</span>
                <a class="btn btn--primary btn--small project-card__cta" href="https://ansh-aft-mail.netlify.app/" target="_blank" rel="noopener noreferrer" aria-label="Visit ANSH AFT Mail (opens in a new tab)">
                  <span>Visit Project</span>
                  {ARROW}
                </a>
              </div>
            </div>
          </article>
        </div>

        <p class="projects__note reveal"><span class="status-dot"></span> Both project links open in a new tab and remain hosted on their existing platforms.</p>
      </div>
    </section>

    <section class="section" aria-labelledby="projects-next-title">
      <div class="container">
        <header class="section-head reveal">
          <p class="eyebrow"><span class="eyebrow__num">02</span> Where to next</p>
          <h2 class="section__title" id="projects-next-title">Keep exploring.</h2>
        </header>
        <div class="page-links reveal">
          <a href="/about/"><span>{ICONS['target']}</span><span>About me</span></a>
          <a href="/skills/"><span>{ICONS['code']}</span><span>Skills &amp; research interests</span></a>
          <a href="/connect/"><span>{ICONS['shield']}</span><span>Contact &amp; connect</span></a>
          <a href="/"><span>{ICONS['web']}</span><span>Back to home</span></a>
        </div>
      </div>
    </section>
"""

# ---------------------------------------------------------------- connect

CONNECT_BODY = f"""
    <section class="page-hero" aria-labelledby="page-title">
      <div class="container">
        <nav class="page-hero__crumbs" aria-label="Breadcrumb">
          <a href="/">Home</a><span>/</span><span>Connect</span>
        </nav>
        <h1 class="page-hero__title" id="page-title">Let's keep the web<br><span class="text-gradient">a little safer.</span></h1>
        <p class="page-hero__lead">Follow the learning journey on GitHub, explore the projects, or start a conversation about web security and responsible disclosure.</p>
      </div>
    </section>

    <section class="section" aria-labelledby="connect-links-title">
      <div class="container">
        <header class="section-head reveal">
          <p class="eyebrow"><span class="eyebrow__num">01</span> Connect</p>
          <h2 class="section__title" id="connect-links-title">Reach me<br><span class="text-gradient">directly.</span></h2>
        </header>

        <div class="connect__links reveal" aria-label="ANSH AFT links">
          <a class="connect-link" href="mailto:{EMAIL}">
            <span class="connect-link__icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="14" rx="2.5" stroke="currentColor" stroke-width="1.7"/><path d="m4 7 8 6 8-6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
            <span class="connect-link__body">
              <span class="connect-link__label">Email</span>
              <span class="connect-link__value">{EMAIL}</span>
            </span>
            {ARROW}
          </a>

          <a class="connect-link" href="https://github.com/anshaftofficial" target="_blank" rel="noopener noreferrer">
            <span class="connect-link__icon" aria-hidden="true">{GITHUB_ICON}</span>
            <span class="connect-link__body">
              <span class="connect-link__label">GitHub</span>
              <span class="connect-link__value">@anshaftofficial</span>
            </span>
            {ARROW}
          </a>

          <a class="connect-link" href="https://aft-vehicle-info.vercel.app/" target="_blank" rel="noopener noreferrer">
            <span class="connect-link__icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M3 15h18l-1.5-4.2A3.5 3.5 0 0 0 16.2 8.3L14 7.8 12.5 5.9A2.4 2.4 0 0 0 10.6 5H8.2c-.8 0-1.6.4-2.1 1L4.9 8l-1.4.4A3.5 3.5 0 0 0 1.7 11L3 15Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="7.2" cy="15.5" r="2" stroke="currentColor" stroke-width="1.7"/><circle cx="16.8" cy="15.5" r="2" stroke="currentColor" stroke-width="1.7"/></svg></span>
            <span class="connect-link__body">
              <span class="connect-link__label">AFT Vehicle Info</span>
              <span class="connect-link__value">aft-vehicle-info.vercel.app</span>
            </span>
            {ARROW}
          </a>

          <a class="connect-link" href="https://ansh-aft-mail.netlify.app/" target="_blank" rel="noopener noreferrer">
            <span class="connect-link__icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="14" rx="2.5" stroke="currentColor" stroke-width="1.7"/><path d="m4 7 8 6 8-6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
            <span class="connect-link__body">
              <span class="connect-link__label">ANSH AFT Mail</span>
              <span class="connect-link__value">ansh-aft-mail.netlify.app</span>
            </span>
            {ARROW}
          </a>
        </div>

        <p class="connect__note reveal" style="margin-top:26px">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3 4.5 6v5.4c0 4.4 3.1 8.3 7.5 9.6 4.4-1.3 7.5-5.2 7.5-9.6V6L12 3Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 8v4M12 15h.01" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>
          <span>For security reports, please use the contact channel provided by the affected project. Never test a system without permission.</span>
        </p>
      </div>
    </section>

    <section class="section" aria-labelledby="connect-next-title">
      <div class="container">
        <header class="section-head reveal">
          <p class="eyebrow"><span class="eyebrow__num">02</span> Where to next</p>
          <h2 class="section__title" id="connect-next-title">Keep exploring.</h2>
        </header>
        <div class="page-links reveal">
          <a href="/about/"><span>{ICONS['target']}</span><span>About me</span></a>
          <a href="/skills/"><span>{ICONS['code']}</span><span>Skills &amp; research interests</span></a>
          <a href="/projects/"><span>{ICONS['web']}</span><span>Featured projects</span></a>
          <a href="/"><span>{ICONS['shield']}</span><span>Back to home</span></a>
        </div>
      </div>
    </section>
"""

PAGES = [
    (
        "about",
        "About — ANSH AFT (ANSH TIWARI), Cybersecurity Researcher",
        "About ANSH AFT (ANSH TIWARI): a cybersecurity researcher and web security learner focused on vulnerability research, OSINT and responsible disclosure.",
        "About",
        ABOUT_BODY,
    ),
    (
        "skills",
        "Skills — ANSH AFT (ANSH TIWARI), Cybersecurity Researcher",
        "Skills and research interests of ANSH AFT (ANSH TIWARI): web application security, penetration testing, vulnerability research, OSINT, Linux, Python and more.",
        "Skills",
        SKILLS_BODY,
    ),
    (
        "projects",
        "Projects — ANSH AFT (ANSH TIWARI), Cybersecurity Researcher",
        "Featured projects by ANSH AFT (ANSH TIWARI): AFT Vehicle Info and ANSH AFT Mail — two web platforms built under the ANSH AFT brand.",
        "Projects",
        PROJECTS_BODY,
    ),
    (
        "connect",
        "Connect — ANSH AFT (ANSH TIWARI), Cybersecurity Researcher",
        "Contact ANSH AFT (ANSH TIWARI): cybersecurity researcher and web security learner. Reach out by email, on GitHub, or explore the ANSH AFT projects.",
        "Connect",
        CONNECT_BODY,
    ),
]


def main():
    for slug, title, description, active, body in PAGES:
        directory = ROOT / slug
        directory.mkdir(parents=True, exist_ok=True)
        (directory / "index.html").write_text(
            page(slug, title, description, active, None, body), encoding="utf-8"
        )
        print("wrote", directory / "index.html")


if __name__ == "__main__":
    main()
