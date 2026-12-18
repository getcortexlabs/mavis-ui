import { defineConfig } from 'vitepress'
import { jolt } from '@rafaelaugusto/jolt/vite'
import { existsSync } from 'node:fs'
import { librarySidebar, categoryLabel, guideLink } from './navigation.mjs'

const site = 'https://mavis-ui.getcortexlabs.com'
const socialImage = `${site}/images/mavis-ui-social.jpg`
const socialImageAlt =
  'Mavis UI — Native UI. Made with character. Mavis Vermillion on a dark background.'
const repo = 'https://github.com/getcortexlabs/mavis-ui'
const cortex = '<a href="https://getcortexlabs.com/">Cortex Labs</a>'

function theme(prefix, pt = false) {
  return {
    nav: [
      { text: pt ? 'Estúdio' : 'Studio', link: `${prefix}/#studio` },
      { text: pt ? 'Guia' : 'Guide', link: `${prefix}/guide/`, activeMatch: `${prefix}/guide/` },
      {
        text: pt ? 'Componentes' : 'Components',
        link: `${prefix}/components/`,
        activeMatch: `${prefix}/components/`,
      },
      {
        text: pt ? 'Composições' : 'Compositions',
        link: `${prefix}/compositions/`,
        activeMatch: `${prefix}/compositions/`,
      },
      { text: 'Showcase', link: `${prefix}/showcase/`, activeMatch: `${prefix}/showcase/` },
    ],
    sidebar: [
      {
        text: pt ? 'Comece aqui' : 'Start here',
        items: [
          guideLink(prefix, pt, '', pt ? 'Introdução' : 'Introduction'),
          guideLink(prefix, pt, 'foundation', pt ? 'Começar' : 'Getting started'),
          guideLink(
            prefix,
            pt,
            'native-adapters',
            pt ? 'Outros frameworks nativos' : 'Direct native frameworks',
          ),
          guideLink(prefix, pt, 'create', pt ? 'Criar um projeto' : 'Create a project'),
          guideLink(
            prefix,
            pt,
            'adopt-platforms',
            pt ? 'Adicionar uma plataforma' : 'Add a platform',
          ),
          { text: pt ? 'Compartilhar telas' : 'Share screens', link: `${prefix}/guide/sharing` },
          guideLink(
            prefix,
            pt,
            'stability',
            pt ? 'Estabilidade e atualização' : 'Stability and upgrades',
          ),
          guideLink(
            prefix,
            pt,
            'component-costs',
            pt ? 'Custo dos componentes' : 'Component costs',
          ),
          guideLink(prefix, pt, 'modular', pt ? 'Instalação modular' : 'Modular installation'),
          { text: pt ? 'Ícones do aplicativo' : 'App icons', link: `${prefix}/guide/app-icons` },
          {
            text: pt ? 'Notificações push' : 'Push notifications',
            link: `${prefix}/guide/push-notifications`,
          },
          guideLink(
            prefix,
            pt,
            'ota-updates',
            pt ? 'Atualizações pela rede' : 'Over-the-air updates',
          ),
          guideLink(
            prefix,
            pt,
            'component-contract',
            pt ? 'Contrato dos componentes' : 'Component contract',
          ),
          { text: pt ? 'Layout e texto' : 'Layout and text', link: `${prefix}/guide/layout` },
          { text: pt ? 'Acessibilidade' : 'Accessibility', link: `${prefix}/guide/accessibility` },
          { text: pt ? 'Temas' : 'Themes', link: `${prefix}/guide/themes` },
          guideLink(
            prefix,
            pt,
            'web-motion',
            pt ? 'Capacidades Jolt Web' : 'Jolt Web capabilities',
          ),
          guideLink(prefix, pt, 'web', pt ? 'Compartilhar com a Web' : 'Sharing with the Web'),
          guideLink(prefix, pt, 'nuxt', 'Nuxt, SSR & SSG'),
          guideLink(
            prefix,
            pt,
            'native-desktop',
            pt ? 'Mac e Windows nativos' : 'Native Mac and Windows',
          ),
          guideLink(
            prefix,
            pt,
            'desktop-components',
            pt ? 'Componentes de desktop' : 'Desktop components',
          ),
          guideLink(prefix, pt, 'macos-appkit', pt ? 'Exemplo AppKit' : 'AppKit example'),
          {
            text: pt ? 'Arquitetura e suporte' : 'Architecture and support',
            link: `${prefix}/guide/architecture`,
          },
        ],
      },
      { text: pt ? 'Todos os componentes' : 'All components', link: `${prefix}/components/` },
      ...librarySidebar(prefix, pt),
      {
        text: 'Showcase',
        items: [
          { text: pt ? 'Exemplos completos' : 'Complete examples', link: `${prefix}/showcase/` },
          { text: 'Atlas', link: `${prefix}/showcase/atlas` },
          { text: 'Lustre', link: `${prefix}/showcase/lustre` },
          { text: 'Current', link: `${prefix}/showcase/current` },
          { text: 'Field', link: `${prefix}/showcase/field` },
          {
            text: pt ? 'Controles de veículo' : 'Vehicle controls',
            link: `${prefix}/showcase/vehicle`,
          },
          { text: pt ? 'Sessão de foco' : 'Focus session', link: `${prefix}/showcase/focus` },
          { text: pt ? 'Perfil' : 'Profile', link: `${prefix}/showcase/profile` },
          { text: pt ? 'Equipe' : 'Team', link: `${prefix}/showcase/team` },
          { text: pt ? 'Biblioteca' : 'Library', link: `${prefix}/showcase/library` },
          { text: pt ? 'Central de ajuda' : 'Help center', link: `${prefix}/showcase/help` },
          { text: 'Atelier', link: `${prefix}/showcase/studio` },
          { text: 'Morrow', link: `${prefix}/showcase/morrow` },
          { text: 'Kinetic', link: `${prefix}/showcase/kinetic` },
          { text: 'Forma', link: `${prefix}/showcase/forma` },
          { text: 'Gather', link: `${prefix}/showcase/gather` },
          { text: 'Field Guide', link: `${prefix}/showcase/field-guide` },
          { text: 'Afterglow', link: `${prefix}/showcase/afterglow` },
        ],
      },
      {
        text: pt ? 'O projeto' : 'The project',
        collapsed: true,
        items: [
          {
            text: pt ? 'Princípios de design' : 'Design principles',
            link: `${prefix}/guide/design`,
          },
          { text: 'Roadmap', link: `${prefix}/guide/roadmap` },
          { text: pt ? 'Ecossistema' : 'Ecosystem', link: `${prefix}/guide/ecosystem` },
        ],
      },
    ].map((group) =>
      group.items
        ? { ...group, text: categoryLabel(group.text, group.items.length), collapsed: true }
        : group,
    ),
    outline: { level: [2, 3], label: pt ? 'Nesta página' : 'On this page' },
    editLink: {
      pattern: `${repo}/edit/main/docs/:path`,
      text: pt ? 'Editar esta página no GitHub' : 'Edit this page on GitHub',
    },
    footer: {
      message: pt
        ? 'Componentes para NativeScript e Web. Começando por Vue.'
        : 'Components for NativeScript and Web. Starting with Vue.',
      copyright: pt
        ? `Mantido por Rafael Augusto e ${cortex}`
        : `Maintained by Rafael Augusto and ${cortex}`,
    },
    ...(pt
      ? {
          docFooter: { prev: 'Anterior', next: 'Próxima' },
          darkModeSwitchLabel: 'Aparência',
          lightModeSwitchTitle: 'Mudar para o tema claro',
          darkModeSwitchTitle: 'Mudar para o tema escuro',
          sidebarMenuLabel: 'Menu',
          returnToTopLabel: 'Voltar ao topo',
          langMenuLabel: 'Mudar o idioma',
          notFound: {
            title: 'Página não encontrada',
            quote: 'Esta página ainda não está aqui.',
            linkText: 'Voltar ao início',
          },
        }
      : {}),
  }
}

