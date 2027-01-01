const LINE_ICONS = {
  limit: '<path d="M4 17a8.500 8.500 0 1 1 16 0M12 15l3.500-5"/>', stop: '<circle cx="12" cy="12" r="8.500"/><path d="m6.200 6.200 11.600 11.600"/>', mail: '<rect x="3.500" y="5.500" width="17" height="13" rx="3"/><path d="m4.500 8 7.500 5.500L19.500 8"/>',
  id: '<rect x="3.500" y="5.500" width="17" height="13" rx="3"/><circle cx="9" cy="11" r="2"/><path d="M6.500 15.500c.6-1.300 4.400-1.300 5 0M14.500 10.500h3M14.500 13.500h3"/>', check: '<path d="m6 12.500 4 4 8-9"/>',
  plane: '<path d="M20 4 4 10.500l6 2.500 2.500 6.500L20 4ZM10 13l4-4"/>', back: '<path d="M8 9h7a5 5 0 0 1 0 10h-3M11 5.5 7.5 9l3.5 3.5"/>', join: '<circle cx="12" cy="9" r="3.500"/><path d="M5.500 19c1-4 12-4 13 0"/>',
};
export type IconName = keyof typeof LINE_ICONS;

export const LineIcon = ({ name, className = 'size-5' }: { name: IconName; className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={`fill-none stroke-current stroke-[1.9] [stroke-linecap:round] [stroke-linejoin:round] ${className}`} dangerouslySetInnerHTML={{ __html: LINE_ICONS[name] }} />
);
