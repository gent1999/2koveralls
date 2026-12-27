import { lazy, Suspense, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlayCircle } from 'lucide-react';

// Welcome modal again on demand ("Watch introduction"); loaded only when opened.
const IntroModal = lazy(() => import('../components/IntroModal'));

export default function About() {
  const [intro, setIntro] = useState(false);
  const navigate = useNavigate();
  const closeIntro = (reason) => {
    setIntro(false);
    if (reason === 'cta') { navigate('/'); setTimeout(() => document.getElementById('gs-hero')?.focus(), 60); }
  };
  return (
    <div className="min-h-screen bg-ink">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="border border-ink-line bg-ink-soft p-8 md:p-12">
          <h1 className="text-4xl font-bold mb-6 text-brand">About 2koveralls</h1>
          <button type="button" onClick={() => setIntro(true)}
            className="group -mt-2 mb-6 inline-flex items-center gap-2 rounded-[5px] border border-brand/50 px-3.5 py-2 text-sm font-semibold text-bone transition-colors hover:border-brand hover:text-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
            <PlayCircle className="h-4 w-4 text-brand" aria-hidden />Watch introduction
          </button>
          {intro && <Suspense fallback={null}><IntroModal onClose={closeIntro} /></Suspense>}

          <div className="space-y-4 text-bone-dim leading-relaxed">
            <p>
              Welcome to <strong>2koveralls</strong>, your hub for trending rap news, 2K-style rapper ratings, and in-depth artist write-ups.
            </p>

            <p>
              We bring you the latest discussions and news from the rap world, rank your favorite artists with NBA 2K-style overall ratings, and spotlight emerging talent through our exclusive write-ups.
            </p>

            <h2 className="text-2xl font-bold mt-8 mb-4 text-bone">What We Offer</h2>

            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-bold text-brand mb-2">Trends</h3>
                <p>
                  Stay up to date with the hottest topics and discussions in the rap game. From breaking news to trending controversies, we cover what everyone's talking about.
                </p>
              </div>

              <div>
                <h3 className="text-lg font-bold text-brand mb-2">2K Overalls</h3>
                <p>
                  Browse our searchable database of rapper ratings, featuring NBA 2K-style overall scores with detailed explanations. Find your favorite artists and see how they stack up.
                </p>
              </div>

              <div>
                <h3 className="text-lg font-bold text-brand mb-2">Write Ups</h3>
                <p>
                  Deep dives into rising artists, album reviews, and exclusive features. Our 1of1 Originals shine a spotlight on underground talent you need to know about.
                </p>
              </div>
            </div>

            <h2 className="text-2xl font-bold mt-8 mb-4 text-bone">Stay Connected</h2>
            <p>
              Follow us on Instagram <a href="https://www.instagram.com/2koveralls" target="_blank" rel="noopener noreferrer" className="text-brand hover:text-bone font-medium">@2koveralls</a> for daily updates and the latest ratings.
            </p>

            <p>
              Whether you're here for the news, the ratings, or discovering new artists, 2koveralls has you covered.
            </p>
          </div>
        </div>
      </div>

    </div>
  );
}
