import type { MetaFunction } from '@remix-run/node';
import { Link } from '@remix-run/react';
import type { ReactNode } from 'react';

export const meta: MetaFunction = () => ({
  title: 'Privacy Policy - Chessguessr',
});

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section>
    <h2 className="text-lg font-semibold mb-2">{title}</h2>
    <div className="space-y-2 leading-relaxed">{children}</div>
  </section>
);

export default function Privacy() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-2">Privacy Policy</h1>
      <p className="mb-6 text-sm opacity-70">Last updated December 27, 2026</p>

      <div className="space-y-6">
        <Section title="Playing without an account">
          <p>
            You can play Chessguessr without an account. Your game in progress,
            your statistics, your results and your theme are stored in your
            browser's local storage on your device. We can't see them.
          </p>
          <p>
            When you finish today's puzzle, we record that it was solved or
            failed and in how many tries, without anything that identifies you.
            These counts make up the "% solved" figures shown after each puzzle.
          </p>
        </Section>

        <Section title="Accounts">
          <p>
            Accounts are optional. You can sign in with Lichess or Google. We
            then store:
          </p>
          <ul className="list-disc pl-6 space-y-1">
            <li>
              your Lichess user ID and username, or your Google account ID and
              first name,
            </li>
            <li>
              your statistics and the result of each puzzle you finish (solved
              or failed, the number of tries, and the colour of each tile), and
            </li>
            <li>when the account was created.</li>
          </ul>
          <p>
            We don't ask Google or Lichess for your email address, and we don't
            keep access to your Lichess or Google account after you sign in.
            If you choose to bring the progress from your device into your
            account, we copy the statistics and results stored in your browser.
          </p>
          <p>
            We use this data only to show you your own statistics and history
            on any device. The legal basis is that it's needed to provide the
            account you asked for.
          </p>
        </Section>

        <Section title="Your rights">
          <p>
            On your{' '}
            <Link to="/profile" className="link">
              profile
            </Link>{' '}
            you can download all the data stored about
            you, or delete your account. Deleting it removes your account data
            at once; results stored in your browser stay there until you clear
            them. You can also contact us to access, correct or delete your
            data, and you can complain to your data protection authority (in
            Norway, Datatilsynet).
          </p>
        </Section>

        <Section title="Cookies">
          <p>
            If you sign in, we set a cookie that keeps you signed in, and a
            short-lived cookie during sign-in to protect it. Both are strictly
            necessary. Chessguessr sets no advertising or tracking cookies.
          </p>
        </Section>

        <Section title="Service providers">
          <ul className="list-disc pl-6 space-y-1">
            <li>
              Vercel hosts the site and processes requests to it.
            </li>
            <li>
              Google Cloud Firestore stores accounts and the anonymous puzzle
              counts, in the EU.
            </li>
            <li>
              Plausible Analytics counts page views and game events without
              cookies or personal data.
            </li>
            <li>
              The Buy Me a Coffee button is loaded from Buy Me a Coffee's
              servers.
            </li>
            <li>
              The Alldle badge at the bottom of each page is loaded from
              Alldle's servers.
            </li>
          </ul>
        </Section>

        <Section title="Contact">
          <p>
            If you have questions about this Privacy Policy, contact us at{' '}
            <a href="mailto:mail@chessguessr.com" className="link">
              mail@chessguessr.com
            </a>
            .
          </p>
        </Section>
      </div>
    </div>
  );
}
