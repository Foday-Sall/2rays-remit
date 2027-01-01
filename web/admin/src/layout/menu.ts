import type { View } from '@/hooks/useRoute';

export const MENU: [group: string, views: View[]][] = [['', ['overview', 'transfers', 'send']], ['People', ['customers', 'ids', 'signins']], ['Money', ['payments', 'rates', 'activity']]];
