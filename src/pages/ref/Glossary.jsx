// /glossary and /methodology — public definitions, from docs/STATISTICS.md (Server2K).
import { Link } from 'react-router-dom';
import { Breadcrumbs, PageMeta, SectionTitle, WRAP } from '../../components/ref/ui';

const TERMS = [
  ['ALB / MIX / EP / SGL', 'Studio albums, mixtapes, EPs and singles', 'Distinct original releases of that type on which the artist is a lead (primary) artist. Deluxe and other editions never count separately.'],
  ['Featured releases', 'Releases as featured artist', 'Distinct original releases on which the artist is credited as featured.'],
  ['H100', 'Billboard Hot 100 entries', 'Songs the artist performs on (lead or featured) that entered the Billboard Hot 100. One entry per song, however long its run.'],
  ['T10 / #1', 'Top-10 and number-one hits', 'Hot 100 entries whose peak position is 10 or better / exactly 1.'],
  ['WKS', 'Weeks on chart', 'Total weeks a work spent on the chart. Artist totals add up the weeks of every run.'],
  ['WKS #1', 'Weeks at number one', 'Weeks a work spent at No. 1.'],
  ['DEB / PK', 'Debut and peak position', 'The position in the first chart week, and the best position reached.'],
  ['B200', 'Billboard 200 entries', 'Releases the artist performs on that entered the Billboard 200 albums chart. Deluxe editions chart with their original release.'],
  ['RIAA', 'RIAA-certified works', 'Songs and releases certified by the Recording Industry Association of America, counted once each at their current highest level.'],
  ['Gold / Platinum / Diamond', 'Certification levels', 'Gold (500,000 units), Platinum (1,000,000), Multi-Platinum (2–9× Platinum) and Diamond (10,000,000 or more). An upgraded work counts once, at its latest level.'],
  ['UNITS', 'Certified units', 'Sum of the units at each work’s current certification level. Units of earlier, upgraded levels are never added.'],
  ['GRAM N / GRAM W', 'Grammy nominations and wins', 'Grammy nominations where the artist is a recipient as artist or featured artist. Producer, songwriter and engineer nominations are listed separately.'],
  ['Honors', 'Honors & recognitions', 'Classes the artist belongs to, such as the XXL Freshman Class, one per class. Separate from awards.'],
  ['SALES / SEA / TEA', 'Album sales', 'Pure album sales, streaming-equivalent albums and track-equivalent albums, as reported for a tracking week. Equivalent album units are their sum.'],
  ['Streams', 'Spotify streams and YouTube views', 'All-time counts of songs with at least 1 million on either platform, each with the date it was read. Counts from different dates are never added, and a missing count is unknown, not zero.'],
  ['Lead / Featured', 'Credit roles', 'Every appearance total is split into lead and featured. If an artist is both lead and featured on one work, the lead credit counts.'],
  ['Songs produced', 'Production credits', 'Distinct songs with a producer, co-producer or additional-producer credit. Production never counts as a chart appearance or certification for the producer.'],
];

const BASES = [
  ['12', 'Confirmed', 'The research section is complete. This is the only way a figure, including zero, is shown without qualification.'],
  ['≥12', 'At least', 'Research for the section is still in progress; the true figure may be higher.'],
  ['12R', 'Reported total', 'Detailed research is still in progress; the figure is a total reported by a cited source, with its date. It is never added to researched records.'],
  ['—', 'Unknown', 'Not researched yet. Unknown is never shown as zero.'],
];

