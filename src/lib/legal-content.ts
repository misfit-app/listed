import type { Locale } from "@/lib/i18n";

export type LegalSection = { heading: string; body: string[]; bullets?: string[] };
export type LegalDoc = { title: string; updated: string; sections: LegalSection[] };

const CONTACT = "hello@listed.fit";

const privacyEn: LegalDoc = {
  title: "Privacy Policy",
  updated: "Last updated: August 13, 2026",
  sections: [
    {
      heading: "1. Who we are",
      body: [
        `Listed is operated by Ana Soares, Billstedter Hauptstrasse 98, 22117 Hamburg, Germany. Contact: ${CONTACT}.`,
      ],
    },
    {
      heading: "2. What we collect",
      body: [],
      bullets: [
        "Account information: email address, and any name you provide",
        "Content you create: lists, list items, product links, images, and planning/budget data you add",
        "Technical data: standard web server logs (IP address, browser type, timestamps) collected automatically",
      ],
    },
    {
      heading: "3. How we use it",
      body: [
        "We use your data to provide the service (creating and displaying your lists), to communicate with you about your account, and to improve the product. We do not sell your personal data.",
      ],
    },
    {
      heading: "4. Third parties who process data on our behalf",
      body: [],
      bullets: [
        "Lovable Cloud / Supabase: hosting, authentication, and database storage",
        "Google Fonts: used for typography (loaded from Google's servers)",
      ],
    },
    {
      heading: "5. Your rights (GDPR)",
      body: [
        `If you are in the EU, you have the right to access, correct, delete, or export your personal data, and to object to certain processing. Contact ${CONTACT} to exercise these rights.`,
      ],
    },
    {
      heading: "6. Data retention",
      body: [
        "We retain your account and list data for as long as your account is active. You can request deletion at any time.",
      ],
    },
    {
      heading: "7. Cookies",
      body: [
        "Listed only uses essential cookies and local browser storage needed to keep you signed in and to remember your language choice. We do not use analytics, advertising, or tracking cookies today. If that changes, this section will be updated and a consent banner added.",
      ],
    },
    {
      heading: "8. Changes to this policy",
      body: [
        "We may update this policy from time to time. Material changes will be noted on this page.",
      ],
    },
    { heading: "9. Contact", body: [`Questions about this policy: ${CONTACT}`] },
  ],
};

const privacyPt: LegalDoc = {
  title: "Política de Privacidade",
  updated: "Última atualização: 13 de agosto de 2026",
  sections: [
    {
      heading: "1. Quem somos",
      body: [
        `O Listed é operado por Ana Soares, Billstedter Hauptstrasse 98, 22117 Hamburgo, Alemanha. Contato: ${CONTACT}.`,
      ],
    },
    {
      heading: "2. O que coletamos",
      body: [],
      bullets: [
        "Dados da conta: endereço de e-mail e qualquer nome que você informar",
        "Conteúdo que você cria: listas, itens, links de produtos, imagens e dados de planejamento/orçamento",
        "Dados técnicos: registros padrão de servidor (endereço IP, tipo de navegador, data e hora), coletados automaticamente",
      ],
    },
    {
      heading: "3. Como usamos",
      body: [
        "Usamos seus dados para oferecer o serviço (criar e exibir suas listas), para falar com você sobre sua conta e para melhorar o produto. Não vendemos seus dados pessoais.",
      ],
    },
    {
      heading: "4. Terceiros que processam dados em nosso nome",
      body: [],
      bullets: [
        "Lovable Cloud / Supabase: hospedagem, autenticação e banco de dados",
        "Google Fonts: tipografia (carregada dos servidores do Google)",
      ],
    },
    {
      heading: "5. Seus direitos (GDPR)",
      body: [
        `Se você está na UE, tem o direito de acessar, corrigir, excluir ou exportar seus dados pessoais e de se opor a determinados tratamentos. Escreva para ${CONTACT} para exercer esses direitos.`,
      ],
    },
    {
      heading: "6. Retenção de dados",
      body: [
        "Guardamos os dados da sua conta e das suas listas enquanto a conta estiver ativa. Você pode solicitar a exclusão a qualquer momento.",
      ],
    },
    {
      heading: "7. Cookies",
      body: [
        "O Listed usa apenas cookies essenciais e armazenamento local do navegador para manter você conectado e lembrar o idioma escolhido. Hoje não usamos cookies de análise, publicidade ou rastreamento. Se isso mudar, esta seção será atualizada e um aviso de consentimento será adicionado.",
      ],
    },
    {
      heading: "8. Alterações nesta política",
      body: [
        "Podemos atualizar esta política de tempo em tempo. Mudanças relevantes serão indicadas nesta página.",
      ],
    },
    { heading: "9. Contato", body: [`Dúvidas sobre esta política: ${CONTACT}`] },
  ],
};

