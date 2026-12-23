"use client";

import Link from "next/link";
import { env } from "@/core/config/env";
import {
  AUTH_SAMPLES,
  CodeBlock,
  CodeTabs,
  privatePublishSample,
  privateSubscribeSample,
} from "@/features/docs";

/** The private channel steps with this project's app key filled in. */
export function PrivateChannelGuide({ appKey }: { appKey: string }) {
  const fill = (code: string) => code.replaceAll("pk_your_app_key", appKey);

  return (
    <details className="rounded-xl border border-border bg-card p-5">
      <summary className="cursor-pointer text-sm font-semibold tracking-tight">
        Use private channels in your app
      </summary>

      <ol className="mt-4 space-y-5 text-xs">
        <li className="space-y-2">
          <p>
            <strong>1. Add one endpoint to your backend.</strong> Put{" "}
            <span className="font-mono">REALTIME_APP_SECRET</span> in its{" "}
            <span className="font-mono">.env</span> file, using the secret you
            saved when you created this project.
          </p>
          <CodeTabs label="Backend framework" samples={AUTH_SAMPLES} />
        </li>
        <li className="space-y-2">
          <p>
            <strong>2. Subscribe in your frontend.</strong> Your app key is
            already filled in.
          </p>
          <CodeBlock code={fill(privateSubscribeSample(env))} />
        </li>
        <li className="space-y-2">
          <p>
            <strong>3. Send an event.</strong> Replace{" "}
            <span className="font-mono">sk_your_app_secret</span> with your
            secret, or use Send Test Event on this page.
          </p>
          <CodeBlock code={fill(privatePublishSample(env))} />
        </li>
      </ol>

      <p className="mt-4 text-xs text-muted-foreground">
        <Link
          href="/docs#private-channels"
          className="font-medium underline underline-offset-4 hover:text-foreground"
        >
          Full explanation and error fixes
        </Link>
      </p>
    </details>
  );
}
