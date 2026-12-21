import { cleanEnv, cleanEnvText } from "@/lib/env";
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

// 模式 C：加密雲端傳送。瀏覽器端以領取碼衍生金鑰 AES-GCM 加密後，
// 只把密文上傳 Cloudflare R2 私有 bucket（簽名短效 URL）；伺服器看不到明文。
// 憑證未配置時 configured=false，UI 停用此模式，不假裝上傳。
export interface CloudConfig {
  accountId: string; accessKeyId: string; secretAccessKey: string; bucket: string;
  maxCipherBytes: number; maxGiftsPerDay: number;
}
export function getCloudConfig(): CloudConfig | null {
  const R2_ACCOUNT_ID=cleanEnv("R2_ACCOUNT_ID"),R2_ACCESS_KEY_ID=cleanEnv("R2_ACCESS_KEY_ID"),R2_SECRET_ACCESS_KEY=cleanEnv("R2_SECRET_ACCESS_KEY");
  const R2_BUCKET = cleanEnv("R2_BUCKET") ?? "snowrealm-habitat-gifts";
  if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY) return null;
  return {
    accountId: R2_ACCOUNT_ID, accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY, bucket: R2_BUCKET,
    // 密文長期保留至寄件人撤銷/刪除，不自動到期刪除。
    // 容量與數量上限為可設定參數，免費/付費差異待定價確認後調整。
    maxCipherBytes: Number(cleanEnv("HABITAT_CLOUD_MAX_BYTES") ?? 0), // 0 = 不設硬上限（防濫用靠速率/數量）
    maxGiftsPerDay: Number(cleanEnv("HABITAT_CLOUD_MAX_GIFTS_PER_DAY") ?? 50),
  };
}

export interface CipherStore {
  presignPut(key: string, bytes: number): Promise<string>;
  presignGet(key: string): Promise<string>;
  delete(key: string): Promise<void>;
}

export class R2CipherStore implements CipherStore {
  private client: S3Client;
  constructor(private config: CloudConfig) {
    this.client = new S3Client({
      region: "auto",
      endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey },
      // 瀏覽器直傳密文：不要預簽空 CRC32，否則 R2 拒收實際內容
      requestChecksumCalculation: "WHEN_REQUIRED",
    });
  }
  presignPut(key: string, bytes: number) {
    return getSignedUrl(this.client, new PutObjectCommand({
      Bucket: this.config.bucket, Key: key, ContentLength: bytes,
      ContentType: "application/octet-stream",
    }), { expiresIn: 600 });
  }
  presignGet(key: string) {
    return getSignedUrl(this.client, new GetObjectCommand({
      Bucket: this.config.bucket, Key: key,
    }), { expiresIn: 600 });
  }
  async put(key: string, bytes: Uint8Array) {
    await this.client.send(new PutObjectCommand({
      Bucket: this.config.bucket, Key: key, Body: bytes,
      ContentType: "application/octet-stream",
    }));
  }
  async getBytes(key: string): Promise<Uint8Array> {
    const out = await this.client.send(new GetObjectCommand({
      Bucket: this.config.bucket, Key: key,
    }));
    return new Uint8Array(await out.Body!.transformToByteArray());
  }
  async delete(key: string) {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.config.bucket, Key: key }));
  }
}

/** 本機 mock：測試用記憶體密文倉庫，驗證上傳→解密→撤銷流程 */
export class MemoryCipherStore implements CipherStore {
  objects = new Map<string, Uint8Array>();
  async presignPut(key: string) { return `memory://put/${key}`; }
  async presignGet(key: string) { return `memory://get/${key}`; }
  async put(key: string, bytes: Uint8Array) { this.objects.set(key, bytes); }
  async get(key: string) { return this.objects.get(key) ?? null; }
  async getBytes(key: string): Promise<Uint8Array> {
    const bytes = this.objects.get(key);
    if (!bytes) throw new Error("not_found");
    return bytes;
  }
  async delete(key: string) { this.objects.delete(key); }
}
