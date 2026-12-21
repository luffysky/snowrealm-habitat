export const PROVIDERS: Record<string, { label: string; env: string[]; action: string }>;
export function providerEnabled(provider: string, env: Record<string, string | undefined>): boolean;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function ecpayCheckMac(params: any, hashKey: string, hashIv: string): string;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function ecpayParams(opts: any): Record<string, string>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function ecpayVerify(params: any, hashKey: string, hashIv: string): boolean;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function newebpayEncrypt(params: any, hashKey: string, hashIv: string): string;
export function newebpayDecrypt(tradeInfo: string, hashKey: string, hashIv: string): Record<string, string>;
export function newebpaySha(tradeInfo: string, hashKey: string, hashIv: string): string;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function newebpayParams(opts: any): Record<string, string>;
export function linepaySignature(secret: string, uri: string, body: string, nonce: string): string;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function linepayRequestBody(opts: any): any;
