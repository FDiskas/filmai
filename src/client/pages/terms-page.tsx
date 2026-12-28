import type { ReactNode } from "react";
import { ExternalLinkIcon } from "lucide-react";
import { PageHeading } from "@/components/page-states";
import { Button } from "@/components/ui/button";
import { APP_NAME } from "@/lib/app-name";

const OPERATOR_NAME = "Vytenis Kučiauskas";
const CONTACT_URL = "https://github.com/fdiskas";
/** Change it together with the text of the terms. */
const LAST_UPDATED = { iso: "2026-12-28", label: "28 December 2026" };

const TermsSection = ({
  title,
  children,
}: {
  readonly title: string;
  readonly children: ReactNode;
}) => (
  <section className="space-y-2">
    <h2 className="text-lg font-semibold">{title}</h2>
    {children}
  </section>
);

const TermsList = ({ children }: { readonly children: ReactNode }) => (
  <ul className="list-disc space-y-1 pl-5 marker:text-muted-foreground">{children}</ul>
);

export const TermsPage = () => (
  <article className="max-w-prose space-y-6 leading-relaxed">
    <PageHeading title="Terms and conditions">
      Last updated: <time dateTime={LAST_UPDATED.iso}>{LAST_UPDATED.label}</time>
    </PageHeading>

    <TermsSection title="About these terms">
      <p>
        {OPERATOR_NAME} (“we”) runs {APP_NAME}. These terms apply when you use the website
        or the installed app. If you do not agree with them, please do not use{" "}
        {APP_NAME}.
      </p>
    </TermsSection>

    <TermsSection title="What you can use it for">
      <p>
        {APP_NAME} helps you find films and shows where you can watch them. It is free and
        only for personal, non-commercial use. It does not stream, sell, or rent films.
      </p>
      <p>You must not:</p>
      <TermsList>
        <li>break the law or harm other people with it</li>
        <li>copy its film data in bulk, or sell that data</li>
        <li>overload it, attack it, or try to get access to the data of other people</li>
      </TermsList>
    </TermsSection>

    <TermsSection title="Your profile and recovery">
      <p>
        You need no account. Your profile and your marks are stored in your browser. The
        sync server keeps an encrypted copy, which we cannot read.
      </p>
      <p>
        Keep your recovery phrase or recovery file in a safe place. Anyone who has one of
        them can open your profile. If you lose them and your browser data is deleted, we
        cannot restore your profile.
      </p>
      <p>
        When you show a QR code for another device, our server receives your recovery
        data. It keeps the data only in memory and deletes it after the first use, or after
        2 minutes. Anyone who scans the code before that can open your profile.
      </p>
    </TermsSection>

    <TermsSection title="Family">
      <p>
        All members of a family can see your name in the family and the marks that you
        share there. Invite only people you trust.
      </p>
      <p>
        When you create an invite, our server receives the key to the family data. It keeps
        the key only in memory and deletes it when the person joins, or after 24 hours.
        Anyone who opens the link before that can read the family data.
      </p>
      <p>
        The rights “Can view” and “Can edit” are rules of the app, not a technical lock. A
        person you remove can keep the key to the shared family data.
      </p>
    </TermsSection>

    <TermsSection title="Data that leaves your device">
      <p>
        Our server receives the films you open, the text you search for, and your country,
        so that it can answer. As with every website, your IP address is visible to the
        servers you connect to.
      </p>
      <p>
        Trailers are played by YouTube. When a trailer loads, YouTube receives data from
        your browser, and the terms of YouTube apply.
      </p>
    </TermsSection>

    <TermsSection title="Film information and links">
      <p>
        Film details, ratings, prices, and links come from the sources named at the bottom
        of the page. They can be wrong, incomplete, or out of date. Check the price and
        the availability in the streaming service before you pay.
      </p>
      <p>
        We do not control the services we link to. Their own terms apply when you use
        them. Film data, images, and trademarks belong to their owners.
      </p>
    </TermsSection>

    <TermsSection title="Availability and liability">
      <p>
        We provide {APP_NAME} as it is. We do not promise that it always works or has no
        errors. We can change it or stop it at any time.
      </p>
      <p>
        As far as the law allows, we are not liable for loss that results from the use of{" "}
        {APP_NAME}, for example lost marks or a wrong price. Nothing in these terms limits
        liability that the law does not allow us to limit.
      </p>
    </TermsSection>

    <TermsSection title="Changes to these terms">
      <p>
        We can update these terms. The date at the top shows the latest change. The new
        terms apply from the day we publish them here.
      </p>
    </TermsSection>

    <TermsSection title="Law">
      <p>
        The law of the Republic of Lithuania applies. If you are a consumer, you also keep
        the rights that the law of your own country gives you.
      </p>
    </TermsSection>

    <TermsSection title="Contact">
      <p>Do you have a question about these terms? Contact {OPERATOR_NAME} on GitHub.</p>
      <Button asChild variant="secondary">
        <a href={CONTACT_URL} target="_blank" rel="noreferrer">
          Open GitHub profile
          <ExternalLinkIcon aria-hidden />
        </a>
      </Button>
    </TermsSection>
  </article>
);
