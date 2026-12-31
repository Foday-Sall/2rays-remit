import { hydrateRoot } from 'react-dom/client';
import { Landing } from './Landing';
import './styles/index.css';

hydrateRoot(document.getElementById('root')!, <Landing />);
