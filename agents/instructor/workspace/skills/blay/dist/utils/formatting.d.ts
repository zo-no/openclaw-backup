/**
 * Formatting utilities
 *
 * Converts API responses into concise, AI-friendly text.
 */
export declare function formatDate(ts: number | null | undefined): string;
export declare function formatRelativeDate(ts: number | null | undefined): string;
export declare function formatTask(task: Record<string, unknown>): string;
export declare function formatActionItem(item: Record<string, unknown>): string;
export declare function formatNotification(n: Record<string, unknown>): string;
export declare function formatUser(user: Record<string, unknown>): string;
export declare function formatProject(project: Record<string, unknown>): string;
export declare function formatTaskDetail(task: Record<string, unknown>): string;
export declare function formatProjectDetail(project: Record<string, unknown>): string;
export declare function formatContextEntity(ctx: Record<string, unknown>): string;
export declare function formatConfirmation(action: string, entity: Record<string, unknown>): string;
