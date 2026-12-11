const REPO_URL = "https://github.com/eminesf/proxys-lorcana";
export const AUTHOR_URL = "https://www.linkedin.com/in/emilianodasilveira/";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="font-heading text-2xl font-bold tracking-wide">{title}</h2>
      {children}
    </section>
  );
}

export function AboutPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 space-y-8 px-4 py-8 leading-relaxed sm:py-12">
      <h1 className="font-heading text-4xl font-bold tracking-wide text-primary sm:text-5xl">Sobre nós</h1>

      <Section title="Por que este site existe">
        <p>
          O <strong>Proxy Lorcana POA</strong> é um projeto <strong>sem fins lucrativos</strong>, feito por jogadores,
          para <strong>fomentar a comunidade de Disney Lorcana</strong>. A ideia é simples: quanto mais gente jogando,
          melhor para todo mundo.
        </p>
        <p>
          Com proxies, quem está começando pode testar e montar seus decks sem precisar comprar tudo de uma vez, e
          quem já joga pode experimentar novas listas.
        </p>
      </Section>

      <Section title="Lorcana em português">
        <p>
          Disney Lorcana não tem versão oficial em português, e isso afasta muita gente do jogo. Por isso o site também{" "}
          <strong>traduz o texto das habilidades para PT-BR</strong>, colocado por cima da carta original. Arte, custo,
          atributos e o texto de história continuam iguais.
        </p>
        <p>
          As palavras-chave (<strong>Evasive</strong>, <strong>Bodyguard</strong>, <strong>Shift</strong>…) ficam em
          inglês de propósito: elas fazem parte da dinâmica do jogo e são como todo mundo fala nas mesas. Só a
          explicação entre parênteses é traduzida.
        </p>
        <p>
          Encontrou um erro na tradução? Abra a carta, clique em <em>Sugerir correção</em> e mande o JSON para a
          organização ou abra uma contribuição no{" "}
          <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-4">
            repositório do projeto
          </a>
          .
        </p>
      </Section>

      <Section title="Sem custo, sem lucro">
        <p>
          O site fica hospedado no plano gratuito da Vercel e não tem nem domínio próprio. Ninguém ganha nada com ele:
          não há anúncios, venda nem cobrança de nenhum tipo.
        </p>
        <p>
          <strong>Proxies não são para venda.</strong> Use para jogar com a comunidade, respeitando as regras da sua
          liga ou loja. Se você curte o jogo, apoie a sua loja comprando as cartas originais.
        </p>
      </Section>

      <Section title="Quem fez">
        <p>
          O site foi criado por um jogador de Lorcana que também é programador, para ajudar a comunidade a crescer.
          Sugestões e correções são bem-vindas:{" "}
          <a href={AUTHOR_URL} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-4">
            fale comigo no LinkedIn
          </a>
          .
        </p>
      </Section>

      <Section title="Créditos e avisos">
        <ul className="list-disc space-y-2 pl-5 marker:text-primary">
          <li>
            Disney Lorcana é marca da Disney e da Ravensburger. Este é um projeto de fãs,{" "}
            <strong>sem nenhuma ligação, patrocínio ou aprovação</strong> da Disney ou da Ravensburger.
          </li>
          <li>As artes pertencem aos seus ilustradores, e o crédito continua visível em cada carta impressa.</li>
          <li>
            Os dados e as imagens das cartas vêm da{" "}
            <a href="https://lorcast.com" target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-4">
              Lorcast
            </a>
            , uma base aberta mantida pela comunidade.
          </li>
          <li>As traduções não são oficiais. Em caso de dúvida numa partida, vale o texto original em inglês.</li>
        </ul>
      </Section>
    </main>
  );
}
