import { Costs } from './sections/Costs';
import { Footer } from './sections/Footer';
import { Header } from './sections/Header';
import { Hero } from './sections/Hero';
import { Journey } from './sections/Journey';
import { Questions } from './sections/Questions';
import { Start } from './sections/Start';
import { Steps } from './sections/Steps';
import { TryIt } from './sections/TryIt';
import { Watch } from './sections/Watch';
import { Why } from './sections/Why';

export const Landing = () => (
  <>
    <Header />
    <main id="top" className="overflow-x-clip">
      <Hero /><TryIt /><Steps /><Costs /><Journey /><Why /><Watch /><Questions /><Start />
    </main>
    <Footer />
  </>
);
