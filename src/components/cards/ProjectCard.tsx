import { ThumbsUp, ThumbsDown, MessageCircle, Calendar, MapPin, Tag, ExternalLink } from "lucide-react";
import { useState } from "react";
import { useVote } from "@/hooks/useSuggestions";
import { toast } from "sonner";
import { CommentsSection } from "@/components/CommentsSection";
import { projectStatusLabel } from "@/lib/options";

/** Mostra só o domínio do link (ex.: www.camara.gov.br), mais legível que a URL inteira */
function linkLabel(url: string) {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

interface ProjectCardProps {
  id: string;
  title: string;
  description: string;
  category: string;
  date: string;
  area?: string;
  votesUp: number;
  votesDown: number;
  comments: number;
  status?: string;
  officialUrl?: string | null;
  allowVotes?: boolean;
  allowComments?: boolean;
}

const categoryLabels: Record<string, string> = {
  infraestrutura: "Infraestrutura",
  saude: "Saúde",
  educacao: "Educação",
  seguranca: "Segurança",
  social: "Social",
  meio_ambiente: "Meio Ambiente",
  cultura: "Cultura",
  transporte: "Transporte",
};

export function ProjectCard({
  id,
  title,
  description,
  category,
  date,
  area,
  votesUp,
  votesDown,
  comments,
  status,
  officialUrl,
  allowVotes = true,
  allowComments = true,
}: ProjectCardProps) {
  const [showComments, setShowComments] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const statusInfo = status ? projectStatusLabel(status) : null;
  const [userVote, setUserVote] = useState<"up" | "down" | null>(null);
  const [localVotesUp, setLocalVotesUp] = useState(votesUp);
  const [localVotesDown, setLocalVotesDown] = useState(votesDown);
  const [isVoting, setIsVoting] = useState(false);
  
  const voteMutation = useVote();

  const handleVote = async (type: "up" | "down") => {
    if (isVoting) return;
    
    setIsVoting(true);
    
    // Optimistic update
    const previousVote = userVote;
    const previousUp = localVotesUp;
    const previousDown = localVotesDown;
    
    if (userVote === type) {
      setUserVote(null);
      if (type === "up") setLocalVotesUp((prev) => prev - 1);
      else setLocalVotesDown((prev) => prev - 1);
    } else {
      if (userVote) {
        if (userVote === "up") setLocalVotesUp((prev) => prev - 1);
        else setLocalVotesDown((prev) => prev - 1);
      }
      setUserVote(type);
      if (type === "up") setLocalVotesUp((prev) => prev + 1);
      else setLocalVotesDown((prev) => prev + 1);
    }

    try {
      const result = await voteMutation.mutateAsync({
        itemType: "project",
        itemId: id,
        vote: type,
      });
      
      // Update with server response
      setLocalVotesUp(result.votes_up);
      setLocalVotesDown(result.votes_down);
      setUserVote(result.user_vote);
    } catch (error) {
      // Revert on error
      setUserVote(previousVote);
      setLocalVotesUp(previousUp);
      setLocalVotesDown(previousDown);
      toast.error(error instanceof Error ? error.message : "Erro ao votar");
    } finally {
      setIsVoting(false);
    }
  };

  const getCategoryColor = (cat: string) => {
    const colors: Record<string, string> = {
      infraestrutura: "bg-blue-100 text-blue-700",
      saude: "bg-green-100 text-green-700",
      educacao: "bg-purple-100 text-purple-700",
      seguranca: "bg-red-100 text-red-700",
      social: "bg-orange-100 text-orange-700",
      meio_ambiente: "bg-emerald-100 text-emerald-700",
      cultura: "bg-pink-100 text-pink-700",
      transporte: "bg-cyan-100 text-cyan-700",
    };
    return colors[cat] || "bg-muted text-muted-foreground";
  };

  const displayCategory = categoryLabels[category] || category;

  return (
    <article className="card-interactive p-6 flex flex-col h-full">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <span className={`badge-status ${getCategoryColor(category)}`}>
          <Tag className="w-3 h-3" />
          {displayCategory}
        </span>
        <span className="text-xs text-muted-foreground flex items-center gap-1">
          <Calendar className="w-3 h-3" />
          {date}
        </span>
        {statusInfo && status !== "rascunho" && (
          <span className={`badge-status ${statusInfo.className}`}>{statusInfo.label}</span>
        )}
        {area && (
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <MapPin className="w-3 h-3" />
            {area}
          </span>
        )}
      </div>

      {/* Content */}
      <h3 className="font-display text-xl font-semibold text-foreground mb-3 line-clamp-2">
        {title}
      </h3>
      <p className={`text-muted-foreground text-sm leading-relaxed whitespace-pre-line ${expanded ? "" : "line-clamp-3"}`}>
        {description}
      </p>
      {description.length > 180 && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="self-start mt-1 text-xs font-medium text-primary hover:underline"
        >
          {expanded ? "Mostrar menos" : "Ler mais"}
        </button>
      )}
      {officialUrl && (
        <p className="mt-3 text-sm text-foreground">
          Ver detalhes do projeto:{" "}
          <a
            href={officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-primary underline underline-offset-2 hover:text-primary/80 break-all"
          >
            {linkLabel(officialUrl)}
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </a>
        </p>
      )}
      <div className="flex-grow mb-6" />

      {/* Actions */}
      <div className="flex items-center justify-between pt-4 border-t border-border">
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleVote("up")}
            disabled={isVoting || !allowVotes}
            title={allowVotes ? undefined : "Votação encerrada"}
            className={`vote-btn-positive ${userVote === "up" ? "vote-btn-active bg-success text-success-foreground" : ""} ${isVoting ? "opacity-50 cursor-not-allowed" : ""}`}
            aria-label="Votar a favor"
          >
            <ThumbsUp className="w-4 h-4" />
            <span className="font-semibold">{localVotesUp}</span>
          </button>
          <button
            onClick={() => handleVote("down")}
            disabled={isVoting || !allowVotes}
            title={allowVotes ? undefined : "Votação encerrada"}
            className={`vote-btn-negative ${userVote === "down" ? "vote-btn-active bg-destructive text-destructive-foreground" : ""} ${isVoting ? "opacity-50 cursor-not-allowed" : ""}`}
            aria-label="Votar contra"
          >
            <ThumbsDown className="w-4 h-4" />
            <span className="font-semibold">{localVotesDown}</span>
          </button>
        </div>
        <button
          onClick={() => setShowComments((v) => !v)}
          aria-expanded={showComments}
          className="flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors"
        >
          <MessageCircle className="w-4 h-4" />
          <span className="text-sm font-medium">{comments}</span>
        </button>
      </div>
      {showComments && (allowComments ? (
        <CommentsSection itemType="project" itemId={id} />
      ) : (
        <p className="mt-4 pt-4 border-t border-border text-sm text-muted-foreground">
          Os comentários deste projeto estão encerrados.
        </p>
      ))}
    </article>
  );
}
