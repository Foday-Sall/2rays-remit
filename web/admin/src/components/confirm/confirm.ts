// Asks before anything that moves money or changes an account.
export type Field = [key: string, label: string, value: number | '' | null, hint?: string, picks?: number[]];
export type Options = { yes?: string; danger?: boolean; input?: string; fields?: Field[]; art?: 'leave'; no?: string };
export type Typed = Record<string, string | number>;
export type Answer = string | true | Typed | null;
export type Request = Options & { title: string; message: string; done: (answer: Answer) => void };

let open: ((request: Request) => void) | null = null;
export const connectConfirm = (show: (request: Request) => void) => { open = show; };
const show = (title: string, message: string, options: Options) => new Promise<Answer>((done) => open?.({ title, message, done, ...options }));

// A yes or no question.
export const ask = async (title: string, message: string, options: Pick<Options, 'yes' | 'danger' | 'art' | 'no'> = {}) => (await show(title, message, options)) === true;
// A question with one line to type. Null when cancelled or left blank.
export const askText = async (title: string, message: string, options: Options & { input: string }) => ((await show(title, message, options)) || null) as string | null;
// A question with number boxes. Gives back what was typed in each.
export const askNumbers = async (title: string, message: string, options: Options & { fields: Field[] }) => (await show(title, message, options)) as Typed | null;
