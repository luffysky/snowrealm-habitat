export type ClaimMode = "exclusive" | "shareable";
export type ClaimDecision = "owner-preview" | "shareable" | "bind" | "bound-ok" | "already-claimed";
export const CLAIM_MODES: ClaimMode[];
export function normalizeClaimMode(mode: unknown): ClaimMode;
export function defaultClaimMode(opts: {
  kind: string; hasInteractions?: boolean; paymentEnabled?: boolean; hasPaidEntitlement?: boolean;
}): ClaimMode;
export function decideClaim(opts: {
  mode: unknown; boundTokenHash?: string | null; boundUserId?: string | null;
  presentedTokenHash?: string | null; userId?: string | null; isOwner?: boolean;
}): ClaimDecision;
export function benefitsAllowed(decision: ClaimDecision): boolean;
