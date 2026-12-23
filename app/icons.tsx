import type { ReactNode } from "react";
const Icon = ({ children }: { children: ReactNode }) => <svg className="icon" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">{children}</svg>;
export const Clock = () => <Icon><circle cx="9" cy="9" r="7.5" fill="#fff" stroke="#990000" strokeWidth="2" /><path d="M9 4.5V9l3 2" fill="none" stroke="#0000cc" strokeWidth="2" /></Icon>;
export const Lines = () => <Icon><rect x="1.5" y="1.5" width="15" height="15" fill="#fff" stroke="#990000" strokeWidth="2" /><path d="M4.5 6h9M4.5 9h9M4.5 12h9" stroke="#0000cc" strokeWidth="1.6" /></Icon>;
export const Mail = () => <Icon><rect x="1" y="3" width="16" height="12" fill="#ffcc33" stroke="#990000" strokeWidth="2" /><path d="M2 4.5l7 5.5 7-5.5" fill="none" stroke="#990000" strokeWidth="2" /></Icon>;
export const Plus = () => <Icon><rect x="1" y="1" width="16" height="16" fill="#006600" /><path d="M9 4v10M4 9h10" stroke="#fff" strokeWidth="2.6" /></Icon>;
export const Info = () => <Icon><circle cx="9" cy="9" r="8" fill="#0000cc" /><path d="M9 8v5.5M9 4v2.2" stroke="#fff" strokeWidth="2.4" /></Icon>;
export const Calendar = () => <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="4" width="20" height="18" fill="#fff" stroke="#990000" strokeWidth="2" /><path d="M2 4h20v5H2z" fill="#990000" /><path d="M7 1v5M17 1v5" stroke="#990000" strokeWidth="2.5" /><path d="M12 11v8M8 15h8" stroke="#0000cc" strokeWidth="2.5" /></svg>;
