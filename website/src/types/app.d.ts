// The app is written in JavaScript. These are the parts of it this page uses.
declare module '@app/screens/send/Amount' { const Amount: () => import('react').ReactNode; export default Amount; }
declare module '@app/components/brand/TransferIllustration' { const Art: (p: { s: (n: number) => number }) => import('react').ReactNode; export default Art; }
declare module '@app/components/brand/MetalCard' { const Card: (p: { width: number }) => import('react').ReactNode; export default Card; }
declare module '@app/components/brand/AssemblingLogo' { const Logo: (p: { width: number }) => import('react').ReactNode; export default Logo; }
declare module '@app/components/send/SendMark' { const Mark: (p: { state: 'busy' | 'done'; color: string; size?: number }) => import('react').ReactNode; export default Mark; }
declare module '@app/icons/brand/remitLogo' { const svg: string; export default svg; }
declare module '@app/icons/payout/cashPickup' { const svg: string; export default svg; }
declare module '@app/icons/flags/usFlagCircle' { const svg: string; export default svg; }
declare module '@app/icons/flags/gambiaFlagCircle' { const svg: string; export default svg; }
declare module '@app/utils/providers' { export const WALLETS: { name: string; svg: string; fit?: unknown }[]; }
declare module '@app/utils/money' { export const fmtGmd: (n: number) => string; export const fmtUsd: (n: number) => string; }
declare module '@app/services/send/pricing' { export const useLivePricing: () => { pricing: { rate: number } | null; status: string }; }
declare module '@app/utils/quote' { export const makeQuote: (usd: number, pricing: { rate: number } | null) => { sendUsd: number; feeUsd: number; totalUsd: number; receiveGmd: number } | null; }
declare module '@app/data/legalText' { export const LEGAL_DATE: string; export const LEGAL: Record<string, { title: string; sections: [string, string][] }>; }
declare module '@/shim/navigation' {
  export type Quote = { receiveGmd: number; totalUsd: number; feeUsd: number };
  type Nav = { navigate: (to: string, params: { quote: Quote }) => void; goBack: () => void };
  export const DemoNav: import('react').Context<Nav>;
}
