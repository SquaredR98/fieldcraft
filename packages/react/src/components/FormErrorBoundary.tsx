import { Component } from "react";
import { useMessages } from "../messages/MessagesContext";

type Props = {
  children: React.ReactNode;
};

type State = {
  hasError: boolean;
  error: Error | null;
};

export class FormErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("[FieldCraft] A field component crashed:", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <ErrorFallback />
      );
    }

    return this.props.children;
  }
}

function ErrorFallback() {
  const t = useMessages();
  return (
    <div role="alert" className="rounded-lg border border-destructive/50 bg-destructive/5 p-4 text-sm">
      <p className="font-medium text-destructive">{t("status.renderError")}</p>
      <p className="mt-1 text-muted-foreground">{t("status.renderErrorHelp")}</p>
    </div>
  );
}
