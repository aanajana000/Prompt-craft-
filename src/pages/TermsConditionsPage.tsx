import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ChevronDown, Clock, FileCheck2, Info } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';

interface TermsSection {
  id: string;
  number: number;
  title: string;
  paragraphs: string[];
  bullets?: string[];
}

const EFFECTIVE_DATE = 'December 6, 2026';
const LAST_UPDATED = 'December 6, 2026';

const TERMS_SECTIONS: TermsSection[] = [
  {
    id: 'acceptance-of-terms',
    number: 1,
    title: 'Acceptance of Terms',
    paragraphs: [
      'By accessing, browsing, or using the PromptCraft website, Prompt Studio, template library, or workspace tools (collectively, the "Service"), you agree to be bound by these Terms & Conditions ("Terms"). These Terms apply to all users of PromptCraft, including Guest Mode visitors, registered account holders signing in via Google or GitHub, and authorized administrators.',
      'If you do not agree with any part of these Terms, you must not access or use the Service. Your continued use of PromptCraft after any posted update to these Terms constitutes your acceptance of the updated Terms.',
    ],
  },
  {
    id: 'informational-notice',
    number: 2,
    title: 'Important Notice — Informational Terms Only',
    paragraphs: [
      'These Terms & Conditions are provided to establish clear, honest, and transparent usage guidelines for PromptCraft. They are written for informational clarity regarding how the PromptCraft web application operates and do not constitute formal legal advice.',
      'PromptCraft is operated as an independent web application project and does not represent itself as a law firm or make jurisdiction-specific legal guarantees beyond the transparent practices described in this document and our Privacy Policy.',
    ],
  },
  {
    id: 'eligibility',
    number: 3,
    title: 'Eligibility',
    paragraphs: [
      'You may use PromptCraft only if you are legally permitted to use online services under the laws applicable in your jurisdiction and are at least 13 years of age (or the higher minimum digital consent age required in your country or region, unless you have verifiable parental or guardian consent).',
      'If you access or use PromptCraft on behalf of a team, school, or organization, you represent that you have the authority to use the Service on their behalf and that your use complies with any internal policies applicable to your organization.',
    ],
  },
  {
    id: 'description-of-service',
    number: 4,
    title: 'Description of PromptCraft & Deterministic Engine',
    paragraphs: [
      'PromptCraft is a free, web-based AI Prompt Studio that helps users compose, structure, refine, organize, and export prompts across multiple creative, technical, and research categories—including Image, Video, Coding, Writing, Business, Education, Research, Music, and Game Development.',
      'PromptCraft’s Prompt Generation Engine operates through transparent, deterministic template composition, parameter formatting, and local structural readiness checklists. PromptCraft does not misrepresent template-based composition as autonomous artificial intelligence reasoning, nor does it guarantee specific visual, textual, audio, or code outputs when you paste a composed prompt into an external AI platform.',
      'Features such as prompt improvement, variation comparison, negative prompt builders, and section reordering apply consistent structural heuristics to help you eliminate ambiguity and missing parameters before you copy or export your prompt. You remain in complete editorial control of every word you generate, edit, save, or download.',
    ],
  },
  {
    id: 'account-registration',
    number: 5,
    title: 'Account Registration & Authentication',
    paragraphs: [
      'You do not need an account to explore public templates or generate prompts in Prompt Studio. Creating an account is optional and unlocks cloud-synchronized Saved Prompts, Folders, Favorites, Generation History, and JSON account exports.',
      'PromptCraft authenticates users exclusively through federated OAuth sign-in providers managed by Firebase Authentication (Google Sign-In and GitHub Sign-In). We do not support email-and-password registration and never collect or store user passwords. Each authenticated account is uniquely identified by its Firebase User Identifier (UID).',
    ],
  },
  {
    id: 'google-and-github-login',
    number: 6,
    title: 'Google and GitHub Login',
    paragraphs: [
      'When you choose to sign in with Google or GitHub, you authorize Firebase Authentication to verify your identity with your selected provider and create an authenticated PromptCraft session. Your use of Google or GitHub accounts remains subject to the respective terms of service and privacy policies of Google or GitHub.',
      'PromptCraft supports GitHub users whose email address is kept private on GitHub by using your Firebase UID as the primary ownership key for your workspace. Certain administrative features remain restricted to explicitly authorized accounts with verified emails to maintain strong role-based security.',
    ],
  },
  {
    id: 'guest-mode',
    number: 7,
    title: 'Guest Mode Terms & Local Storage Responsibility',
    paragraphs: [
      'Guest Mode lets you use PromptCraft’s public generators, starter templates, prompt improvement tools, side-by-side variations, and TXT/Markdown/JSON file downloads immediately without signing in.',
      'In Guest Mode, drafts and locally saved prompts are stored exclusively inside your web browser’s Local Storage. You understand and accept that PromptCraft cannot recover local Guest prompts if you clear your browser cache or site data, switch devices, uninstall your browser, or use private/incognito sessions. If you wish to retain prompts permanently across devices, you should export them locally or sign in with Google or GitHub to sync them to Cloud Firestore.',
    ],
  },
  {
    id: 'free-access-model',
    number: 8,
    title: 'Free Access Model',
    paragraphs: [
      'PromptCraft is provided free for everyone. The Service does not impose mandatory paid subscriptions, credit paywalls, or payment gateways to access its core prompt generation, template library, or workspace organization features.',
      'To keep the Service fair, fast, and reliable for all users, reasonable technical safeguards—such as API rate limits, maximum prompt character lengths, and storage quotas enforced by our database rules—apply equally across accounts.',
      'We reserve the right to introduce optional new tools or workspace improvements over time, and if any material change to our access model is ever considered in the future, we will communicate it clearly and transparently in advance without retroactively locking existing users out of exporting their saved data.',
    ],
  },
  {
    id: 'user-responsibilities',
    number: 9,
    title: 'User Responsibilities & Account Security',
    paragraphs: [
      'You are responsible for maintaining the security of the Google or GitHub account and devices you use to access PromptCraft, and for all activity conducted under your authenticated session.',
      'You agree to:',
    ],
    bullets: [
      'Review any prompt you generate or edit before submitting it to an external AI platform or using it in production workflows.',
      'Avoid storing confidential credentials, private keys, financial account details, or regulated sensitive personal data inside prompt fields.',
      'Notify us promptly via the Help page if you suspect unauthorized access to your PromptCraft workspace or discover a security vulnerability.',
    ],
  },
  {
    id: 'acceptable-use',
    number: 10,
    title: 'Acceptable Use Policy & Prohibited Conduct',
    paragraphs: [
      'You agree to use PromptCraft lawfully, ethically, and respectfully. You must not use the Service to create, store, or distribute prompts intended for illegal activity, harassment, malware generation, exploitation, or harm.',
      'In addition, you agree not to:',
    ],
    bullets: [
      'Attempt to bypass Firebase Authentication, Firestore Security Rules, or server-side authorization checks.',
      'Probe, scan, or attempt unauthorized access to the Admin Panel, administrative endpoints, or other users’ private data.',
      'Launch automated scraping scripts, denial-of-service floods, or abusive traffic designed to exhaust API rate limits or degrade Service availability.',
      'Impersonate PromptCraft administrators or misrepresent your affiliation with PromptCraft.',
      'Upload malicious scripts, exploit payloads, or deceptive content intended to compromise other users or infrastructure.',
    ],
  },
  {
    id: 'user-content-ownership',
    number: 11,
    title: 'User-Created Prompts & Content Ownership',
    paragraphs: [
      'You retain full ownership of the original ideas, structured prompt text, custom notes, tags, and folder organizations that you create, edit, save, or export using PromptCraft.',
      'By saving prompts to your Cloud Workspace, you grant PromptCraft only the limited, non-exclusive technical permission necessary to store, display, search, back up, and export your content back to you inside the Service. We do not claim ownership over your prompts and do not publish your private saved prompts publicly.',
      'You are solely responsible for ensuring that any text, descriptions, or references you include in your prompts do not infringe the copyrights, trademarks, trade secrets, or privacy rights of others. If you voluntarily submit a template suggestion through the Help page, you understand that PromptCraft may review and adapt general structural ideas to improve public starter templates without obligation or compensation.',
    ],
  },
  {
    id: 'platform-ip-templates',
    number: 12,
    title: 'Platform Intellectual Property & Curated Templates',
    paragraphs: [
      'The PromptCraft brand name, logo, visual interface design, layout, source code, deterministic composition architecture, and curated starter template library belong to PromptCraft and its contributors.',
      'You are welcome to use, customize, adapt, copy, and export prompts generated from PromptCraft’s starter templates for your own personal, educational, or commercial projects. However, you may not bulk-copy the entire PromptCraft website interface, branding, or template database to redistribute as a competing clone without permission.',
    ],
  },
  {
    id: 'third-party-ai-platforms',
    number: 13,
    title: 'Third-Party AI Platforms & External Services',
    paragraphs: [
      'PromptCraft references third-party AI platforms (such as Midjourney, DALL·E, Runway, Sora, Claude, ChatGPT, Gemini, Suno, and others) solely to help you format and structure prompts suited to those workflows. PromptCraft is not affiliated with, endorsed by, or sponsored by any third-party AI platform unless explicitly stated.',
      'When you use a prompt created in PromptCraft on an external platform, you are solely responsible for complying with that platform’s terms of service, content policies, and licensing rules.',
    ],
  },
  {
    id: 'moderation-suspension',
    number: 14,
    title: 'Administrative Moderation, Suspension & Audit Rights',
    paragraphs: [
      'To protect the integrity and safety of the Service, authorized PromptCraft administrators reserve the right to review user-submitted reports, update or remove public templates, and suspend or restrict accounts that violate these Terms, abuse API rate limits, or attempt unauthorized access.',
      'All privileged administrative actions are logged in our security audit trail. If your account is suspended due to an error, you may submit a review inquiry via the Help page.',
    ],
  },
  {
    id: 'availability-service-changes',
    number: 15,
    title: 'Availability, Maintenance & Service Changes',
    paragraphs: [
      'We strive to keep PromptCraft fast, responsive, and consistently available, but because PromptCraft is a free web service hosted on third-party cloud infrastructure, we cannot guarantee uninterrupted or error-free uptime at all times.',
      'We may add new prompt categories, refine templates, update the user interface, perform scheduled or emergency maintenance, or modify features at any time. We recommend periodically using the built-in JSON Export tool in Settings to keep a personal backup copy of important saved prompts.',
      'While we design PromptCraft to operate reliably across modern desktop, tablet, and mobile browsers, compatibility may vary on outdated browsers, heavily restricted corporate networks, or browsers configured to block required JavaScript execution or OAuth storage.',
    ],
  },
  {
    id: 'disclaimers-of-warranties',
    number: 16,
    title: 'Disclaimers of Warranties',
    paragraphs: [
      'PromptCraft is provided on an "AS IS" and "AS AVAILABLE" basis, without warranties of any kind, whether express, implied, or statutory—including, without limitation, implied warranties of merchantability, fitness for a particular purpose, non-infringement, or uninterrupted availability.',
      'We do not warrant that any prompt generated by PromptCraft will produce a specific result on any external AI model, or that structural readiness scores reflect legal, technical, or creative perfection. You evaluate and use all generated prompts at your own discretion.',
    ],
  },
  {
    id: 'limitation-of-liability',
    number: 17,
    title: 'Limitation of Liability',
    paragraphs: [
      'To the maximum extent permitted by applicable law, PromptCraft and its developers, maintainers, and contributors shall not be liable for any indirect, incidental, special, consequential, or punitive damages—including loss of data, loss of profits, business interruption, or downstream outputs produced by third-party AI systems—arising out of or relating to your use of or inability to use the Service.',
      'Because the Service is offered free of charge, you acknowledge that this allocation of risk is a fundamental basis for making PromptCraft freely accessible.',
    ],
  },
  {
    id: 'indemnification',
    number: 18,
    title: 'Indemnification',
    paragraphs: [
      'To the extent permitted by applicable law, you agree to indemnify and hold harmless PromptCraft and its maintainers from and against any third-party claims, damages, liabilities, or expenses arising out of your unlawful use of the Service, your violation of these Terms, or your infringement of any third party’s intellectual property or privacy rights through content you create or submit.',
    ],
  },
  {
    id: 'termination-data-export',
    number: 19,
    title: 'Termination & Data Export Rights',
    paragraphs: [
      'You may stop using PromptCraft at any time. Signed-in users may export all of their workspace data as a JSON archive and permanently delete their stored cloud data directly from the Settings page.',
      'We reserve the right to suspend or terminate access to the Service if necessary to enforce these Terms, address security threats, or comply with applicable legal obligations. Sections concerning ownership, disclaimers, limitations of liability, and indemnification survive termination.',
    ],
  },
  {
    id: 'changes-governing-contact',
    number: 20,
    title: 'Changes to Terms, Governing Principles & Contact',
    paragraphs: [
      'We may revise these Terms & Conditions periodically as PromptCraft evolves. When changes are made, we will update the "Last Updated" date at the top of this page. Your continued use of PromptCraft following posted updates signifies your agreement to the revised Terms.',
      'These Terms are intended to be interpreted reasonably and in accordance with applicable consumer and internet laws in your jurisdiction where mandatory local rights cannot be waived. If any provision of these Terms is found unenforceable, the remaining provisions will continue in full effect. For questions or feedback regarding these Terms, please reach out through the PromptCraft Help page at /help.',
    ],
  },
];