export function Glossary() {
  return (
    <div className="bg-ink text-bone">
      <PageMeta title="Statistical Glossary" path="/glossary" description="Definitions of every statistic on 2K Overalls: Hot 100 entries, peaks, weeks, RIAA certifications, certified units, awards and more." />
      <div className={`${WRAP} max-w-5xl py-8`}>
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Glossary' }]} />
        <h1 className="mt-3 border-b-2 border-bone/90 pb-3 text-[26px] font-extrabold leading-tight tracking-tight sm:text-5xl">Statistical glossary</h1>
        <p className="mt-4 max-w-3xl text-[15px] leading-relaxed text-bone/85">Every figure on 2K Overalls is counted from individually researched and cited records, never typed in as a total. These are the definitions behind the abbreviations used in the tables. See also <Link to="/methodology" className="text-brand hover:underline">data sources &amp; methodology</Link>.</p>
        <section className="mt-10">
          <SectionTitle>How sure is a number?</SectionTitle>
          <dl className="mt-3 divide-y divide-ink-line border-b border-ink-line">
            {BASES.map(([mark, name, def]) => (
              <div key={name} className="grid grid-cols-[72px_1fr] gap-4 py-3 sm:grid-cols-[90px_200px_1fr]">
                <dt className="font-display text-2xl leading-none text-bone">{mark === '12R' ? <>12<sup className="ml-0.5 text-sm text-brand">R</sup></> : mark}</dt>
                <dd className="font-bold text-bone sm:col-auto">{name}</dd>
                <dd className="col-span-2 text-sm text-bone-dim sm:col-span-1">{def}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="mt-10">
          <SectionTitle>Terms &amp; abbreviations</SectionTitle>
          <dl className="mt-3 divide-y divide-ink-line border-b border-ink-line">
            {TERMS.map(([abbr, name, def]) => (
              <div key={abbr} id={abbr.toLowerCase().replace(/[^a-z0-9]+/g, '-')} className="grid gap-1 py-3 sm:grid-cols-[180px_1fr] sm:gap-6">
                <dt><span className="font-display text-lg uppercase text-brand">{abbr}</span><span className="block text-xs text-bone-dim">{name}</span></dt>
                <dd className="text-sm leading-relaxed text-bone/85">{def}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </div>
  );
}

export function Methodology() {
  const Item = ({ id, title, children }) => (
    <section className="mt-10"><SectionTitle id={id}>{title}</SectionTitle><div className="mt-3 space-y-3 text-[15px] leading-relaxed text-bone/85">{children}</div></section>
  );
  return (
    <div className="bg-ink text-bone">
      <PageMeta title="Data Sources & Methodology" path="/methodology" description="How 2K Overalls researches and cites hip-hop statistics, how the calculated 2K Overall rating works, and how facts are kept separate from ratings." />
      <div className={`${WRAP} max-w-4xl py-8`}>
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Methodology' }]} />
        <h1 className="mt-3 border-b-2 border-bone/90 pb-3 text-[26px] font-extrabold leading-tight tracking-tight sm:text-5xl">Data sources &amp; methodology</h1>
        <Item id="data-sources" title="Researched, not scraped">
          <p>Every record (a release, a chart run, a certification, an award nomination) is entered and checked by a researcher, with at least one cited source. Nothing is imported automatically, and no statistic is invented or estimated.</p>
          <p>Typical sources include Billboard chart archives, the RIAA Gold &amp; Platinum database, the Recording Academy, label and distributor announcements, and reputable music press. Each artist page lists the sources behind its records, with the date each was consulted.</p>
        </Item>
        <Item title="Complete, in progress, not started">
          <p>An artist profile is researched in twelve sections (biography, discography, songs, Hot 100, Billboard 200, awards, honors, certifications, first-week sales, streams, labels and sources). A complete section gives exact figures, including real zeros. A section in progress shows “at least” figures (≥). A section not yet started shows “—”.</p>
          <p>Profiles can be partial: an artist page may show a complete discography while chart research is still in progress. Disputed records are never shown.</p>
        </Item>
        <Item title="Counting rules">
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Each work counts once per artist; lead and featured appearances are always shown separately.</li>
            <li>Deluxe and alternate editions never count as additional releases.</li>
            <li>Certification upgrades never add up: a work counts once, at its current highest level.</li>
            <li>Group work is credited to the group, not to each member.</li>
            <li>Streams are dated snapshots and are never summed across dates.</li>
            <li>Disputed records are excluded from every figure.</li>
          </ul>
          <p>Full definitions are in the <Link to="/glossary" className="text-brand hover:underline">statistical glossary</Link>.</p>
        </Item>
        <Item title="Facts vs. ratings">
          <p>Ratings never feed into the statistics. The original <Link to="/overalls" className="text-brand hover:underline">2K Overall ratings</Link> are editorial opinion and are labelled as such. Where an artist page shows a <em>calculated</em> 2K Overall instead, it comes from the formula below, and its Overall Breakdown tab shows how the number was reached.</p>
        </Item>
        <Item id="calculated-overall" title="The calculated 2K Overall">
          <p>The calculated rating combines eight attributes, each scored from the researched statistics on this site:</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li><b>Singles Performance (20%)</b>: Billboard Hot 100. A peak at No. 1 earns 25 points, No. 2–5 15, No. 6–10 10, No. 11–20 7, No. 21–40 4 and No. 41–100 1, plus 0.25 per chart week (up to 52 weeks per song).</li>
            <li><b>Streaming Power (20%)</b>: documented Spotify streams (70%) and YouTube views (30%), using each song's latest dated count once. Both the total and the number of songs passing 1 million, 10 million, 100 million and 1 billion count.</li>
            <li><b>Album Performance (15%)</b>: Billboard 200. A No. 1 earns 25 points, No. 2–5 15, No. 6–10 10, No. 11–20 7, No. 21–50 4, No. 51–100 2 and No. 101–200 1, plus 0.1 per chart week (up to 104 weeks per project).</li>
            <li><b>Commercial Success (15%)</b>: RIAA certifications, counting only the highest award for each work. Gold earns 1 point, Platinum 2, multi-Platinum 2 per million certified units, and Diamond at least 20.</li>
            <li><b>First Week Sales (10%)</b>: the highest, the median and the total of documented opening-week album units.</li>
            <li><b>Career Longevity (10%)</b>: the number of distinct years with measurable success (a chart run, a certification, an award or an opening week), not the size of the catalog.</li>
            <li><b>Awards &amp; Honors (5%)</b>: a Grammy win earns 25 points and a nomination 8, a BET win 12 and a nomination 4, and XXL Freshman Class 5. A nomination that was won counts once, as a win.</li>
            <li><b>Current Momentum (5%)</b>: chart, sales and streaming activity in the preceding 12 months.</li>
          </ul>
          <p>On songs and certifications a lead artist earns the full points and a featured artist 60%. Each attribute's points are turned into a 0–100 score on a logarithmic scale against a fixed reference level, N = min(1, ln(1 + x) / ln(1 + benchmark)), so early achievements count most and each further one adds a little less. The reference levels are fixed, so one artist's score does not change when other artists are added. The overall is <b>50 + 49 × S<sup>0.55</sup></b>, where S is the weighted sum of the eight scores. The weights, points and reference levels are versioned, and every published rating names its formula version.</p>
          <p>Labels, collectives and media appearances (Genius, Our Generation Music) have no effect on the rating.</p>
          <p><b>Limitations.</b> A calculated rating can only be as complete as the research behind it.</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>An attribute that has not been researched yet is left out rather than counted as zero, and the rating is marked <em>provisional</em> with the share of the formula it covers. Artists with too little research get no calculated rating at all.</li>
            <li>Chart history is summarised (debut, peak and weeks), so momentum is estimated from those dates.</li>
            <li>Streaming growth needs dated counts months apart and is used only where they exist.</li>
            <li>Only U.S. charts, RIAA certifications and U.S. opening weeks are counted, and streams cover documented songs only.</li>
          </ul>
          <p>The formula measures commercial and critical achievement. It does not measure artistry or influence.</p>
        </Item>
        <Item title="Corrections">
          <p>Spotted an error or have a better source? <Link to="/contact" className="text-brand hover:underline">Contact us</Link> with a link to the source and we will review it.</p>
        </Item>
      </div>
    </div>
  );
}