const termsEn: LegalDoc = {
  title: "Terms of Service",
  updated: "Last updated: August 13, 2026",
  sections: [
    {
      heading: "1. About Listed",
      body: [
        "Listed is a tool for creating and sharing shopping lists. It is provided by Ana Soares, Germany.",
      ],
    },
    {
      heading: "2. Accounts",
      body: [
        "You must provide accurate information when creating an account and are responsible for keeping your login credentials secure.",
      ],
    },
    {
      heading: "3. What Listed does and does not do",
      body: [
        "Listed lets you save product links from third-party websites and view them in one place. Listed does not sell products, process payments, or have any relationship with the retailers whose links you save. All purchases happen directly on the retailer's own site, subject to their own terms.",
      ],
    },
    {
      heading: "4. Your content",
      body: [
        "You retain ownership of the lists and content you create. By sharing a list via a public link, you agree that anyone with that link can view its contents.",
      ],
    },
    {
      heading: "5. Acceptable use",
      body: [
        "Don't use Listed to save or share unlawful, infringing, or harmful content, or attempt to abuse, scrape, or disrupt the service.",
      ],
    },
    {
      heading: "6. No warranty",
      body: [
        'Listed is provided "as is." We do not guarantee that product data (prices, images, availability) fetched from third-party sites is accurate or current — always verify details on the retailer\'s own site before purchasing.',
      ],
    },
    {
      heading: "7. Limitation of liability",
      body: [
        "To the extent permitted by law, Listed is not liable for losses arising from your use of the service or from third-party sites linked from it.",
      ],
    },
    {
      heading: "8. Changes",
      body: [
        "We may update these terms. Continued use of Listed after changes means you accept the updated terms.",
      ],
    },
    { heading: "9. Governing law", body: ["These terms are governed by German law."] },
    { heading: "10. Contact", body: [CONTACT] },
  ],
};

const termsPt: LegalDoc = {
  title: "Termos de Serviço",
  updated: "Última atualização: 13 de agosto de 2026",
  sections: [
    {
      heading: "1. Sobre o Listed",
      body: [
        "O Listed é uma ferramenta para criar e compartilhar listas de compras. É fornecido por Ana Soares, Alemanha.",
      ],
    },
    {
      heading: "2. Contas",
      body: [
        "Você deve fornecer informações corretas ao criar uma conta e é responsável por manter suas credenciais de acesso em segurança.",
      ],
    },
    {
      heading: "3. O que o Listed faz e não faz",
      body: [
        "O Listed permite salvar links de produtos de sites de terceiros e vê-los em um só lugar. O Listed não vende produtos, não processa pagamentos e não tem nenhuma relação com as lojas cujos links você salva. Todas as compras acontecem diretamente no site da loja, sujeitas aos termos dela.",
      ],
    },
    {
      heading: "4. Seu conteúdo",
      body: [
        "Você mantém a propriedade das listas e do conteúdo que cria. Ao compartilhar uma lista por link público, você concorda que qualquer pessoa com esse link pode ver o conteúdo.",
      ],
    },
    {
      heading: "5. Uso aceitável",
      body: [
        "Não use o Listed para salvar ou compartilhar conteúdo ilegal, que viole direitos ou seja prejudicial, nem tente abusar, raspar ou interromper o serviço.",
      ],
    },
    {
      heading: "6. Sem garantias",
      body: [
        'O Listed é fornecido "como está". Não garantimos que os dados de produtos (preços, imagens, disponibilidade) obtidos de sites de terceiros estejam corretos ou atualizados — sempre confirme os detalhes no site da loja antes de comprar.',
      ],
    },
    {
      heading: "7. Limitação de responsabilidade",
      body: [
        "Na medida permitida pela lei, o Listed não é responsável por perdas decorrentes do uso do serviço ou de sites de terceiros vinculados a ele.",
      ],
    },
    {
      heading: "8. Alterações",
      body: [
        "Podemos atualizar estes termos. Continuar usando o Listed após mudanças significa que você aceita os termos atualizados.",
      ],
    },
    { heading: "9. Lei aplicável", body: ["Estes termos são regidos pela lei alemã."] },
    { heading: "10. Contato", body: [CONTACT] },
  ],
};

export const PRIVACY: Record<Locale, LegalDoc> = { en: privacyEn, "pt-BR": privacyPt };
export const TERMS: Record<Locale, LegalDoc> = { en: termsEn, "pt-BR": termsPt };
