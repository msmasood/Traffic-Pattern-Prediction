"use client";

import React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  isQuotaError: boolean;
}

export default class WorkspaceErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      message: "",
      isQuotaError: false,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readableMessage = error.message || "An unexpected workspace error occurred.";
    try {
      const parsed = JSON.parse(error.message) as {
        error?: string;
        operationType?: string;
        path?: string;
      };
      if (parsed && parsed.error) {
        readableMessage = `${parsed.error} (${parsed.operationType ?? "operation"} on ${parsed.path ?? "Firestore"})`;
      }
    } catch {
      // Plain error message
    }

    const isQuotaError = readableMessage.toLowerCase().includes("quota exceeded");
    return {
      hasError: true,
      message: readableMessage,
      isQuotaError,
    };
  }

  componentDidCatch(error: Error): void {
    console.error("FlowTact Workspace ErrorBoundary:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-slate-100">
          <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-8">
            <div className="flex items-center gap-3 text-amber-400">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <h2 className="font-display text-lg font-bold text-white">
                {this.state.isQuotaError
                  ? "Firestore Daily Quota Reached"
                  : "Workspace Connection Interrupted"}
              </h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              {this.state.isQuotaError
                ? "Your Firestore Enterprise free-tier daily quota has been reached. Quota resets at midnight Pacific Time."
                : this.state.message}
            </p>
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  this.setState({ hasError: false, message: "", isQuotaError: false })
                }
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                <RotateCcw className="h-4 w-4" />
                Retry Workspace
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
