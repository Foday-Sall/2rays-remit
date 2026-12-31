import { Activity } from './activity/Activity';
import { Customer } from './customer/Customer';
import { Customers } from './customers/Customers';
import { Ids } from './ids/Ids';
import { Overview } from './overview/Overview';
import { Payments } from './payments/Payments';
import { Rates } from './rates/Rates';
import { Send } from './send/Send';
import { Transfers } from './transfers/Transfers';

export const PAGES = { overview: Overview, transfers: Transfers, send: Send, customers: Customers, ids: Ids, payments: Payments, rates: Rates, activity: Activity, customer: Customer };
