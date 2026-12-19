/** Ask the side assistant about something from anywhere (a text selection, a figure, a paper). */
export interface AskRequest { question: string; passage?: string; source?: string }
export const ASK_EVENT = 'hwsec-ask'
export function askAssistant(r: AskRequest) { window.dispatchEvent(new CustomEvent<AskRequest>(ASK_EVENT, { detail: r })) }