const analytics = 'G-F51F0TLE62'

const googleTag = `window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
gtag("js", new Date());
gtag("set", "allow_ad_personalization_signals", false);
gtag("config", "${analytics}");
(() => {
  const fromAd = /[?&](gclid|gbraid|wbraid|utm_[a-z]+)=/.test(location.search) || /(?:^|;\\s*)_gcl_(aw|gb|gs)=/.test(document.cookie);
  const triggers = ["pointerdown", "pointermove", "keydown", "touchstart", "scroll", "wheel"];
  const load = () => {
    triggers.forEach((type) => removeEventListener(type, load, true));
    if (document.querySelector("script[data-gtag]")) return;
    const tag = document.createElement("script");
    tag.async = true;
    tag.dataset.gtag = "";
    tag.src = "https://www.googletagmanager.com/gtag/js?id=${analytics}";
    document.head.append(tag);
  };
  if (fromAd) load();
  else triggers.forEach((type) => addEventListener(type, load, { capture: true, passive: true }));
})();`

export default defineConfig({
  vite: {
    plugins: [jolt()],
    server: { proxy: { '/playground': 'http://127.0.0.1:5173' } },
  },
  title: 'Mavis UI',
  description:
    'Thoughtful Vue components for Web, iOS and Android, with an experimental Mac target. Interfaces with character.',
  lang: 'en-US',
  cleanUrls: true,
  appearance: true,
  sitemap: { hostname: site },
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
    ['meta', { name: 'theme-color', content: '#f9f8f4' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:site_name', content: 'Mavis UI' }],
    ['meta', { property: 'og:image', content: socialImage }],
    ['meta', { property: 'og:image:type', content: 'image/jpeg' }],
    ['meta', { property: 'og:image:width', content: '1200' }],
    ['meta', { property: 'og:image:height', content: '630' }],
    ['meta', { property: 'og:image:alt', content: socialImageAlt }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    ['meta', { name: 'twitter:image', content: socialImage }],
    ['meta', { name: 'twitter:image:alt', content: socialImageAlt }],
    ['script', {}, googleTag],
  ],
  transformHead({ pageData }) {
    if (pageData.isNotFound || pageData.relativePath === '404.md') {
      return [['meta', { name: 'robots', content: 'noindex, follow' }]]
    }
    const path = pageData.relativePath.replace(/index\.md$/, '').replace(/\.md$/, '')
    const url = `${site}/${path}`
    const portuguese = pageData.relativePath.startsWith('pt-BR/')
    const language = portuguese ? 'pt-BR' : 'en'
    const sourcePath = pageData.relativePath.replace(/^pt-BR\//, '')
    const translatedPath = sourcePath.replace(/index\.md$/, '').replace(/\.md$/, '')
    const alternates = [
      ['en', sourcePath, `${site}/${translatedPath}`],
      ['pt-BR', `pt-BR/${sourcePath}`, `${site}/pt-BR/${translatedPath}`],
      ['x-default', sourcePath, `${site}/${translatedPath}`],
    ].filter(([, file]) => existsSync(new URL(`../${file}`, import.meta.url)))
    const title = pageData.title ? `${pageData.title} | Mavis UI` : 'Mavis UI'
    const description =
      pageData.description ||
      (portuguese
        ? 'Componentes de UI para NativeScript, começando por Vue. Conheça o Mavis UI.'
        : 'Native UI components with character. Built for NativeScript, starting with Vue.')
    const structuredData = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebSite',
          '@id': `${site}/#website`,
          name: 'Mavis UI',
          url: `${site}/`,
          inLanguage: ['en', 'pt-BR'],
        },
        {
          '@type': 'WebPage',
          '@id': `${url}#webpage`,
          url,
          name: title,
          description,
          inLanguage: language,
          isPartOf: { '@id': `${site}/#website` },
          primaryImageOfPage: {
            '@type': 'ImageObject',
            contentUrl: socialImage,
            width: 1200,
            height: 630,
          },
        },
      ],
    }
    return [
      ['link', { rel: 'canonical', href: url }],
      ...alternates.map(([hreflang, , href]) => ['link', { rel: 'alternate', hreflang, href }]),
      ['meta', { name: 'robots', content: 'index, follow, max-image-preview:large' }],
      ['meta', { property: 'og:url', content: url }],
      ['meta', { property: 'og:locale', content: portuguese ? 'pt_BR' : 'en_US' }],
      ['meta', { property: 'og:locale:alternate', content: portuguese ? 'en_US' : 'pt_BR' }],
      ['meta', { property: 'og:title', content: title }],
      ['meta', { property: 'og:description', content: description }],
      ['meta', { name: 'twitter:title', content: title }],
      ['meta', { name: 'twitter:description', content: description }],
      [
        'script',
        { type: 'application/ld+json' },
        JSON.stringify(structuredData).replace(/</g, '\\u003c'),
      ],
    ]
  },
  themeConfig: {
    logo: '/favicon.svg',
    socialLinks: [{ icon: 'github', link: repo }],
    search: {
      provider: 'local',
      options: {
        locales: {
          'pt-BR': {
            translations: {
              button: { buttonText: 'Buscar', buttonAriaLabel: 'Buscar na documentação' },
              modal: {
                noResultsText: 'Nenhum resultado para',
                resetButtonTitle: 'Limpar busca',
                displayDetails: 'Exibir detalhes',
                footer: { selectText: 'selecionar', navigateText: 'navegar', closeText: 'fechar' },
              },
            },
          },
        },
      },
    },
  },
  locales: {
    root: { label: 'English', lang: 'en-US', link: '/', themeConfig: theme('') },
    'pt-BR': {
      label: 'Português',
      lang: 'pt-BR',
      link: '/pt-BR/',
      description:
        'Componentes Vue para Web, iOS e Android, com Mac em fase experimental. Interfaces com personalidade.',
      themeConfig: theme('/pt-BR', true),
    },
  },
})
