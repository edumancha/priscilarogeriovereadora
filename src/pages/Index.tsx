import { Link } from "react-router-dom";
import { MessageSquarePlus, Vote, ArrowRight } from "lucide-react";
import { HomeBanners } from "@/components/HomeBanners";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ProjectCard } from "@/components/cards/ProjectCard";
import { SuggestionCard } from "@/components/cards/SuggestionCard";
import { useProjects } from "@/hooks/useProjects";
import { useSuggestions } from "@/hooks/useSuggestions";
import { format, formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import pauloLopes from "@/assets/paulo-lopes-entrada.jpg";
import pauloLopesSm from "@/assets/paulo-lopes-entrada-sm.jpg";

export default function Index() {
  const { data: projects = [] } = useProjects();
  const { data: suggestions = [] } = useSuggestions();

  const featuredProjects = [...projects]
    .sort((a, b) => (b.votes_up - b.votes_down) - (a.votes_up - a.votes_down))
    .slice(0, 3);

  const popularSuggestions = [...suggestions]
    .sort((a, b) => (b.votes_up - b.votes_down) - (a.votes_up - a.votes_down))
    .slice(0, 2);

  const formatProjectDate = (dateString: string) => {
    try {
      return format(new Date(dateString), "dd MMM yyyy", { locale: ptBR });
    } catch {
      return dateString;
    }
  };

  const formatSuggestionDate = (dateString: string) => {
    try {
      return formatDistanceToNow(new Date(dateString), { addSuffix: true, locale: ptBR });
    } catch {
      return dateString;
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-grow">
        <HomeBanners />

        <section className="relative overflow-hidden bg-primary text-primary-foreground">
          {/* Fundo: entrada de Paulo Lopes */}
          <img
            src={pauloLopes}
            srcSet={`${pauloLopesSm} 1024w, ${pauloLopes} 1920w`}
            sizes="100vw"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          {/* Máscara escura: no celular cobre tudo (o texto ocupa a largura toda);
              a partir do desktop escurece só da esquerda até o meio e deixa a direita com a cor original */}
          <div className="absolute inset-0 bg-[hsl(220_60%_12%/0.72)] lg:hidden" aria-hidden="true" />
          <div
            className="absolute inset-0 hidden lg:block"
            aria-hidden="true"
            style={{
              background:
                "linear-gradient(to right, hsl(220 60% 12% / 0.88) 0%, hsl(220 60% 12% / 0.8) 35%, hsl(220 60% 12% / 0.5) 50%, hsl(220 60% 12% / 0) 64%)",
            }}
          />

          <div className="section-container relative">
            <div className="grid items-center gap-12 py-20 md:py-28 lg:min-h-[560px] lg:grid-cols-2">
              <div className="text-center lg:text-left">
                <span className="inline-flex items-center gap-2 rounded-full bg-secondary/20 px-4 py-2 text-sm font-medium backdrop-blur-sm animate-fade-in mb-6">
                  <span className="h-2 w-2 rounded-full bg-secondary animate-pulse"></span>
                  Priscila Rogério • Mandato Participativo
                </span>

                <h1 className="font-display text-4xl font-bold mb-6 animate-slide-up drop-shadow-lg md:text-5xl lg:text-6xl">
                  O povo decide <span className="text-secondary">junto</span>
                </h1>

                <p className="mx-auto mb-8 max-w-xl text-lg leading-relaxed text-primary-foreground/90 animate-slide-up animation-delay-100 md:text-xl lg:mx-0">
                  Participe ativamente das decisões do mandato. Sugira projetos, vote em propostas
                  e ajude a construir uma cidade melhor para todos.
                </p>

                <div className="flex flex-col justify-center gap-4 animate-slide-up animation-delay-200 sm:flex-row lg:justify-start">
                  <Link to="/forum" className="btn-hero-primary">
                    <MessageSquarePlus className="w-5 h-5" />
                    Envie sua Sugestão
                  </Link>
                  <Link to="/projetos" className="btn-hero-secondary">
                    <Vote className="w-5 h-5" />
                    Veja Projetos em Votação
                  </Link>
                </div>
              </div>

            </div>
          </div>
        </section>

        <section className="section-padding bg-background">
          <div className="section-container">
            <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <span className="text-primary font-medium text-sm uppercase tracking-wider">Projetos do Mandato</span>
                <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mt-2">
                  Projetos em Destaque
                </h2>
                <p className="text-muted-foreground mt-2 max-w-xl">
                  Acompanhe e vote nos projetos que estão em andamento no mandato
                </p>
              </div>
              <Link
                to="/projetos"
                className="inline-flex items-center gap-2 text-primary font-medium hover:gap-3 transition-all"
              >
                Ver todos os projetos
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {featuredProjects.length > 0 ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {featuredProjects.map((project) => (
                  <ProjectCard
                    key={project.id}
                    id={project.id}
                    title={project.title}
                    description={project.description}
                    category={project.category}
                    date={formatProjectDate(project.created_at)}
                    area={project.area}
                    votesUp={project.votes_up}
                    votesDown={project.votes_down}
                    comments={project.comments_count}
                    status={project.status}
                    officialUrl={project.official_url}
                    allowVotes={project.allow_votes}
                    allowComments={project.allow_comments}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-12 bg-muted/50 rounded-2xl">
                <p className="text-muted-foreground">
                  Nenhum projeto publicado ainda. Acompanhe esta seção em breve!
                </p>
              </div>
            )}
          </div>
        </section>

        <section className="section-padding bg-muted/50">
          <div className="section-container">
            <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <span className="text-secondary-dark font-medium text-sm uppercase tracking-wider">Voz do Povo</span>
                <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mt-2">
                  Sugestões da Comunidade
                </h2>
                <p className="text-muted-foreground mt-2 max-w-xl">
                  Ideias enviadas pelos cidadãos para melhorar nossa cidade
                </p>
              </div>
              <Link
                to="/forum"
                className="inline-flex items-center gap-2 text-primary font-medium hover:gap-3 transition-all"
              >
                Ver todas as sugestões
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {popularSuggestions.length > 0 ? (
              <div className="grid md:grid-cols-2 gap-6">
                {popularSuggestions.map((suggestion) => (
                  <SuggestionCard
                    key={suggestion.id}
                    id={suggestion.id}
                    title={suggestion.title}
                    description={suggestion.description}
                    category={suggestion.category}
                    neighborhood={suggestion.neighborhood}
                    author={suggestion.author_name || ""}
                    isAnonymous={suggestion.is_anonymous}
                    createdAt={formatSuggestionDate(suggestion.created_at)}
                    votesUp={suggestion.votes_up}
                    votesDown={suggestion.votes_down}
                    comments={suggestion.comments_count}
                  />
                ))}
              </div>
            ) : null}

            <div className="mt-12 text-center">
              <div className="inline-flex flex-col items-center rounded-2xl bg-card p-8 shadow-lg">
                <h3 className="font-display text-2xl font-semibold text-foreground mb-2">
                  Tem uma ideia para a cidade?
                </h3>
                <p className="text-muted-foreground mb-6">
                  Envie sua sugestão e ajude a construir uma cidade melhor
                </p>
                <Link to="/forum" className="btn-hero-primary">
                  <MessageSquarePlus className="w-5 h-5" />
                  Enviar Sugestão
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="section-padding bg-background">
          <div className="section-container">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div>
                <span className="text-primary font-medium text-sm uppercase tracking-wider">Conheça</span>
                <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mt-2 mb-6">
                  Quem é Priscila Rogério
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Mãe, esposa, cristã e comprometida com a nossa cidade. Acredito que a política
                  deve ser feita com transparência, ética e proximidade com o povo.
                </p>
                <p className="text-muted-foreground leading-relaxed mb-6">
                  Meu mandato é participativo porque acredito que as melhores decisões são tomadas
                  junto com quem vive os problemas e desafios do dia a dia.
                </p>
                <Link
                  to="/quem-sou"
                  className="inline-flex items-center gap-2 text-primary font-medium hover:gap-3 transition-all"
                >
                  Conhecer minha história
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="relative">
                <div className="absolute -inset-4 bg-primary/10 rounded-3xl blur-xl"></div>
                <div className="relative bg-card rounded-2xl p-8 shadow-xl">
                  <h3 className="font-display text-xl font-semibold text-foreground mb-6">
                    Meus Compromissos
                  </h3>
                  <ul className="space-y-4">
                    <li className="flex items-start gap-3">
                      <span className="w-6 h-6 bg-success/20 text-success rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">✓</span>
                      <span className="text-foreground">Contra aumento de impostos</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-6 h-6 bg-success/20 text-success rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">✓</span>
                      <span className="text-foreground">Contra aumento de salário de políticos</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-6 h-6 bg-success/20 text-success rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">✓</span>
                      <span className="text-foreground">A favor de pautas sociais</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-6 h-6 bg-success/20 text-success rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">✓</span>
                      <span className="text-foreground">Valorização da família e do trabalho</span>
                    </li>
                  </ul>
                  <Link
                    to="/compromissos"
                    className="inline-flex items-center gap-2 text-primary font-medium mt-6 hover:gap-3 transition-all"
                  >
                    Ver todos os compromissos
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
