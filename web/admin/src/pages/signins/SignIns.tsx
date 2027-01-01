import { AccountPage } from './AccountPage';
import { AccountsPage } from './AccountsPage';
import type { PageProps } from '..';

export const SignIns = (props: PageProps) => (props.route.id ? <AccountPage id={props.route.id} me={props.me} /> : <AccountsPage {...props} />);
