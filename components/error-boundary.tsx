"use client";

import { Component, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  /** Shown instead of the pane when it crashes */
  fallback: (reset: () => void) => ReactNode;
  /** Changing this value clears a previous error (e.g. the active tab) */
  resetKey?: string;
}

interface State {
  hasError: boolean;
}

/** Keeps one broken pane (clipboard / todo) from taking down the whole app. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error("Pane crashed:", error);
  }

  componentDidUpdate(prev: Props) {
    if (this.state.hasError && prev.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  reset = () => this.setState({ hasError: false });

  render() {
    return this.state.hasError ? this.props.fallback(this.reset) : this.props.children;
  }
}
