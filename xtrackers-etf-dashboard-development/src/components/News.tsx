// Abschnitt 12: Ausgewählte, verifizierte Nachrichten mit Quellenlinks.

import { motion } from 'framer-motion';
import { ArrowUpRight, Newspaper } from 'lucide-react';
import { useDashboard } from '../store';
import { formatDate } from '../lib/format';
import { SectionHeader } from './ui';

export default function News() {
  const { snapshot } = useDashboard();
  return (
    <section id="news" className="section-anchor scroll-mt-24">
      <SectionHeader
        index="12"
        kicker="Nachrichten"
        title="Meldungen rund um Fonds und Index"
        description="Eine kleine, kuratierte Auswahl belegbarer Meldungen aus offiziellen Quellen und Datenanbietern. Es handelt sich nicht um eine laufende Nachrichtenredaktion."
      />
      <div className="grid gap-4 md:grid-cols-2">
        {snapshot.news.map((n, i) => (
          <motion.a
            key={n.id}
            href={n.url ?? '#news'}
            target={n.url ? '_blank' : undefined}
            rel={n.url ? 'noopener noreferrer' : undefined}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.5, delay: Math.min(i * 0.06, 0.3) }}
            className="card card-hover group flex flex-col p-5"
          >
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="chip" style={{ background: 'var(--accent-soft)', color: 'var(--accent)', borderColor: 'transparent' }}>
                <Newspaper size={12} strokeWidth={1.9} />
                {n.tag ?? 'Meldung'}
              </span>
              <time className="tnum text-[11.5px] font-bold text-[var(--text-faint)]" dateTime={n.date}>
                {formatDate(n.date)}
              </time>
            </div>
            <h3 className="font-display text-[1.05rem] font-bold leading-snug transition-colors group-hover:text-[var(--accent)] sm:text-lg">{n.title}</h3>
            <p className="mt-2 flex-1 text-[13px] leading-relaxed text-[var(--text-soft)]">{n.summary}</p>
            <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-[11.5px]">
              <span className="font-semibold text-[var(--text-faint)]">{n.source}</span>
              {n.url && (
                <span className="inline-flex items-center gap-1 font-bold text-[var(--accent)]">
                  Zur Quelle
                  <ArrowUpRight size={13} strokeWidth={2} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              )}
            </div>
          </motion.a>
        ))}
      </div>
    </section>
  );
}