export function TermsConditionsPage() {
  const [activeId, setActiveId] = useState<string>(TERMS_SECTIONS[0].id);
  const [mobileTocOpen, setMobileTocOpen] = useState(false);

  useEffect(() => {
    const elements = TERMS_SECTIONS.map((s) => document.getElementById(s.id)).filter(
      (el): el is HTMLElement => Boolean(el)
    );
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target?.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: '-96px 0px -65% 0px', threshold: 0.05 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const handleJump = (id: string) => {
    setActiveId(id);
    setMobileTocOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <PublicLayout headerVariant="light">
      {/* Lavender Legal Hero Header Matching Reference */}
      <section className="relative overflow-hidden border-b border-indigo-100/90 bg-gradient-to-br from-[#F4F1FF] via-[#F9F8FF] to-[#EEF2FF]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-1/4 w-96 h-96 rounded-full bg-indigo-400/15 blur-3xl"
        />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="text-center md:text-left max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/90 border border-indigo-200/80 text-xs font-bold text-[#6D28D9] mb-4">
                <FileCheck2 className="w-3.5 h-3.5" />
                <span>PromptCraft Usage Guidelines</span>
              </div>
              <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-[#121633] tracking-tight">
                Terms &amp; Conditions
              </h1>
              <p className="mt-3 text-sm sm:text-base text-[#54607E] leading-relaxed">
                The rules, rights, and transparent terms for using PromptCraft across Guest Mode and authenticated workspaces.
              </p>

              {/* Effective & Last Updated Date Pills */}
              <div className="mt-6 flex flex-wrap items-center justify-center md:justify-start gap-3">
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/95 border border-indigo-100 shadow-xs text-xs font-semibold text-[#121633]">
                  <Calendar className="w-3.5 h-3.5 text-[#6D28D9]" />
                  Effective Date: <span className="text-[#4E5A74] font-medium">{EFFECTIVE_DATE}</span>
                </span>
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/95 border border-indigo-100 shadow-xs text-xs font-semibold text-[#121633]">
                  <Clock className="w-3.5 h-3.5 text-[#4F46E5]" />
                  Last Updated: <span className="text-[#4E5A74] font-medium">{LAST_UPDATED}</span>
                </span>
              </div>
            </div>

            {/* Glowing 3D-Style Document & Check Graphic Matching Reference */}
            <div className="shrink-0 relative flex items-center justify-center" aria-hidden="true">
              <div className="w-32 h-32 sm:w-36 sm:h-36 rounded-full bg-gradient-to-br from-[#8B5CF6]/20 via-[#6366F1]/15 to-[#38BDF8]/20 flex items-center justify-center shadow-[0_20px_50px_rgba(99,102,241,0.22)]">
                <svg viewBox="0 0 96 96" className="w-24 h-24 drop-shadow-[0_12px_22px_rgba(79,70,229,0.34)]">
                  <defs>
                    <linearGradient id="pcDocGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#A78BFA" />
                      <stop offset="55%" stopColor="#7C3AED" />
                      <stop offset="100%" stopColor="#4F46E5" />
                    </linearGradient>
                  </defs>
                  <rect
                    x="18"
                    y="12"
                    width="54"
                    height="68"
                    rx="12"
                    transform="rotate(-6 45 46)"
                    fill="url(#pcDocGrad)"
                    stroke="#DDD6FE"
                    strokeWidth="2.5"
                  />
                  <line x1="30" y1="32" x2="58" y2="29" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeOpacity="0.9" />
                  <line x1="31" y1="44" x2="56" y2="41.5" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeOpacity="0.75" />
                  <line x1="32" y1="56" x2="48" y2="54.2" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeOpacity="0.6" />
                  <circle cx="67" cy="67" r="15" fill="#4F46E5" stroke="#FFFFFF" strokeWidth="3" />
                  <path
                    d="M61 67L65.2 71.2L73.5 63"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content with Sticky Table of Contents */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        {/* Mobile Collapsible TOC */}
        <div className="lg:hidden mb-6">
          <button
            type="button"
            onClick={() => setMobileTocOpen((v) => !v)}
            className="w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-white border border-indigo-200 text-sm font-bold text-[#121633] shadow-xs cursor-pointer"
          >
            <span>Table of Contents ({TERMS_SECTIONS.length} Sections)</span>
            <ChevronDown
              className={`w-4 h-4 text-[#6D28D9] transition-transform ${
                mobileTocOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
          {mobileTocOpen && (
            <nav
              aria-label="Mobile table of contents"
              className="mt-2 p-3 rounded-2xl bg-white border border-indigo-100 shadow-lg max-h-72 overflow-y-auto space-y-1"
            >
              {TERMS_SECTIONS.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => handleJump(sec.id)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    activeId === sec.id
                      ? 'bg-[#7C3AED] text-white font-semibold'
                      : 'text-[#4E5A74] hover:bg-[#F3EEFF] hover:text-[#5B21B6]'
                  }`}
                >
                  {sec.number}. {sec.title}
                </button>
              ))}
            </nav>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Desktop Sticky Table of Contents */}
          <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 sticky top-24">
            <div className="bg-white/95 rounded-3xl border border-indigo-100/90 shadow-xs p-4">
              <h2 className="font-display text-sm font-extrabold text-[#121633] px-2.5 pb-3 mb-2 border-b border-indigo-100">
                Table of Contents
              </h2>
              <nav
                aria-label="Terms and conditions sections"
                className="max-h-[calc(100vh-12rem)] overflow-y-auto space-y-0.5 pr-1"
              >
                {TERMS_SECTIONS.map((sec) => {
                  const active = activeId === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => handleJump(sec.id)}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs leading-snug transition-all cursor-pointer ${
                        active
                          ? 'bg-gradient-to-r from-[#7C3AED] to-[#6366F1] text-white font-semibold shadow-xs'
                          : 'text-[#4E5A74] hover:bg-[#F5F2FF] hover:text-[#5B21B6] font-medium'
                      }`}
                    >
                      {sec.number}. {sec.title}
                    </button>
                  );
                })}
              </nav>
            </div>
          </aside>

          {/* Structured Terms Document Content */}
          <article className="lg:col-span-8 xl:col-span-9 bg-white rounded-3xl border border-indigo-100/90 shadow-xs p-6 sm:p-10 space-y-9">
            {/* Clear Informational Notice Callout */}
            <div className="rounded-2xl bg-[#F6F3FF] border border-indigo-200/80 p-4 flex items-start gap-3 text-xs sm:text-sm text-[#4C1D95]">
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#6D28D9]" />
              <p>
                <strong>Transparency Notice:</strong> These Terms &amp; Conditions describe the honest usage rules of PromptCraft and are provided for informational clarity only; they do not constitute formal legal advice.
              </p>
            </div>

            {TERMS_SECTIONS.map((sec) => (
              <section key={sec.id} id={sec.id} className="scroll-mt-24">
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#121633] mb-3.5">
                  {sec.number}. {sec.title}
                </h2>
                <div className="space-y-3.5 text-sm sm:text-[15px] text-[#3F4A66] leading-relaxed">
                  {sec.paragraphs.map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}
                  {sec.bullets && (
                    <ul className="list-disc pl-5 space-y-2 pt-1">
                      {sec.bullets.map((b, idx) => (
                        <li key={idx}>{b}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>
            ))}

            {/* Bottom Related Links */}
            <div className="pt-8 border-t border-indigo-100 flex flex-wrap items-center justify-between gap-4 text-xs">
              <p className="text-[#6C7893]">
                Related documentation:{' '}
                <Link to="/privacy" className="font-semibold text-[#6D28D9] hover:underline">
                  Privacy Policy
                </Link>{' '}
                ·{' '}
                <Link to="/help" className="font-semibold text-[#6D28D9] hover:underline">
                  Help &amp; Support
                </Link>
              </p>
              <Link
                to="/studio"
                className="px-4 py-2 rounded-xl bg-[#F3EEFF] hover:bg-[#6D28D9] text-[#5B21B6] hover:text-white font-semibold transition-colors"
              >
                Return to Prompt Studio
              </Link>
            </div>
          </article>
        </div>
      </div>
    </PublicLayout>
  );
}
