import { Activity } from './activity/Activity';
import { Customer } from './customer/Customer';
import { Customers } from './customers/Customers';
import { Ids } from './ids/Ids';
import { Overview } from './overview/Overview';
import { Payments } from './payments/Payments';
import { Rates } from './rates/Rates';
import { Send } from './send/Send';
import { SignIns } from './signins/SignIns';
import { Transfers } from './transfers/Transfers';
import type { ComponentType } from 'react';
import type { Route, View } from '@/hooks/useRoute';
import type { Me } from '@/lib/types';

export type PageProps = { route: Route; me: Me };

export const PAGES: Record<View, ComponentType<PageProps>> = { overview: Overview, transfers: Transfers, send: Send, customers: Customers, ids: Ids, signins: SignIns, payments: Payments, rates: Rates, activity: Activity, customer: Customer };
