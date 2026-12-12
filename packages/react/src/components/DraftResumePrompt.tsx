import { Card, CardContent } from "./ui/card";
import { Button } from "./ui/button";
import { cn } from "../utils/cn";
import { useMessages } from "../messages/MessagesContext";

export type DraftResumePromptProps = {
  lastSavedAt?: string;
  onResume: () => void;
  onDiscard: () => void;
  className?: string;
};

export function DraftResumePrompt({
  lastSavedAt,
  onResume,
  onDiscard,
  className,
}: DraftResumePromptProps) {
  const t = useMessages();

  const formattedDate = lastSavedAt
    ? new Date(lastSavedAt).toLocaleString()
    : undefined;

  return (
    <Card className={cn("text-center", className)}>
      <CardContent className="flex flex-col items-center gap-4 pt-6" role="dialog" aria-label={t("draft.title")}>
        <p className="text-base">
          {formattedDate ? t("draft.foundAt", { date: formattedDate }) : t("draft.found")}
        </p>
        <div className="flex justify-center gap-3">
          <Button onClick={onResume}>
            {t("draft.resume")}
          </Button>
          <Button variant="outline" onClick={onDiscard}>
            {t("draft.startOver")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
