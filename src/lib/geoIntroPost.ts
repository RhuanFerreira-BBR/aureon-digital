import type { BlogBlock, BlogInlineLink, BlogPost } from './blog';
import { blogSlugs } from './blogRoutes';
import { contactEmail } from './contact';

const heading = (id: string, text: string): BlogBlock => ({ kind: 'heading', id, text });
const paragraph = (text: string, links?: BlogInlineLink[]): BlogBlock => ({ kind: 'paragraph', text, links });
const question = (question: string, answer: string): BlogBlock => ({ kind: 'question', question, answer });

const ptTitle = 'O que é GEO e como fazer sua marca aparecer no ChatGPT e nos resumos de IA do Google';
const enTitle = 'What is GEO, and how do you get your brand cited by ChatGPT and Google AI Overviews?';
const ptDescription = 'GEO é a otimização para ser citado por IAs como ChatGPT e Google AI Overviews. Entenda o que é, como funciona e veja um checklist para começar.';
const enDescription = 'GEO is optimization for getting cited by AI tools like ChatGPT and Google AI Overviews. Learn what it is, how it works and how to start with a simple checklist.';

export const geoIntroPost: BlogPost = {
  id: 'geo-intro',
  featured: true,
  accent: '#D4AF37',
  image: '/blog/seo-geo.svg',
  published: '2026-12-02',
  modified: '2026-12-02',
  author: 'AUREON',
  schemaType: 'BlogPosting',
  serviceHref: '/#contact',
  sources: [],
  locales: {
    pt: {
      slug: blogSlugs['geo-intro'].pt,
      category: 'GEO',
      title: ptTitle,
      excerpt: ptDescription,
      readTime: '4 min de leitura',
      seoTitle: `${ptTitle} | AUREON`,
      seoDescription: ptDescription,
      imageAlt: 'Ilustração sobre SEO e GEO',
      blocks: [
        paragraph('Cada vez mais gente faz a pergunta direto para uma IA, em vez de abrir dez links. Se a sua empresa não aparece na resposta, o cliente nem chega ao seu site. É aí que entra o GEO.'),
        paragraph('Quando alguém pergunta ao ChatGPT, ao Perplexity ou ao Google (nos resumos de IA, os AI Overviews) qual empresa contratar, a resposta vem pronta, com poucas marcas citadas. Quem não está entre elas perde a visita antes mesmo de ela acontecer.'),
        heading('o-que-e-geo', 'O que é GEO'),
        paragraph('GEO vem de Generative Engine Optimization, ou otimização para mecanismos generativos. É o trabalho de deixar a sua marca fácil de entender, confiável e citável para as IAs que respondem perguntas. O SEO continua importante: ele faz o seu site ser encontrado em buscas. O GEO cuida de como as IAs descrevem e recomendam a sua empresa.', [
          { label: 'O SEO continua importante', href: '/blog/seo-geo-busca-ia' },
        ]),
        { kind: 'quote', text: 'SEO ajuda o seu site a ser encontrado. GEO ajuda a sua marca a ser citada na resposta.' },
        heading('como-a-ia-decide', 'Como uma IA decide quem citar'),
        paragraph('Ninguém de fora enxerga a regra exata, e ela muda com frequência. Mesmo assim, dá para trabalhar com o que costuma pesar:'),
        {
          kind: 'list',
          ordered: false,
          items: [
            'Clareza: a IA precisa entender rápido o que a sua empresa faz, para quem e onde.',
            'Fontes confiáveis: menções à sua marca em sites, diretórios e veículos relevantes, e não só no seu próprio site.',
            'Consistência: nome, serviços e descrição iguais em todos os lugares onde a marca aparece.',
            'Conteúdo que responde: páginas que respondem à pergunta de forma direta, com dados e exemplos.',
            'Base técnica: site rápido, indexável e com dados estruturados.',
          ],
        },
        heading('checklist-geo', 'Checklist inicial de GEO'),
        {
          kind: 'list',
          ordered: true,
          items: [
            'Escreva em uma frase o que a sua empresa faz e use essa mesma frase no site, no LinkedIn e nos perfis públicos.',
            'Crie páginas de serviço claras, uma por serviço, com o público atendido e as perguntas mais comuns.',
            'Responda dúvidas reais dos clientes em artigos, com a resposta direta logo nos primeiros parágrafos.',
            'Adicione dados estruturados (schema) para organização, serviços e perguntas frequentes.',
            'Confira se o nome da marca está escrito sempre do mesmo jeito. Variações confundem tanto pessoas quanto IAs.',
            'Busque menções em fontes externas: parceiros, associações, matérias e diretórios do seu setor.',
            'Pergunte às IAs sobre o seu mercado, como se fosse um cliente, e anote se a sua marca aparece e como é descrita.',
          ],
        },
        heading('geo-substitui-seo', 'Isso substitui o SEO?'),
        paragraph('Não. Um site lento, difícil de rastrear ou sem conteúdo útil atrapalha as duas frentes. O melhor resultado vem quando site, SEO e GEO são pensados juntos.', [
          { label: 'site lento', href: '/blog/performance-core-web-vitals' },
        ]),
        heading('garantia-de-citacao', 'Dá para garantir que a IA vai citar a minha marca?'),
        paragraph('Não. Nenhuma agência séria promete isso, porque as respostas das IAs variam e dependem de sistemas que não controlamos. O que dá para fazer é aumentar as chances: deixar a marca clara, consistente e bem referenciada.'),
        heading('por-onde-comecar', 'Por onde começar'),
        paragraph('Comece pelo teste mais simples: pergunte a uma IA quem são as melhores empresas do seu segmento na sua cidade e veja o que ela responde sobre você. Se o resultado for fraco ou errado, você já sabe onde agir.'),
        paragraph('Na AUREON, a gente cuida de site, SEO e GEO juntos, para a sua marca ser encontrada e escolhida. Para uma conversa sobre o seu caso, escreva para contato@aureondigital.co.', [
          { label: 'encontrada e escolhida', href: '/blog/site-que-converte' },
          { label: contactEmail.pt, href: `mailto:${contactEmail.pt}` },
        ]),
        heading('perguntas-frequentes', 'Perguntas frequentes'),
        question('GEO é a mesma coisa que SEO?', 'Não. SEO busca posicionar o seu site em resultados de busca. GEO busca fazer a sua marca ser entendida e citada nas respostas de IAs. Os dois se complementam.'),
        question('Quanto tempo leva para ver resultado em GEO?', 'Não há prazo fixo. Depende do ponto de partida da marca, do mercado e das fontes que citam a empresa. Medir de tempos em tempos é o caminho mais seguro.'),
        question('Preciso de um site novo para fazer GEO?', 'Nem sempre. Muitas vezes dá para começar ajustando páginas, textos e dados estruturados do site atual.'),
      ],
    },
    en: {
      slug: blogSlugs['geo-intro'].en,
      category: 'GEO',
      title: enTitle,
      excerpt: enDescription,
      readTime: '4 min read',
      seoTitle: `${enTitle} | AUREON`,
      seoDescription: enDescription,
      imageAlt: 'Illustration about SEO and GEO',
      blocks: [
        paragraph('More and more people ask an AI a question instead of scrolling through ten blue links. If your company is not in the answer, the buyer never reaches your site. That is the gap GEO is built to close.'),
        paragraph('Ask ChatGPT, Perplexity or Google (in its AI Overviews) which company to hire, and the answer arrives ready-made, with only a few brands named. If you are not one of them, you lose the visit before it ever happens.'),
        heading('what-geo-means', 'What GEO means'),
        paragraph('GEO stands for Generative Engine Optimization. It is the work of making your brand easy to understand, trustworthy and quotable for the AI tools that answer questions. SEO still matters: it gets your site found in search. GEO is about how AI tools describe and recommend your company.', [
          { label: 'SEO still matters', href: '/en/blog/seo-geo-ai-search' },
        ]),
        { kind: 'quote', text: 'SEO helps your site get found. GEO helps your brand get named in the answer.' },
        heading('how-ai-decides', 'How an AI decides who to cite'),
        paragraph('Nobody outside these companies sees the exact rules, and they change often. Still, a few things tend to matter, and you can work on all of them:'),
        {
          kind: 'list',
          ordered: false,
          items: [
            'Clarity: an AI needs to grasp quickly what you do, who you serve and where.',
            'Trusted sources: mentions of your brand on third-party sites, directories and publications, not only on your own site.',
            'Consistency: the same name, services and description everywhere your brand appears.',
            'Content that answers: pages that respond to the question directly, with specifics and examples.',
            'Technical basics: a fast, crawlable site with structured data.',
          ],
        },
        heading('geo-checklist', 'A starter GEO checklist'),
        {
          kind: 'list',
          ordered: true,
          items: [
            'Write one sentence that says what your company does, and use it word for word on your site, LinkedIn and public profiles.',
            'Build a clear page for each service, with who it is for and the questions buyers ask most.',
            'Answer real customer questions in articles, with the direct answer in the first paragraph.',
            'Add structured data (schema) for your organization, services and FAQs.',
            'Check that your brand name is written the same way everywhere. Variations confuse people and AI tools alike.',
            'Earn mentions from outside sources: partners, industry groups, press and directories in your field.',
            'Ask the AI tools about your market the way a customer would, and note whether you appear and how you are described.',
          ],
        },
        heading('does-geo-replace-seo', 'Does GEO replace SEO?'),
        paragraph('No. A slow site that is hard to crawl, or one with thin content, hurts both. The best results come from planning your website, SEO and GEO together.'),
        heading('citation-guarantees', 'Can anyone guarantee an AI will cite my brand?'),
        paragraph('No. Answers vary from one AI tool to the next and depend on systems nobody outside controls, so be wary of anyone who promises it. What you can do is improve your odds: make the brand clear, consistent and well referenced.'),
        heading('where-to-start', 'Where to start'),
        paragraph('Run the simplest test first. Ask an AI tool who the best companies in your field and city are, then read what it says about you. If the result is weak or wrong, you know where to begin.'),
        paragraph('At AUREON we handle web design, SEO and GEO together, so your brand gets found and chosen. To talk about your situation, write to contact@aureondigital.co.', [
          { label: contactEmail.en, href: `mailto:${contactEmail.en}` },
        ]),
        heading('frequently-asked-questions', 'Frequently asked questions'),
        question('Is GEO the same as SEO?', 'No. SEO aims to rank your site in search results. GEO aims to get your brand understood and named in AI answers. They work best together.'),
        question('How long does GEO take to show results?', 'There is no fixed timeline. It depends on where the brand starts, the market and the sources that mention the company. Checking at regular intervals is the safest way to see progress.'),
        question('Do I need a new website to do GEO?', 'Not always. Often you can start by improving the pages, copy and structured data on your current site.'),
      ],
    },
  },
};
